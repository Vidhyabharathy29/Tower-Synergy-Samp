// Entity classes for Tower Synergy

class Tower {
  constructor(col, row, typeId) {
    const spec = TOWER_TYPES[typeId];
    this.id = `${typeId}-${col}-${row}-${Math.random().toString(36).slice(2, 6)}`;
    this.col = col;
    this.row = row;
    this.x = col * CONFIG.TILE + CONFIG.TILE / 2;
    this.y = row * CONFIG.TILE + CONFIG.TILE / 2;
    this.typeId = typeId;
    this.spec = spec;
    this.level = 1;
    this.totalSpent = spec.cost;
    this.angle = 0;
    this.cooldown = 0;

    // Effective stats (recomputed by SynergySystem)
    this.damage = spec.damage;
    this.fireRate = spec.fireRate;
    this.range = spec.range;
    this.slowFactor = spec.slowFactor || 0;
    this.slowDuration = spec.slowDuration || 0;
    this.chains = spec.chains || 0;
    this.splashRadius = spec.splashRadius || 0;
    this.shatterBonus = 0;
    this.chainSlow = 0; // Shared Frost+Spark synergy: chain lightning slows enemies
    this.synergies = []; // [{ id, name, badgeClass, color }]
  }

  getUpgradeCost() {
    return Math.round(this.spec.upgradeCost * Math.pow(1.45, this.level - 1));
  }

  getSellValue() {
    return Math.round(this.totalSpent * CONFIG.SELL_REFUND);
  }

  upgrade() {
    const cost = this.getUpgradeCost();
    this.level += 1;
    this.totalSpent += cost;
    return cost;
  }
}

class Enemy {
  constructor(waveCfg, pathPoints = PATH_POINTS) {
    this.pathPoints = pathPoints;
    this.x = pathPoints[0].x;
    this.y = pathPoints[0].y;
    this.pathIndex = 0;
    this.maxHp = waveCfg.hp;
    this.hp = waveCfg.hp;
    this.baseSpeed = waveCfg.speed;
    this.reward = waveCfg.reward;
    this.color = waveCfg.color;
    this.radius = 12;
    this.slowTimer = 0;
    this.slowFactor = 0;
    this.progress = 0; // total distance traveled for targeting priority
    this.dead = false;
    this.reachedEnd = false;
  }

  applySlow(factor, duration) {
    if (factor >= this.slowFactor || this.slowTimer <= 0) {
      this.slowFactor = factor;
      this.slowTimer = Math.max(this.slowTimer, duration);
    }
  }

  update(dt) {
    if (this.slowTimer > 0) {
      this.slowTimer -= dt;
      if (this.slowTimer <= 0) {
        this.slowFactor = 0;
      }
    }

    const speed = this.baseSpeed * (1 - this.slowFactor);
    let step = speed * dt;

    while (step > 0 && this.pathIndex < this.pathPoints.length - 1) {
      const target = this.pathPoints[this.pathIndex + 1];
      const dx = target.x - this.x;
      const dy = target.y - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= step) {
        this.x = target.x;
        this.y = target.y;
        this.progress += dist;
        step -= dist;
        this.pathIndex += 1;
      } else {
        this.x += (dx / dist) * step;
        this.y += (dy / dist) * step;
        this.progress += step;
        step = 0;
      }
    }

    if (this.pathIndex >= this.pathPoints.length - 1) {
      this.reachedEnd = true;
    }
  }
}

class Projectile {
  constructor(tower, target) {
    this.x = tower.x;
    this.y = tower.y;
    this.target = target;
    this.typeId = tower.typeId;
    this.color = tower.spec.color;
    this.speed = tower.spec.projectileSpeed || 380;
    this.damage = tower.damage;
    this.slowFactor = tower.slowFactor;
    this.slowDuration = tower.slowDuration;
    this.splashRadius = tower.splashRadius;
    this.shatterBonus = tower.shatterBonus;
    this.done = false;
  }

  update(dt, enemies, onHit) {
    if (!this.target || this.target.dead || this.target.reachedEnd) {
      // Find a nearby fallback target if primary died mid-flight
      this.target = enemies.find((e) => !e.dead && !e.reachedEnd && Math.hypot(e.x - this.x, e.y - this.y) < 120);
      if (!this.target) {
        this.done = true;
        return;
      }
    }

    const dx = this.target.x - this.x;
    const dy = this.target.y - this.y;
    const dist = Math.hypot(dx, dy);
    const move = this.speed * dt;

    if (dist <= move + 6) {
      onHit(this, this.target);
      this.done = true;
    } else {
      this.x += (dx / dist) * move;
      this.y += (dy / dist) * move;
    }
  }
}

class LightningArc {
  constructor(points, color) {
    this.points = points;
    this.color = color;
    this.life = 0.16;
    this.maxLife = 0.16;
  }

  update(dt) {
    this.life -= dt;
  }
}

class Particle {
  constructor(x, y, color, speed, size, life) {
    const angle = Math.random() * Math.PI * 2;
    const mag = speed * (0.4 + Math.random() * 0.6);
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * mag;
    this.vy = Math.sin(angle) * mag;
    this.color = color;
    this.size = size;
    this.life = life;
    this.maxLife = life;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= 0.94;
    this.vy *= 0.94;
    this.life -= dt;
  }
}

class FloatingText {
  constructor(x, y, text, color) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.life = 0.7;
    this.maxLife = 0.7;
  }

  update(dt) {
    this.y -= 28 * dt;
    this.life -= dt;
  }
}
