import { CONFIG } from './config.js';
import { createRandom } from './random.js';
import { updateBall, resolveCollisions } from './physics.js';
import { updateAI } from './ai.js';
import { SoundFX } from './audio.js';

export class World {
  constructor(seed = 12345) {
    this.rng = createRandom(seed);
    this.time = 0; // seconds
    this.matchDuration = CONFIG.matchDuration;
    this.scoreHome = 0;
    this.scoreAway = 0;
    this.state = 'title'; // title, play, paused, goal, fulltime
    this.celebrationTimer = 0;
    this.stamina = 100;
    this.shotPower = 0;
    this.isChargingShot = false;
    this.lastEvent = null;
    this.screenShake = 0;

    this.ball = {
      x: CONFIG.pitch.x + CONFIG.pitch.width / 2,
      y: CONFIG.pitch.y + CONFIG.pitch.height / 2,
      vx: 0,
      vy: 0,
      radius: 8,
      friction: 0.985,
      trail: []
    };

    this.homeTeam = {
      name: CONFIG.teamHome.name,
      color: CONFIG.teamHome.color,
      accent: CONFIG.teamHome.accent,
      possession: false,
      players: []
    };

    this.awayTeam = {
      name: CONFIG.teamAway.name,
      color: CONFIG.teamAway.color,
      accent: CONFIG.teamAway.accent,
      possession: false,
      players: []
    };

    this.initFormations();
  }

  initFormations() {
    const f = CONFIG.pitch;
    const cx = f.x + f.width / 2;
    const cy = f.y + f.height / 2;

    // Home Team (Left attacking right)
    const homePositions = [
      { x: f.x + 30, y: cy, isGK: true },           // GK
      { x: f.x + 200, y: cy - 120, isGK: false },    // Def 1
      { x: f.x + 200, y: cy + 120, isGK: false },    // Def 2
      { x: f.x + 400, y: cy, isGK: false },          // Mid
      { x: f.x + 480, y: cy - 60, isGK: false },     // Striker (Player controlled)
    ];

    this.homeTeam.players = homePositions.map((pos, idx) => ({
      x: pos.x,
      y: pos.y,
      vx: 0,
      vy: 0,
      radius: 14,
      basePosition: { x: pos.x, y: pos.y },
      isGK: pos.isGK,
      isControlled: idx === 4, // Striker is player controlled
      number: idx + 1,
      direction: 1
    }));

    // Away Team (Right attacking left)
    const awayPositions = [
      { x: f.x + f.width - 30, y: cy, isGK: true },
      { x: f.x + f.width - 200, y: cy - 120, isGK: false },
      { x: f.x + f.width - 200, y: cy + 120, isGK: false },
      { x: f.x + f.width - 400, y: cy, isGK: false },
      { x: f.x + f.width - 480, y: cy + 60, isGK: false },
    ];

    this.awayTeam.players = awayPositions.map((pos, idx) => ({
      x: pos.x,
      y: pos.y,
      vx: 0,
      vy: 0,
      radius: 14,
      basePosition: { x: pos.x, y: pos.y },
      isGK: pos.isGK,
      isControlled: false,
      number: idx + 1,
      direction: -1
    }));

    this.resetBall();
  }

  resetBall() {
    const f = CONFIG.pitch;
    this.ball.x = f.x + f.width / 2;
    this.ball.y = f.y + f.height / 2;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.trail = [];
  }

