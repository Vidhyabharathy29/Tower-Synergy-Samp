// Main game controller and loop for Tower Synergy

class Game {
  constructor() {
    this.canvas = document.getElementById("game-canvas");
    this.renderer = new Renderer(this.canvas);

    // Core state
    this.level = 1;
    this.gold = CONFIG.START_GOLD;
    this.lives = CONFIG.START_LIVES;
    this.score = 0;
    this.defeatedCount = 0;
    this.timeLeft = null; // seconds (null = untimed level)
    this.waveIndex = 0;
    this.speedMultiplier = 1;
    this.paused = false;
    this.inMenu = true;
    this.gameOver = false;
    this.hazards = [];
    this.hazardTimer = 6;
    this.spawnToggle = 0;

    // Level progression (persisted in localStorage)
    this.maxUnlockedLevel = Number(localStorage.getItem("ts_maxUnlocked") || 1);
    try {
      this.completedLevels = new Set(JSON.parse(localStorage.getItem("ts_completed") || "[]"));
    } catch {
      this.completedLevels = new Set();
    }

    this.towers = [];
    this.enemies = [];
    this.projectiles = [];
    this.arcs = [];
    this.particles = [];
    this.floatingTexts = [];
    this.synergyLinks = [];

    // Wave spawning state
    this.spawning = false;
    this.spawnQueue = 0;
    this.spawnTimer = 0;
    this.activeWaveCfg = null;

    // Interaction state
    this.buildTypeId = "pulse";
    this.selectedTower = null;
    this.hoverTile = null;

    // Timing
    this.lastTimestamp = 0;
    this.elapsedTime = 0;

    this.cacheUI();
    this.buildTowerDock();
    this.bindEvents();
    this.syncHUD();

    requestAnimationFrame((ts) => this.loop(ts));
  }

  cacheUI() {
    this.ui = {
      gold: document.getElementById("gold-display"),
      lives: document.getElementById("lives-display"),
      wave: document.getElementById("wave-display"),
      synergy: document.getElementById("synergy-display"),
      score: document.getElementById("score-display"),
      time: document.getElementById("time-display"),
      levelBtn: document.getElementById("level-btn"),
      waveBtn: document.getElementById("wave-btn"),
      speedBtn: document.getElementById("speed-btn"),
      pauseBtn: document.getElementById("pause-btn"),
      restartBtn: document.getElementById("restart-btn"),
      dock: document.getElementById("tower-dock"),
      overlay: document.getElementById("overlay"),
      overlayTitle: document.getElementById("overlay-title"),
      overlaySubtitle: document.getElementById("overlay-subtitle"),
      endScore: document.getElementById("end-score"),
      endDefeated: document.getElementById("end-defeated"),
      endSynergies: document.getElementById("end-synergies"),
      overlayBtn: document.getElementById("overlay-btn"),
      overlayMenuBtn: document.getElementById("overlay-menu-btn"),
      mainMenu: document.getElementById("main-menu"),
      menuHome: document.getElementById("menu-home"),
      menuLevels: document.getElementById("menu-levels"),
      levelGrid: document.getElementById("level-grid"),
      menuLevelsBtn: document.getElementById("menu-levels-btn"),
      menuInstructions: document.getElementById("menu-instructions"),
      menuAbout: document.getElementById("menu-about"),
      menuPlayBtn: document.getElementById("menu-play-btn"),
      menuInstructionsBtn: document.getElementById("menu-instructions-btn"),
      menuAboutBtn: document.getElementById("menu-about-btn"),
      menuBackBtns: document.querySelectorAll("[data-menu-back]"),
      tutorialBanner: document.getElementById("tutorial-banner"),
      tutorialStep: document.getElementById("tutorial-step"),
      tutorialText: document.getElementById("tutorial-text"),
      inspEmpty: document.getElementById("inspector-empty"),
      inspDetails: document.getElementById("inspector-details"),
      inspDot: document.getElementById("insp-dot"),
      inspName: document.getElementById("insp-name"),
      inspLevel: document.getElementById("insp-level"),
      inspDmg: document.getElementById("insp-dmg"),
      inspRate: document.getElementById("insp-rate"),
      inspRange: document.getElementById("insp-range"),
      inspLinks: document.getElementById("insp-links"),
      inspSynergies: document.getElementById("insp-synergies"),
      upgradeBtn: document.getElementById("upgrade-btn"),
      sellBtn: document.getElementById("sell-btn"),
    };
  }

