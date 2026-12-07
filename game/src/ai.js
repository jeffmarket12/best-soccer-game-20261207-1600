import { CONFIG } from './config.js';

export function updateAI(team, opponentTeam, ball, isHome, rng) {
  const attackingRight = isHome;
  const targetGoalX = attackingRight ? CONFIG.pitch.x + CONFIG.pitch.width : CONFIG.pitch.x;
  const targetGoalY = CONFIG.pitch.y + CONFIG.pitch.height / 2;

  for (let i = 0; i < team.players.length; i++) {
    const p = team.players[i];
    p.prevX = p.x;
    p.prevY = p.y;

    if (p.isGK) {
      // Goalkeeper logic: stay on goal line, track ball Y
      const gx = attackingRight ? CONFIG.pitch.x + 20 : CONFIG.pitch.x + CONFIG.pitch.width - 20;
      const clampedY = Math.max(
        CONFIG.pitch.y + CONFIG.pitch.height / 2 - 70,
        Math.min(CONFIG.pitch.y + CONFIG.pitch.height / 2 + 70, ball.y)
      );
      p.targetX = gx;
      p.targetY = clampedY;
    } else {
      // Outfield player AI: formation holding + supporting/pressing
      const basePos = p.basePosition;
      const hasBall = team.possession;

      if (hasBall) {
        // Attack support: shift forward towards opponent goal slightly
        const shift = attackingRight ? 60 : -60;
        p.targetX = basePos.x + shift;
        p.targetY = basePos.y + (ball.y - CONFIG.pitch.y - CONFIG.pitch.height / 2) * 0.2;
      } else {
        // Defending: shift back and track nearest opponent or ball
        const shift = attackingRight ? -40 : 40;
        p.targetX = basePos.x + shift;
        p.targetY = basePos.y + (ball.y - basePos.y) * 0.3;
      }
    }

    // Move towards target
    const dx = p.targetX - p.x;
    const dy = p.targetY - p.y;
    const dist = Math.hypot(dx, dy);
    const speed = p.isControlled ? 4.2 : 3.5;

    if (dist > 2) {
      p.vx = (dx / dist) * speed;
      p.vy = (dy / dist) * speed;
    } else {
      p.vx = 0;
      p.vy = 0;
    }

    p.x += p.vx;
    p.y += p.vy;

    // Keep players inside pitch bounds
    const f = CONFIG.pitch;
    p.x = Math.max(f.x + p.radius, Math.min(f.x + f.width - p.radius, p.x));
    p.y = Math.max(f.y + p.radius, Math.min(f.y + f.height - p.radius, p.y));
  }
}
