// HTML5 Canvas renderer for Tower Synergy

class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
  }

  render(state, time) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    this.drawGrid(ctx);
    this.drawPath(ctx, time);
    this.drawSynergyLinks(ctx, state.synergyLinks, time);
    this.drawRangeOverlays(ctx, state);
    this.drawTowers(ctx, state.towers, state.selectedTower);
    this.drawEnemies(ctx, state.enemies);
    this.drawProjectiles(ctx, state.projectiles);
    this.drawArcs(ctx, state.arcs);
    this.drawParticles(ctx, state.particles);
    this.drawFloatingTexts(ctx, state.floatingTexts);
    this.drawHoverGhost(ctx, state);
  }

  drawGrid(ctx) {
    const T = CONFIG.TILE;
    ctx.fillStyle = "#0e152b";
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
    ctx.lineWidth = 1;
    for (let c = 0; c <= CONFIG.COLS; c++) {
      ctx.beginPath();
      ctx.moveTo(c * T, 0);
      ctx.lineTo(c * T, CONFIG.HEIGHT);
      ctx.stroke();
    }
    for (let r = 0; r <= CONFIG.ROWS; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * T);
      ctx.lineTo(CONFIG.WIDTH, r * T);
      ctx.stroke();
    }
  }

  drawPath(ctx, time) {
    const T = CONFIG.TILE;
    // Draw road base
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    PATH_POINTS.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.strokeStyle = "#1b2645";
    ctx.lineWidth = T * 0.82;
    ctx.stroke();

    // Inner glowing lane
    ctx.strokeStyle = "#26355d";
    ctx.lineWidth = T * 0.62;
    ctx.stroke();

    // Animated directional dashes
    ctx.setLineDash([12, 16]);
    ctx.lineDashOffset = -time * 36;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.setLineDash([]);

    // Start & End markers
    const start = PATH_POINTS[0];
    const end = PATH_POINTS[PATH_POINTS.length - 1];
    ctx.fillStyle = "#34d399";
    ctx.beginPath();
    ctx.arc(start.x, start.y, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.arc(end.x, end.y, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSynergyLinks(ctx, links, time) {
    for (const link of links) {
      ctx.save();
      ctx.strokeStyle = link.color;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.55 + Math.sin(time * 4) * 0.15;
      ctx.shadowColor = link.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(link.a.x, link.a.y);
      ctx.lineTo(link.b.x, link.b.y);
      ctx.stroke();

      // Traveling energy pulse along link
      const t = (time * 0.8) % 1;
      const px = link.a.x + (link.b.x - link.a.x) * t;
      const py = link.a.y + (link.b.y - link.a.y) * t;
      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawRangeOverlays(ctx, state) {
    if (state.selectedTower) {
      const t = state.selectedTower;
      ctx.save();
      ctx.fillStyle = "rgba(56, 189, 248, 0.08)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.range, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  drawTowers(ctx, towers, selectedTower) {
    for (const t of towers) {
      const isSelected = selectedTower && selectedTower.id === t.id;
      ctx.save();
      ctx.translate(t.x, t.y);

      // Base pad
      ctx.fillStyle = "#17213c";
      ctx.strokeStyle = isSelected ? "#ffffff" : t.synergies.length > 0 ? t.spec.color : "#334155";
      ctx.lineWidth = isSelected ? 2.5 : 2;
      ctx.beginPath();
      ctx.roundRect(-20, -20, 40, 40, 9);
      ctx.fill();
      ctx.stroke();

      // Rotating turret head
      ctx.save();
      ctx.rotate(t.angle);
      ctx.fillStyle = t.spec.color;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();

      // Barrel
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(6, -3, 12, 6);
      ctx.restore();

      // Level pips
      for (let i = 0; i < t.level; i++) {
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath();
        ctx.arc(-8 + i * 8, 15, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  drawEnemies(ctx, enemies) {
    for (const e of enemies) {
      if (e.dead || e.reachedEnd) continue;
      ctx.save();
      ctx.translate(e.x, e.y);

      // Slow frost ring
      if (e.slowTimer > 0) {
        ctx.strokeStyle = "#67e8f9";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Enemy body
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(11, 16, 32, 0.7)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // HP bar
      const barW = 28;
      const barH = 4;
      const pct = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = "#0b1020";
      ctx.fillRect(-barW / 2, -e.radius - 9, barW, barH);
      ctx.fillStyle = pct > 0.5 ? "#34d399" : pct > 0.25 ? "#fbbf24" : "#fb7185";
      ctx.fillRect(-barW / 2, -e.radius - 9, barW * pct, barH);

      ctx.restore();
    }
  }

  drawProjectiles(ctx, projectiles) {
    for (const p of projectiles) {
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.typeId === "flare" ? 6 : 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawArcs(ctx, arcs) {
    for (const arc of arcs) {
      ctx.save();
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = 2.8;
      ctx.globalAlpha = Math.max(0, arc.life / arc.maxLife);
      ctx.shadowColor = arc.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      arc.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
      ctx.restore();
    }
  }

  drawParticles(ctx, particles) {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawFloatingTexts(ctx, texts) {
    ctx.save();
    ctx.font = "bold 12px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    for (const ft of texts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  drawHoverGhost(ctx, state) {
    if (!state.buildTypeId || !state.hoverTile) return;
    const { col, row } = state.hoverTile;
    const spec = TOWER_TYPES[state.buildTypeId];
    const x = col * CONFIG.TILE + CONFIG.TILE / 2;
    const y = row * CONFIG.TILE + CONFIG.TILE / 2;
    const valid = state.canPlaceAt(col, row) && state.gold >= spec.cost;

    // Preview synergy links
    if (valid) {
      const previews = SynergySystem.previewLinks(state.towers, col, row, state.buildTypeId);
      for (const prev of previews) {
        ctx.save();
        ctx.strokeStyle = prev.color;
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(prev.target.x, prev.target.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    // Range circle
    ctx.save();
    ctx.fillStyle = valid ? "rgba(56, 189, 248, 0.1)" : "rgba(239, 68, 68, 0.12)";
    ctx.strokeStyle = valid ? spec.color : "#ef4444";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, spec.range, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ghost pad
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = valid ? spec.color : "#ef4444";
    ctx.beginPath();
    ctx.roundRect(x - 18, y - 18, 36, 36, 8);
    ctx.fill();
    ctx.restore();
  }
}