  step(input) {
    if (this.state === 'title') {
      if (input.isPressed('Enter') || input.isPressed('Space')) {
        this.state = 'play';
        SoundFX.whistle();
      }
      return;
    }

    if (this.state === 'paused') {
      if (input.isPressed('KeyP')) {
        this.state = 'play';
      }
      return;
    }

    if (this.state === 'fulltime') {
      if (input.isPressed('KeyR')) {
        this.scoreHome = 0;
        this.scoreAway = 0;
        this.time = 0;
        this.state = 'play';
        this.initFormations();
        SoundFX.whistle();
      }
      return;
    }

    if (this.state === 'goal') {
      this.celebrationTimer -= 1 / 60;
      if (this.celebrationTimer <= 0) {
        this.state = 'play';
        this.initFormations();
      }
      return;
    }

    if (input.isPressed('KeyP')) {
      this.state = 'paused';
      return;
    }

    // Match clock increment
    this.time += 1 / 60;
    if (this.time >= this.matchDuration) {
      this.state = 'fulltime';
      SoundFX.whistle();
      return;
    }

    if (this.screenShake > 0) {
      this.screenShake -= 1;
    }

    // Ball trail update
    this.ball.trail.push({ x: this.ball.x, y: this.ball.y });
    if (this.ball.trail.length > 10) this.ball.trail.shift();

    // Physics & AI update
    updateAI(this.homeTeam, this.awayTeam, this.ball, true, this.rng);
    updateAI(this.awayTeam, this.homeTeam, this.ball, false, this.rng);

    const allPlayers = [...this.homeTeam.players, ...this.awayTeam.players];
    resolveCollisions(allPlayers, this.ball);

    const goalResult = updateBall(this.ball, CONFIG.pitch);
    if (goalResult) {
      SoundFX.cheer();
      this.screenShake = 20;
      if (goalResult === 'GOAL_HOME') {
        this.scoreHome++;
        this.lastEvent = 'GOAL HOME';
      } else {
        this.scoreAway++;
        this.lastEvent = 'GOAL AWAY';
      }
      this.state = 'goal';
      this.celebrationTimer = 1.5;
      return;
    }

    // Player controls (Home Striker)
    const striker = this.homeTeam.players[4];
    let moveX = 0;
    let moveY = 0;
    if (input.isDown('ArrowUp') || input.isDown('KeyW')) moveY = -1;
    if (input.isDown('ArrowDown') || input.isDown('KeyS')) moveY = 1;
    if (input.isDown('ArrowLeft') || input.isDown('KeyA')) moveX = -1;
    if (input.isDown('ArrowRight') || input.isDown('KeyD')) moveX = 1;

    const isSprinting = input.isDown('ShiftLeft') || input.isDown('ShiftRight');
    let speed = 4.5;
    if (isSprinting && this.stamina > 0) {
      speed = 7.0;
      this.stamina = Math.max(0, this.stamina - 0.4);
    } else {
      this.stamina = Math.min(100, this.stamina + 0.2);
    }

    if (moveX !== 0 || moveY !== 0) {
      const len = Math.hypot(moveX, moveY);
      striker.vx = (moveX / len) * speed;
      striker.vy = (moveY / len) * speed;
      striker.direction = moveX !== 0 ? Math.sign(moveX) : striker.direction;
    } else {
      striker.vx = 0;
      striker.vy = 0;
    }

    striker.x += striker.vx;
    striker.y += striker.vy;

    const f = CONFIG.pitch;
    striker.x = Math.max(f.x + striker.radius, Math.min(f.x + f.width - striker.radius, striker.x));
    striker.y = Math.max(f.y + striker.radius, Math.min(f.y + f.height - striker.radius, striker.y));

    // Dribble glue / ball control if close
    const distToBall = Math.hypot(this.ball.x - striker.x, this.ball.y - striker.y);
    if (distToBall < striker.radius + this.ball.radius + 4) {
      this.homeTeam.possession = true;
      this.awayTeam.possession = false;
      // Soft glue
      if (!input.isDown('Space')) {
        this.ball.x = striker.x + striker.direction * 16;
        this.ball.y = striker.y;
        this.ball.vx = striker.vx * 0.5;
        this.ball.vy = striker.vy * 0.5;
      }
    } else {
      this.homeTeam.possession = false;
    }

    // Shot charging (SPACE)
    if (input.isDown('Space')) {
      this.isChargingShot = true;
      this.shotPower = Math.min(100, this.shotPower + 2.5);
    } else if (this.isChargingShot) {
      // Released space -> shoot!
      if (distToBall < striker.radius + this.ball.radius + 15) {
        SoundFX.kick();
        const aimY = (input.isDown('ArrowUp') || input.isDown('KeyW')) ? -3 : (input.isDown('ArrowDown') || input.isDown('KeyS')) ? 3 : 0;
        const powerFactor = (this.shotPower / 100) * 16 + 6;
        this.ball.vx = powerFactor;
        this.ball.vy = aimY * (this.shotPower / 50);
      }
      this.isChargingShot = false;
      this.shotPower = 0;
    }

    // Pass targeting (X)
    if (input.isPressed('KeyX')) {
      if (distToBall < striker.radius + this.ball.radius + 20) {
        SoundFX.kick();
        // Pass to best teammate further upfield
        let bestTeammate = null;
        let maxX = -Infinity;
        for (let i = 0; i < 4; i++) {
          const t = this.homeTeam.players[i];
          if (t.x > maxX) {
            maxX = t.x;
            bestTeammate = t;
          }
        }
        if (bestTeammate) {
          const angle = Math.atan2(bestTeammate.y - this.ball.y, bestTeammate.x - this.ball.x);
          this.ball.vx = Math.cos(angle) * 12;
          this.ball.vy = Math.sin(angle) * 12;
        }
      }
    }
  }
}