  getTowerIconSVG(id) {
    if (id === "pulse") {
      return `<svg viewBox="0 0 28 28" width="22" height="22">
        <rect x="3" y="3" width="22" height="22" rx="6" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>
        <rect x="14" y="9.5" width="11" height="3" fill="#cbd5e1"/>
        <rect x="14" y="15.5" width="11" height="3" fill="#cbd5e1"/>
        <circle cx="13" cy="14" r="6" fill="#38bdf8"/>
        <circle cx="13" cy="14" r="2.5" fill="#e0f2fe"/>
      </svg>`;
    }
    if (id === "frost") {
      return `<svg viewBox="0 0 28 28" width="22" height="22">
        <polygon points="14,2 24,8 24,20 14,26 4,20 4,8" fill="#0f2c3a" stroke="#67e8f9" stroke-width="1.5"/>
        <polygon points="22,14 14,9 6,14 14,19" fill="#22d3ee"/>
        <polygon points="18,14 14,11 10,14 14,17" fill="#cffafe"/>
      </svg>`;
    }
    if (id === "spark") {
      return `<svg viewBox="0 0 28 28" width="22" height="22">
        <circle cx="14" cy="14" r="11" fill="#27272a" stroke="#d97706" stroke-width="2"/>
        <circle cx="14" cy="14" r="7" fill="none" stroke="#a16207" stroke-width="1.5"/>
        <circle cx="14" cy="14" r="5" fill="#fde047"/>
        <circle cx="14" cy="14" r="2.2" fill="#fef9c3"/>
      </svg>`;
    }
    if (id === "prism") {
      return `<svg viewBox="0 0 28 28" width="22" height="22">
        <circle cx="14" cy="14" r="11" fill="#1e1b4b" stroke="#a78bfa" stroke-width="1.8"/>
        <polygon points="22,14 9,7 9,21" fill="#a78bfa"/>
        <circle cx="14" cy="14" r="3" fill="#ede9fe"/>
      </svg>`;
    }
    if (id === "vortex") {
      return `<svg viewBox="0 0 28 28" width="22" height="22">
        <circle cx="14" cy="14" r="11" fill="#042f2e" stroke="#2dd4bf" stroke-width="1.8"/>
        <circle cx="14" cy="14" r="6" fill="none" stroke="#5eead4" stroke-width="1.8"/>
        <circle cx="14" cy="14" r="2.5" fill="#ccfbf1"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 28 28" width="22" height="22">
      <rect x="3" y="3" width="22" height="22" rx="5" fill="#292524" stroke="#c2410c" stroke-width="1.8"/>
      <rect x="13" y="9" width="11" height="10" fill="#44403c"/>
      <circle cx="12" cy="14" r="6" fill="#ea580c"/>
      <circle cx="12" cy="14" r="3" fill="#fdba74"/>
    </svg>`;
  }

  buildTowerDock() {
    this.ui.dock.innerHTML = "";
    for (const id of TOWER_ORDER) {
      const spec = TOWER_TYPES[id];
      const card = document.createElement("button");
      card.className = "tower-card";
      card.dataset.towerId = id;
      card.innerHTML = `
        <div class="tower-card-left">
          <span class="tower-swatch" style="background:transparent">${this.getTowerIconSVG(id)}</span>
          <div style="text-align:left">
            <div class="tower-card-title">${spec.name}</div>
            <div class="tower-card-role">${spec.role} · [${spec.key}]</div>
          </div>
        </div>
        <span class="tower-card-cost">${spec.cost}g</span>
      `;
      card.addEventListener("click", () => {
        this.buildTypeId = this.buildTypeId === id ? null : id;
        this.selectedTower = null;
        this.syncHUD();
      });
      this.ui.dock.appendChild(card);
    }
  }

  bindEvents() {
    this.canvas.addEventListener("mousemove", (e) => {
      this.hoverTile = this.getTileFromEvent(e);
    });

    this.canvas.addEventListener("mouseleave", () => {
      this.hoverTile = null;
    });

    this.canvas.addEventListener("click", (e) => {
      if (this.gameOver || this.inMenu) return;
      const tile = this.getTileFromEvent(e);
      if (tile) this.handleBoardTap(tile);
    });

    // Touch controls for mobile / tablet placement
    this.canvas.addEventListener("touchstart", (e) => {
      if (this.gameOver || this.inMenu || !e.touches.length) return;
      e.preventDefault();
      this.hoverTile = this.getTileFromEvent(e.touches[0]);
    }, { passive: false });

    this.canvas.addEventListener("touchmove", (e) => {
      if (this.gameOver || this.inMenu || !e.touches.length) return;
      e.preventDefault();
      this.hoverTile = this.getTileFromEvent(e.touches[0]);
    }, { passive: false });

    this.canvas.addEventListener("touchend", (e) => {
      if (this.gameOver || this.inMenu) return;
      e.preventDefault();
      if (this.hoverTile) {
        this.handleBoardTap(this.hoverTile);
      }
      this.hoverTile = null;
    }, { passive: false });

    this.ui.levelBtn.addEventListener("click", () => {
      this.showMenu("levels");
    });
    this.ui.waveBtn.addEventListener("click", () => this.startNextWave());
    this.ui.speedBtn.addEventListener("click", () => {
      this.speedMultiplier = this.speedMultiplier === 1 ? 2 : 1;
      this.ui.speedBtn.textContent = `${this.speedMultiplier}x`;
    });
    this.ui.pauseBtn.addEventListener("click", () => {
      this.paused = !this.paused;
      this.ui.pauseBtn.textContent = this.paused ? "Resume" : "Pause";
    });
    this.ui.restartBtn.addEventListener("click", () => this.reset());

    this.ui.upgradeBtn.addEventListener("click", () => this.upgradeSelectedTower());
    this.ui.sellBtn.addEventListener("click", () => this.sellSelectedTower());
    this.ui.overlayBtn.addEventListener("click", () => this.reset());
    this.ui.overlayMenuBtn.addEventListener("click", () => {
      this.reset();
      this.showMenu("home");
    });

    // Main menu navigation
    this.ui.menuPlayBtn.addEventListener("click", () => {
      this.inMenu = false;
      this.ui.mainMenu.classList.add("hidden");
      this.syncHUD();
    });
    this.ui.menuLevelsBtn.addEventListener("click", () => this.showMenu("levels"));
    this.ui.menuInstructionsBtn.addEventListener("click", () => this.showMenu("instructions"));
    this.ui.menuAboutBtn.addEventListener("click", () => this.showMenu("about"));
    this.ui.menuBackBtns.forEach((btn) => {
      btn.addEventListener("click", () => this.showMenu("home"));
    });

    window.addEventListener("keydown", (e) => {
      if (this.gameOver || this.inMenu) return;
      if (e.key === "1") this.buildTypeId = "pulse";
      else if (e.key === "2") this.buildTypeId = "frost";
      else if (e.key === "3") this.buildTypeId = "spark";
      else if (e.key === "4") this.buildTypeId = "flare";
      else if (e.key === "5") this.buildTypeId = "prism";
      else if (e.key === "6") this.buildTypeId = "vortex";
      else if (e.key === "Escape") {
        this.buildTypeId = null;
        this.selectedTower = null;
      } else if (e.key === " ") {
        e.preventDefault();
        this.startNextWave();
      } else if (e.key.toLowerCase() === "p") {
        this.paused = !this.paused;
        this.ui.pauseBtn.textContent = this.paused ? "Resume" : "Pause";
      }
      this.syncHUD();
    });
  }

  handleBoardTap(tile) {
    const existing = this.towers.find((t) => t.col === tile.col && t.row === tile.row);
    if (existing) {
      this.selectedTower = existing;
      this.buildTypeId = null;
      this.syncHUD();
      return;
    }

    if (this.buildTypeId) {
      this.tryPlaceTower(tile.col, tile.row, this.buildTypeId);
    } else {
      this.selectedTower = null;
      this.syncHUD();
    }
  }

  getTileFromEvent(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = CONFIG.WIDTH / rect.width;
    const scaleY = CONFIG.HEIGHT / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    const col = Math.floor(x / CONFIG.TILE);
    const row = Math.floor(y / CONFIG.TILE);
    if (col < 0 || col >= CONFIG.COLS || row < 0 || row >= CONFIG.ROWS) return null;
    return { col, row };
  }

  canPlaceAt(col, row) {
    const key = `${col},${row}`;
    if (PATH_TILES.has(key)) return false;
    if ((this.level === 2 || this.level >= 4) && PATH_TILES_2.has(key)) return false;
    if (OBSTACLE_MAP.has(key)) return false;
    return !this.towers.some((t) => t.col === col && t.row === row);
  }

  tryPlaceTower(col, row, typeId) {
    const spec = TOWER_TYPES[typeId];
    const cx = col * CONFIG.TILE + CONFIG.TILE / 2;
    const cy = row * CONFIG.TILE + CONFIG.TILE / 2;

    if (!this.canPlaceAt(col, row)) {
      this.floatingTexts.push(new FloatingText(cx, cy - 12, "Blocked", "#fca5a5"));
      return;
    }
    if (this.gold < spec.cost) {
      this.floatingTexts.push(new FloatingText(cx, cy - 12, "Need Gold", "#fde047"));
      return;
    }

    this.gold -= spec.cost;
    const prevLinks = this.synergyLinks.length;
    const tower = new Tower(col, row, typeId);
    this.towers.push(tower);
    this.synergyLinks = SynergySystem.recompute(this.towers);
    this.spawnBurst(tower.x, tower.y, spec.color, 10);

    const newLinks = this.synergyLinks.length - prevLinks;
    if (newLinks > 0) {
      const bonus = newLinks * 100;
      this.score += bonus;
      this.floatingTexts.push(new FloatingText(tower.x, tower.y - 24, `SYNERGY +${bonus}`, "#fde047"));
      SoundFX.playSynergy();
    } else {
      SoundFX.playPlace();
    }

    this.selectedTower = tower;
    this.syncHUD();
  }

  upgradeSelectedTower() {
    if (!this.selectedTower) return;
    const cost = this.selectedTower.getUpgradeCost();
    if (this.gold < cost) return;
    this.gold -= this.selectedTower.upgrade();
    this.synergyLinks = SynergySystem.recompute(this.towers);
    this.spawnBurst(this.selectedTower.x, this.selectedTower.y, "#fbbf24", 12);
    this.syncHUD();
  }

  sellSelectedTower() {
    if (!this.selectedTower) return;
    this.gold += this.selectedTower.getSellValue();
    this.towers = this.towers.filter((t) => t.id !== this.selectedTower.id);
    this.selectedTower = null;
    this.synergyLinks = SynergySystem.recompute(this.towers);
    this.syncHUD();
  }

  startNextWave() {
    if (this.spawning || this.waveIndex >= WAVES.length || this.gameOver) return;
    this.activeWaveCfg = WAVES[this.waveIndex];
    this.spawnQueue = this.activeWaveCfg.count;
    this.spawnTimer = 0;
    this.spawning = true;
    this.waveIndex += 1;
    this.syncHUD();
  }

  reset() {
    this.gold =
      this.level === 6 ? 240 :
      this.level === 5 ? 160 :
      this.level === 4 ? CONFIG.START_GOLD + 180 :
      this.level === 3 ? CONFIG.START_GOLD + 120 :
      this.level === 2 ? CONFIG.START_GOLD + 60 :
      CONFIG.START_GOLD;
    this.lives = CONFIG.START_LIVES;
    this.score = 0;
    this.defeatedCount = 0;
    // Timed levels: Lv 2 (240s), Lv 4 (220s), Lv 5 (200s), Final Lv 6 (180s)
    this.timeLeft =
      this.level === 6 ? 180 :
      this.level === 5 ? 200 :
      this.level === 4 ? 220 :
      this.level === 2 ? 240 :
      null;
    this.waveIndex = 0;
    this.speedMultiplier = 1;
    this.paused = false;
    this.gameOver = false;
    this.towers = [];
    this.enemies = [];
    this.projectiles = [];
    this.arcs = [];
    this.particles = [];
    this.floatingTexts = [];
    this.synergyLinks = [];
    this.hazards = [];
    this.hazardTimer = 6;
    this.spawnToggle = 0;

    // Level progression (persisted in localStorage)
    this.maxUnlockedLevel = Number(localStorage.getItem("ts_maxUnlocked") || 1);
    try {
      this.completedLevels = new Set(JSON.parse(localStorage.getItem("ts_completed") || "[]"));
    } catch {
      this.completedLevels = new Set();
    }
    this.spawning = false;
    this.spawnQueue = 0;
    this.activeWaveCfg = null;
    this.selectedTower = null;
    this.buildTypeId = "pulse";
    this.ui.overlay.classList.add("hidden");
    this.ui.speedBtn.textContent = "1x";
    this.ui.pauseBtn.textContent = "Pause";
    this.syncHUD();
  }

  saveProgress() {
    localStorage.setItem("ts_maxUnlocked", String(this.maxUnlockedLevel));
    localStorage.setItem("ts_completed", JSON.stringify([...this.completedLevels]));
  }

  renderLevelGrid() {
    this.ui.levelGrid.innerHTML = "";
    for (let lvl = 1; lvl <= 6; lvl++) {
      const isCompleted = this.completedLevels.has(lvl);
      const isUnlocked = lvl <= this.maxUnlockedLevel;
      const btn = document.createElement("button");
      btn.className = `level-card ${isCompleted ? "completed" : isUnlocked ? "available" : "locked"}`;
      btn.disabled = !isUnlocked;
      const label = lvl === 6 ? "Final" : `Lv ${lvl}`;
      const status = isCompleted ? "Completed" : isUnlocked ? "Available" : "Locked";
      btn.innerHTML = `
        <span class="level-card-num">${label}</span>
        <span class="level-card-status">${status}</span>
      `;
      if (isUnlocked) {
        btn.addEventListener("click", () => {
          this.level = lvl;
          this.ui.levelBtn.textContent = lvl === 6 ? "Final (Lv 6)" : `Level ${lvl}`;
          this.inMenu = false;
          this.ui.mainMenu.classList.add("hidden");
          this.reset();
        });
      }
      this.ui.levelGrid.appendChild(btn);
    }
  }

  showMenu(screen) {
    this.inMenu = true;
    this.ui.mainMenu.classList.remove("hidden");
    this.ui.menuHome.classList.toggle("hidden", screen !== "home");
    this.ui.menuLevels.classList.toggle("hidden", screen !== "levels");
    this.ui.menuInstructions.classList.toggle("hidden", screen !== "instructions");
    this.ui.menuAbout.classList.toggle("hidden", screen !== "about");
    if (screen === "levels") this.renderLevelGrid();
  }

  loop(timestamp) {
    if (!this.lastTimestamp) this.lastTimestamp = timestamp;
    const rawDt = Math.min(0.05, (timestamp - this.lastTimestamp) / 1000);
    this.lastTimestamp = timestamp;

    if (!this.paused && !this.gameOver && !this.inMenu) {
      const dt = rawDt * this.speedMultiplier;
      this.elapsedTime += dt;
      this.update(dt);
    }

    this.renderer.render(this, this.elapsedTime);
    requestAnimationFrame((ts) => this.loop(ts));
  }

  update(dt) {
    // Countdown timer (ticks once Wave 1 has started)
    if (this.timeLeft !== null && this.waveIndex > 0) {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        this.syncHUD();
        this.triggerEnd("Time's Up!", `You ran out of time on ${this.level === 6 ? "Final Level" : `Level ${this.level}`}. Score: ${this.score.toLocaleString()}`);
        return;
      }
      this.updateTimeDisplay();
    }

    // Spawn enemies (Levels 2, 4, 5 & Final alternate across both simultaneous lanes)
    if (this.spawning && this.activeWaveCfg) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.spawnQueue > 0) {
        const lane = (this.level === 2 || this.level >= 4) && this.spawnToggle % 2 === 1 ? PATH_POINTS_2 : PATH_POINTS;
        this.spawnToggle += 1;
        const hpMult = this.level === 6 ? 1.7 : this.level === 5 ? 1.45 : 1.0;
        const cfg = hpMult > 1
          ? { ...this.activeWaveCfg, hp: Math.round(this.activeWaveCfg.hp * hpMult) }
          : this.activeWaveCfg;
        this.enemies.push(new Enemy(cfg, lane));
        this.spawnQueue -= 1;
        const pace = this.level === 6 ? 0.55 : this.level >= 4 ? 0.65 : this.level === 2 ? 0.78 : 1.0;
        this.spawnTimer = this.activeWaveCfg.interval * pace;
      }
      if (this.spawnQueue <= 0) {
        this.spawning = false;
      }
    }

    // Dynamic EMP hazards in Levels 2, 4, 5 & Final
    if ((this.level === 2 || this.level >= 4) && this.waveIndex > 0) {
      this.hazardTimer -= dt;
      if (this.hazardTimer <= 0) {
        const hx = 180 + Math.random() * 540;
        const hy = 90 + Math.random() * 360;
        this.hazards = [{ x: hx, y: hy, radius: this.level >= 4 ? 85 : 75, life: 5.0 }];
        if (this.level >= 4) {
          this.hazards.push({
            x: 180 + Math.random() * 540,
            y: 90 + Math.random() * 360,
            radius: 65,
            life: 4.5,
          });
        }
        this.hazardTimer = this.level === 6 ? 7.0 : this.level >= 4 ? 8.0 : 9.0;
      }
      for (const h of this.hazards) h.life -= dt;
      this.hazards = this.hazards.filter((h) => h.life > 0);
    }

    // Update enemies
    for (const e of this.enemies) {
      e.update(dt);
      if (e.reachedEnd) {
        this.lives -= 1;
        e.dead = true;
        this.syncHUD();
        if (this.lives <= 0) {
          this.triggerEnd("Defeat", "Your core was overwhelmed. Try building stronger synergy clusters!");
          return;
        }
      }
    }
    this.enemies = this.enemies.filter((e) => !e.dead && !e.reachedEnd);

    // Update towers (EMP hazards temporarily disable towers inside them)
    for (const t of this.towers) {
      const disabled = this.hazards.some((h) => Math.hypot(t.x - h.x, t.y - h.y) <= h.radius);
      if (disabled) continue;
      t.cooldown -= dt;
      const target = this.findTarget(t);
      if (target) {
        t.angle = Math.atan2(target.y - t.y, target.x - t.x);
        if (t.cooldown <= 0) {
          this.fireTower(t, target);
          t.cooldown = 1 / t.fireRate;
        }
      }
    }

    // Update projectiles
    for (const p of this.projectiles) {
      p.update(dt, this.enemies, (proj, hitEnemy) => this.handleProjectileHit(proj, hitEnemy));
    }
    this.projectiles = this.projectiles.filter((p) => !p.done);

    // Update effects
    this.arcs.forEach((a) => a.update(dt));
    this.arcs = this.arcs.filter((a) => a.life > 0);

    this.particles.forEach((p) => p.update(dt));
    this.particles = this.particles.filter((p) => p.life > 0);

    this.floatingTexts.forEach((f) => f.update(dt));
    this.floatingTexts = this.floatingTexts.filter((f) => f.life > 0);

    // Check victory
    if (!this.spawning && this.enemies.length === 0 && this.waveIndex >= WAVES.length && !this.gameOver) {
      this.completedLevels.add(this.level);
      if (this.level >= this.maxUnlockedLevel && this.level < 6) {
        this.maxUnlockedLevel = this.level + 1;
      }
      this.saveProgress();
      const nextMsg = this.level < 6 ? ` Level ${this.level + 1} is now unlocked!` : " You conquered all 6 levels!";
      this.triggerEnd("Victory!", `You defended all ${WAVES.length} waves with ${this.synergyLinks.length} synergy links!${nextMsg}`);
    }
  }

  findTarget(tower) {
    let best = null;
    for (const e of this.enemies) {
      if (e.dead || e.reachedEnd) continue;
      if (Math.hypot(e.x - tower.x, e.y - tower.y) <= tower.range) {
        if (!best || e.progress > best.progress) {
          best = e;
        }
      }
    }
    return best;
  }

  fireTower(tower, target) {
    SoundFX.playAttack(tower.typeId);
    if (tower.typeId === "spark") {
      // Instant chain lightning
      const visited = new Set([target]);
      const points = [{ x: tower.x, y: tower.y }, { x: target.x, y: target.y }];
      this.damageEnemy(target, tower.damage, tower.spec.color);
      if (tower.chainSlow > 0) target.applySlow(tower.chainSlow, 1.4);

      let current = target;
      for (let i = 0; i < tower.chains; i++) {
        let next = null;
        let bestDist = 115;
        for (const e of this.enemies) {
          if (e.dead || visited.has(e)) continue;
          const d = Math.hypot(e.x - current.x, e.y - current.y);
          if (d < bestDist) {
            bestDist = d;
            next = e;
          }
        }
        if (!next) break;
        visited.add(next);
        points.push({ x: next.x, y: next.y });
        this.damageEnemy(next, tower.damage * 0.72, tower.spec.color);
        if (tower.chainSlow > 0) next.applySlow(tower.chainSlow, 1.4);
        current = next;
      }
      this.arcs.push(new LightningArc(points, tower.chainSlow > 0 ? "#c4b5fd" : tower.spec.color));
    } else {
      this.projectiles.push(new Projectile(tower, target));
    }
  }

  handleProjectileHit(proj, target) {
    let dmg = proj.damage;
    const isShatter = proj.shatterBonus > 0 && target.slowTimer > 0;
    if (isShatter) {
      dmg *= 1 + proj.shatterBonus;
      this.score += 25;
      this.floatingTexts.push(new FloatingText(target.x, target.y - 22, "SHATTER! +25", "#67e8f9"));
    }

    if (proj.splashRadius > 0) {
      this.spawnBurst(target.x, target.y, proj.color, 12);
      this.floatingTexts.push(new FloatingText(target.x, target.y - 16, `-${Math.round(dmg)}`, "#fdba74"));
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (Math.hypot(e.x - target.x, e.y - target.y) <= proj.splashRadius) {
          this.damageEnemy(e, dmg, proj.color);
        }
      }
    } else {
      this.damageEnemy(target, dmg, proj.color);
      if (proj.slowFactor > 0) {
        target.applySlow(proj.slowFactor, proj.slowDuration);
        this.spawnBurst(target.x, target.y, "#67e8f9", 5);
        this.floatingTexts.push(new FloatingText(target.x, target.y - 18, "SLOW", "#67e8f9"));
      }
    }
  }

  damageEnemy(enemy, amount, color) {
    if (enemy.dead) return;
    enemy.hp -= amount;
    if (enemy.hp <= 0) {
      enemy.dead = true;
      this.defeatedCount += 1;
      this.gold += enemy.reward;
      this.score += enemy.reward * 10 + this.synergyLinks.length * 10;
      this.spawnBurst(enemy.x, enemy.y, color, 8);
      this.floatingTexts.push(new FloatingText(enemy.x, enemy.y - 10, `+${enemy.reward}g`, "#fbbf24"));
      this.syncHUD();
    }
  }

  spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      this.particles.push(new Particle(x, y, color, 95, 2.5, 0.35));
    }
  }

  triggerEnd(title, subtitle) {
    this.gameOver = true;
    if (title === "Victory!") SoundFX.playVictory();
    else SoundFX.playDefeat();
    this.ui.overlayTitle.textContent = title;
    this.ui.overlaySubtitle.textContent = subtitle;
    this.ui.endScore.textContent = this.score.toLocaleString();
    this.ui.endDefeated.textContent = this.defeatedCount;
    this.ui.endSynergies.textContent = this.synergyLinks.length;
    this.ui.overlay.classList.remove("hidden");
  }

  updateTutorialState() {
    if (this.inMenu || this.gameOver || this.waveIndex > 0 || this.level !== 1) {
      this.tutorialHintTile = null;
      this.ui.tutorialBanner.classList.add("hidden");
      return;
    }

    this.ui.tutorialBanner.classList.remove("hidden");
    if (this.towers.length === 0) {
      this.tutorialHintTile = { col: 4, row: 3 };
      this.ui.tutorialStep.textContent = "Level 1 · Step 1/2";
      this.ui.tutorialText.innerHTML = "Place a <strong>Pulse</strong> tower (1) on the pulsing pad near the road.";
    } else if (this.synergyLinks.length === 0) {
      const first = this.towers[0];
      // Suggest an adjacent open tile next to the first placed tower
      const adj = [
        { col: first.col, row: first.row + 1 },
        { col: first.col, row: first.row - 1 },
        { col: first.col + 1, row: first.row },
        { col: first.col - 1, row: first.row },
      ].find((t) => t.col >= 0 && t.col < CONFIG.COLS && t.row >= 0 && t.row < CONFIG.ROWS && this.canPlaceAt(t.col, t.row));
      this.tutorialHintTile = adj || null;
      this.ui.tutorialStep.textContent = "Level 1 · Step 2/2";
      this.ui.tutorialText.innerHTML = "Place a <strong>Frost</strong> tower (2) on the pulsing pad to forge a <strong>Shatter</strong> synergy!";
    } else {
      this.tutorialHintTile = null;
      this.ui.tutorialStep.textContent = "Synergy Ready!";
      this.ui.tutorialText.innerHTML = "Great! Press <strong>Start Wave</strong> (Space) to defeat Wave 1.";
    }
  }

  updateTimeDisplay() {
    if (this.timeLeft === null) {
      this.ui.time.textContent = "∞";
      this.ui.time.style.color = "";
      return;
    }
    const secs = Math.ceil(this.timeLeft);
    const m = Math.floor(secs / 60);
    const s = String(secs % 60).padStart(2, "0");
    this.ui.time.textContent = `${m}:${s}`;
    this.ui.time.style.color = secs <= 30 ? "#fb7185" : "";
  }

  syncHUD() {
    this.ui.gold.textContent = this.gold;
    this.ui.lives.textContent = this.lives;
    this.ui.wave.textContent = `${this.waveIndex} / ${WAVES.length}`;
    this.ui.synergy.textContent = this.synergyLinks.length;
    this.ui.score.textContent = this.score.toLocaleString();
    this.updateTimeDisplay();
    this.ui.waveBtn.disabled = this.spawning || this.waveIndex >= WAVES.length || this.gameOver;
    this.updateTutorialState();

    // Dock cards
    for (const card of this.ui.dock.querySelectorAll(".tower-card")) {
      const id = card.dataset.towerId;
      const spec = TOWER_TYPES[id];
      card.classList.toggle("selected", this.buildTypeId === id);
      card.classList.toggle("unaffordable", this.gold < spec.cost);
    }

    // Inspector
    if (!this.selectedTower) {
      this.ui.inspEmpty.classList.remove("hidden");
      this.ui.inspDetails.classList.add("hidden");
    } else {
      const t = this.selectedTower;
      const upCost = t.getUpgradeCost();
      this.ui.inspEmpty.classList.add("hidden");
      this.ui.inspDetails.classList.remove("hidden");
      this.ui.inspDot.style.background = t.spec.color;
      this.ui.inspName.textContent = t.spec.name;
      this.ui.inspLevel.textContent = `Level ${t.level}`;
      this.ui.inspDmg.textContent = Math.round(t.damage);
      this.ui.inspRate.textContent = `${t.fireRate.toFixed(1)}/s`;
      this.ui.inspRange.textContent = Math.round(t.range);
      this.ui.inspLinks.textContent = t.synergies.length;

      this.ui.inspSynergies.innerHTML = t.synergies
        .map((s) => `<span class="pair-badge ${s.badgeClass}">${s.name}</span>`)
        .join("");

      this.ui.upgradeBtn.textContent = `Upgrade (${upCost}g)`;
      this.ui.upgradeBtn.disabled = this.gold < upCost;
      this.ui.sellBtn.textContent = `Sell (+${t.getSellValue()}g)`;
    }
  }
}

// Start the game once DOM is ready
window.addEventListener("DOMContentLoaded", () => {
  new Game();
});
