// Computes adjacent tower synergies, link lines, and effective tower stats

const SynergySystem = {
  recompute(towers) {
    const links = [];

    // Reset each tower to level-scaled base stats
    for (const t of towers) {
      const lvlMult = 1 + (t.level - 1) * 0.35;
      t.damage = t.spec.damage * lvlMult;
      t.fireRate = t.spec.fireRate * (1 + (t.level - 1) * 0.12);
      t.range = t.spec.range * (1 + (t.level - 1) * 0.07);
      t.slowFactor = t.spec.slowFactor || 0;
      t.slowDuration = t.spec.slowDuration || 0;
      t.chains = t.spec.chains || 0;
      t.splashRadius = t.spec.splashRadius || 0;
      t.shatterBonus = 0;
      t.chainSlow = 0;
      t.synergies = [];
    }

    // Check every unique pair of towers for adjacency
    for (let i = 0; i < towers.length; i++) {
      for (let j = i + 1; j < towers.length; j++) {
        const a = towers[i];
        const b = towers[j];
        const tileDist = Math.hypot(a.col - b.col, a.row - b.row);
        if (tileDist > CONFIG.SYNERGY_LINK_DIST) continue;

        if (a.typeId === b.typeId) {
          // Resonance: same type boosts damage and range
          a.damage *= 1.15;
          a.range *= 1.1;
          b.damage *= 1.15;
          b.range *= 1.1;
          const syn = { id: "resonance", name: "Resonance", color: "#6ee7b7", badgeClass: "resonance" };
          a.synergies.push(syn);
          b.synergies.push(syn);
          links.push({ a, b, color: syn.color, name: syn.name });
          continue;
        }

        const key = getPairKey(a.typeId, b.typeId);
        const rule = SYNERGY_RULES[key];
        if (!rule) continue;

        a.synergies.push(rule);
        b.synergies.push(rule);
        links.push({ a, b, color: rule.color, name: rule.name });

        // Apply pair-specific synergy bonuses
        if (rule.id === "shatter") {
          const pulse = a.typeId === "pulse" ? a : b;
          pulse.shatterBonus += 0.35;
        } else if (rule.id === "overcharge") {
          a.fireRate *= 1.3;
          b.fireRate *= 1.3;
        } else if (rule.id === "superconduct") {
          const frost = a.typeId === "frost" ? a : b;
          const spark = a.typeId === "spark" ? a : b;
          frost.slowFactor = Math.min(0.75, frost.slowFactor + 0.12);
          spark.chains += 1;
          spark.chainSlow = Math.max(spark.chainSlow, 0.35); // Arcs now chill hit enemies
        } else if (rule.id === "plasma") {
          const flare = a.typeId === "flare" ? a : b;
          flare.splashRadius *= 1.3;
          flare.damage *= 1.25;
        } else if (rule.id === "solarbeam") {
          const flare = a.typeId === "flare" ? a : b;
          flare.damage *= 1.4;
          a.range *= 1.2;
          b.range *= 1.2;
        } else if (rule.id === "hyperarc") {
          const spark = a.typeId === "spark" ? a : b;
          spark.chains += 2;
          a.fireRate *= 1.25;
          b.fireRate *= 1.25;
        } else if (rule.id === "cryowell") {
          a.slowFactor = Math.min(0.75, a.slowFactor + 0.15);
          b.slowFactor = Math.min(0.75, b.slowFactor + 0.15);
          const vortex = a.typeId === "vortex" ? a : b;
          vortex.splashRadius *= 1.25;
        } else if (rule.id === "singularity") {
          const vortex = a.typeId === "vortex" ? a : b;
          const flare = a.typeId === "flare" ? a : b;
          vortex.splashRadius *= 1.35;
          flare.damage *= 1.3;
        }
      }
    }

    return links;
  },

  // Preview which synergy links a ghost tower would form at (col, row)
  previewLinks(towers, col, row, typeId) {
    const previews = [];
    for (const t of towers) {
      const tileDist = Math.hypot(t.col - col, t.row - row);
      if (tileDist > CONFIG.SYNERGY_LINK_DIST) continue;

      if (t.typeId === typeId) {
        previews.push({ target: t, color: "#6ee7b7", name: "Resonance" });
      } else {
        const rule = SYNERGY_RULES[getPairKey(t.typeId, typeId)];
        if (rule) {
          previews.push({ target: t, color: rule.color, name: rule.name });
        }
      }
    }
    return previews;
  },
};
