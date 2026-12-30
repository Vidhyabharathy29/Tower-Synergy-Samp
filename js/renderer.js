// HTML5 Canvas renderer for Tower Synergy — Clean 2D Strategy Battlefield

class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
  }

  render(state, time) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    this.drawBattlefieldBackground(ctx);
    this.drawPlacementZones(ctx, state.level);
    this.drawPath(ctx, time, state.level);
    this.drawObstacles(ctx);
    this.drawHazards(ctx, state.hazards, time);
    this.drawTutorialHint(ctx, state, time);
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

  drawBattlefieldBackground(ctx) {
    const T = CONFIG.TILE;

    // Clean muted strategy grassland gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, CONFIG.HEIGHT);
    bgGrad.addColorStop(0, "#2b4238");
    bgGrad.addColorStop(0.5, "#263b32");
    bgGrad.addColorStop(1, "#1e3028");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    // Subtle checkerboard tactical grass tiles
    for (let r = 0; r < CONFIG.ROWS; r++) {
      for (let c = 0; c < CONFIG.COLS; c++) {
        if ((r + c) % 2 === 0) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.025)";
          ctx.fillRect(c * T, r * T, T, T);
        }
      }
    }

    // Soft topographic elevation contours for depth
    ctx.save();
    ctx.strokeStyle = "rgba(180, 215, 195, 0.06)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(210, 120, 180, 95, 0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(660, 390, 220, 120, -0.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(450, 270, 150, 80, 0.1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Crisp faint grid overlay
    ctx.strokeStyle = "rgba(203, 225, 215, 0.09)";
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

  drawPlacementZones(ctx, level = 1) {
    const T = CONFIG.TILE;
    for (let r = 0; r < CONFIG.ROWS; r++) {
      for (let c = 0; c < CONFIG.COLS; c++) {
        const key = `${c},${r}`;
        if (PATH_TILES.has(key) || ((level === 2 || level >= 4) && PATH_TILES_2.has(key)) || OBSTACLE_MAP.has(key)) continue;

        const x = c * T;
        const y = r * T;
        const isPrimePad = BUILD_PADS.has(key);

        ctx.save();
        if (isPrimePad) {
          // Highlighted stone bastion pad for tactical tower placement
          ctx.fillStyle = "rgba(226, 238, 232, 0.09)";
          ctx.strokeStyle = "rgba(186, 230, 210, 0.28)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(x + 6, y + 6, T - 12, T - 12, 8);
          ctx.fill();
          ctx.stroke();

          // Subtle center crosshair rivet
          ctx.strokeStyle = "rgba(186, 230, 210, 0.22)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + T / 2 - 4, y + T / 2);
          ctx.lineTo(x + T / 2 + 4, y + T / 2);
          ctx.moveTo(x + T / 2, y + T / 2 - 4);
          ctx.lineTo(x + T / 2, y + T / 2 + 4);
          ctx.stroke();
        } else {
          // Subtle corner brackets on standard buildable tiles
          ctx.fillStyle = "rgba(255, 255, 255, 0.02)";
          ctx.beginPath();
          ctx.roundRect(x + 8, y + 8, T - 16, T - 16, 6);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  drawPath(ctx, time, level = 1) {
    const T = CONFIG.TILE;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const lanes = (level === 2 || level >= 4) ? [PATH_POINTS, PATH_POINTS_2] : [PATH_POINTS];

    for (const lane of lanes) {
      const tracePath = () => {
        ctx.beginPath();
        lane.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
      };

      // Road shadow
      ctx.save();
      ctx.translate(0, 3);
      tracePath();
      ctx.strokeStyle = "rgba(0, 0, 0, 0.28)";
      ctx.lineWidth = T * 0.88;
      ctx.stroke();
      ctx.restore();

      // Stone curb border
      tracePath();
      ctx.strokeStyle = "#7a6f5d";
      ctx.lineWidth = T * 0.84;
      ctx.stroke();

      // Packed earth road surface
      tracePath();
      ctx.strokeStyle = "#b7a688";
      ctx.lineWidth = T * 0.68;
      ctx.stroke();

      // Lighter inner lane
      tracePath();
      ctx.strokeStyle = "#cbbba0";
      ctx.lineWidth = T * 0.48;
      ctx.stroke();

      // Animated tactical route dashes
      tracePath();
      ctx.setLineDash([10, 18]);
      ctx.lineDashOffset = -time * 32;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.setLineDash([]);

      // Start Spawn Gate
      const start = lane[0];
      ctx.save();
      ctx.translate(start.x - 10, start.y);
      ctx.fillStyle = "#1f2937";
      ctx.strokeStyle = lane === PATH_POINTS_2 ? "#fbbf24" : "#34d399";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-12, -18, 24, 36, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = lane === PATH_POINTS_2 ? "#fbbf24" : "#34d399";
      ctx.beginPath();
      ctx.moveTo(-3, -6);
      ctx.lineTo(6, 0);
      ctx.lineTo(-3, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // End Command Core / Citadel (right)
    const end = PATH_POINTS[PATH_POINTS.length - 1];
    ctx.save();
    ctx.translate(end.x + 6, end.y);
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#fb7185";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawHazards(ctx, hazards, time) {
    if (!hazards || !hazards.length) return;
    for (const h of hazards) {
      const pulse = 0.5 + Math.sin(time * 7) * 0.5;
      ctx.save();
      ctx.fillStyle = `rgba(168, 85, 247, ${0.14 + pulse * 0.14})`;
      ctx.strokeStyle = "#c084fc";
      ctx.setLineDash([7, 5]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = "bold 10px Segoe UI, sans-serif";
      ctx.fillStyle = "#e9d5ff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("EMP HAZARD", h.x, h.y - h.radius + 12);
      ctx.restore();
    }
  }

  drawObstacles(ctx) {
    const T = CONFIG.TILE;
    for (const obs of OBSTACLES) {
      const x = obs.c * T + T / 2;
      const y = obs.r * T + T / 2;

      ctx.save();
      ctx.translate(x, y);

      if (obs.type === "tree") {
        // Ground shadow
        ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
        ctx.beginPath();
        ctx.ellipse(2, 11, 16, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Trunk
        ctx.fillStyle = "#5c4033";
        ctx.fillRect(-3, 4, 6, 9);

        // Stylized layered pine canopy
        ctx.fillStyle = "#1e513e";
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#2b6e53";
        ctx.beginPath();
        ctx.arc(-2, -3, 11, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#3f8e6d";
        ctx.beginPath();
        ctx.arc(-4, -6, 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (obs.type === "rock") {
        // Shadow
        ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
        ctx.beginPath();
        ctx.ellipse(3, 10, 17, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        // Main boulder
        ctx.fillStyle = "#5b6472";
        ctx.beginPath();
        ctx.moveTo(-16, 8);
        ctx.lineTo(-12, -10);
        ctx.lineTo(2, -15);
        ctx.lineTo(15, -5);
        ctx.lineTo(17, 9);
        ctx.closePath();
        ctx.fill();

        // Top-left facet highlight
        ctx.fillStyle = "#7c8798";
        ctx.beginPath();
        ctx.moveTo(-12, -10);
        ctx.lineTo(2, -15);
        ctx.lineTo(6, -1);
        ctx.lineTo(-7, 2);
        ctx.closePath();
        ctx.fill();
      } else if (obs.type === "ruin") {
        // Shadow
        ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
        ctx.beginPath();
        ctx.roundRect(-16, -12, 34, 30, 5);
        ctx.fill();

        // Stone ruin plinth
        ctx.fillStyle = "#6c757d";
        ctx.strokeStyle = "#495057";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-15, -15, 30, 30, 4);
        ctx.fill();
        ctx.stroke();

        // Broken pillar ring
        ctx.fillStyle = "#adb5bd";
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#495057";
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  drawTutorialHint(ctx, state, time) {
    if (state.inMenu || state.gameOver || !state.tutorialHintTile) return;
    const { col, row } = state.tutorialHintTile;
    const x = col * CONFIG.TILE + CONFIG.TILE / 2;
    const y = row * CONFIG.TILE + CONFIG.TILE / 2;
    const pulse = 0.5 + Math.sin(time * 5) * 0.5;

    ctx.save();
    ctx.strokeStyle = "#fbbf24";
    ctx.fillStyle = `rgba(251, 191, 36, ${0.12 + pulse * 0.12})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x - 24, y - 24, 48, 48, 10);
    ctx.fill();
    ctx.stroke();

    ctx.globalAlpha = 0.75 + pulse * 0.25;
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - 27 - pulse * 4, y - 27 - pulse * 4, 54 + pulse * 8, 54 + pulse * 8, 12);
    ctx.stroke();
    ctx.restore();
  }

  drawSynergyLinks(ctx, links, time) {
    for (const link of links) {
      ctx.save();
      ctx.strokeStyle = link.color;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.65 + Math.sin(time * 4) * 0.15;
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
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Combined effect pill label at midpoint
      const mx = (link.a.x + link.b.x) / 2;
      const my = (link.a.y + link.b.y) / 2;
      ctx.shadowBlur = 0;
      ctx.font = "bold 9px Segoe UI, sans-serif";
      const tw = ctx.measureText(link.name).width;
      const pw = tw + 8;
      const ph = 14;
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = "#0b1020";
      ctx.strokeStyle = link.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(mx - pw / 2, my - ph / 2, pw, ph, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = link.color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(link.name, mx, my + 0.5);
      ctx.restore();
    }
  }

  drawRangeOverlays(ctx, state) {
    if (state.selectedTower) {
      const t = state.selectedTower;
      ctx.save();
      ctx.fillStyle = "rgba(56, 189, 248, 0.1)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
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

      // Ground shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
      ctx.beginPath();
      ctx.ellipse(0, 8, 20, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Shared selection / synergy base ring
      if (isSelected || t.synergies.length > 0) {
        ctx.strokeStyle = isSelected ? "#ffffff" : t.spec.color;
        ctx.lineWidth = isSelected ? 2.5 : 1.8;
        ctx.globalAlpha = isSelected ? 1 : 0.75;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Draw distinct 2D sprite per tower type
      if (t.typeId === "pulse") {
        this.drawPulseSprite(ctx, t.angle);
      } else if (t.typeId === "frost") {
        this.drawFrostSprite(ctx, t.angle);
      } else if (t.typeId === "spark") {
        this.drawSparkSprite(ctx);
      } else if (t.typeId === "flare") {
        this.drawFlareSprite(ctx, t.angle);
      } else if (t.typeId === "prism") {
        this.drawPrismSprite(ctx, t.angle);
      } else if (t.typeId === "vortex") {
        this.drawVortexSprite(ctx);
      }

      // Level pips below tower
      for (let i = 0; i < t.level; i++) {
        const offsetX = -((t.level - 1) * 7) / 2 + i * 7;
        ctx.fillStyle = "#fbbf24";
        ctx.strokeStyle = "#0b1020";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(offsetX, 17, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  drawPulseSprite(ctx, angle) {
    // Octagonal steel bunker base
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-18, -18, 36, 36, 10);
    ctx.fill();
    ctx.stroke();

    // Rotating twin-barrel kinetic turret
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(4, -7, 16, 4.5);
    ctx.fillRect(4, 2.5, 16, 4.5);

    ctx.fillStyle = "#0284c7";
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.arc(2, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawFrostSprite(ctx, angle) {
    // Hexagonal frosted base
    ctx.fillStyle = "#0f2c3a";
    ctx.strokeStyle = "#67e8f9";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const px = Math.cos(a) * 19;
      const py = Math.sin(a) * 19;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rotating crystalline emitter
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = "#22d3ee";
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(4, -7);
    ctx.lineTo(-9, -6);
    ctx.lineTo(-13, 0);
    ctx.lineTo(-9, 6);
    ctx.lineTo(4, 7);
    ctx.closePath();
    ctx.fill();

    // Bright icy core facet
    ctx.fillStyle = "#cffafe";
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(0, -5);
    ctx.lineTo(-6, 0);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawSparkSprite(ctx) {
    // Dark insulated base
    ctx.fillStyle = "#27272a";
    ctx.strokeStyle = "#a16207";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Copper coil rings
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.stroke();

    // Four prong insulators
    ctx.fillStyle = "#94a3b8";
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI / 2) * i + Math.PI / 4;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 14, Math.sin(a) * 14, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing Tesla orb
    ctx.save();
    ctx.shadowColor = "#fde047";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fef9c3";
    ctx.beginPath();
    ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawFlareSprite(ctx, angle) {
    // Heavy reinforced artillery base
    ctx.fillStyle = "#292524";
    ctx.strokeStyle = "#c2410c";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-19, -19, 38, 38, 7);
    ctx.fill();
    ctx.stroke();

    // Corner armor rivets
    ctx.fillStyle = "#fb923c";
    for (const [rx, ry] of [[-12, -12], [12, -12], [-12, 12], [12, 12]]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rotating wide solar mortar
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = "#44403c";
    ctx.fillRect(0, -8, 17, 16);
    ctx.fillStyle = "#fb923c";
    ctx.fillRect(14, -7, 4, 14);

    // Molten solar core
    ctx.fillStyle = "#ea580c";
    ctx.beginPath();
    ctx.arc(-1, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fdba74";
    ctx.beginPath();
    ctx.arc(-1, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff7ed";
    ctx.beginPath();
    ctx.arc(-1, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawPrismSprite(ctx, angle) {
    ctx.fillStyle = "#1e1b4b";
    ctx.strokeStyle = "#a78bfa";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = "#a78bfa";
    ctx.beginPath();
    ctx.moveTo(17, 0);
    ctx.lineTo(-9, -12);
    ctx.lineTo(-9, 12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ede9fe";
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawVortexSprite(ctx) {
    ctx.fillStyle = "#042f2e";
    ctx.strokeStyle = "#2dd4bf";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#5eead4";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 1.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 6, Math.PI, Math.PI * 2.4);
    ctx.stroke();

    ctx.fillStyle = "#ccfbf1";
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  drawEnemies(ctx, enemies) {
    for (const e of enemies) {
      if (e.dead || e.reachedEnd) continue;
      ctx.save();
      ctx.translate(e.x, e.y);

      // Drop shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
      ctx.beginPath();
      ctx.ellipse(0, 9, e.radius * 0.9, 5, 0, 0, Math.PI * 2);
      ctx.fill();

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
      ctx.strokeStyle = "rgba(11, 16, 32, 0.8)";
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

        // Preview combined effect label
        const mx = (x + prev.target.x) / 2;
        const my = (y + prev.target.y) / 2;
        ctx.font = "bold 9px Segoe UI, sans-serif";
        const pw = ctx.measureText(prev.name).width + 8;
        ctx.fillStyle = "#0b1020";
        ctx.strokeStyle = prev.color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(mx - pw / 2, my - 7, pw, 14, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = prev.color;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(prev.name, mx, my + 0.5);
        ctx.restore();
      }
    }

    // Range circle
    ctx.save();
    ctx.fillStyle = valid ? "rgba(56, 189, 248, 0.1)" : "rgba(239, 68, 68, 0.14)";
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
