import { CONFIG } from './config.js';

export function updateBall(ball, p) {
  ball.x += ball.vx;
  ball.y += ball.vy;
  ball.vx *= ball.friction;
  ball.vy *= ball.friction;

  const f = CONFIG.pitch;
  const goalTop = (f.y + f.height / 2) - f.goalWidth / 2;
  const goalBottom = (f.y + f.height / 2) + f.goalWidth / 2;

  // Touchlines (top and bottom)
  if (ball.y - ball.radius < f.y) {
    ball.y = f.y + ball.radius;
    ball.vy *= -0.7;
  } else if (ball.y + ball.radius > f.y + f.height) {
    ball.y = f.y + f.height - ball.radius;
    ball.vy *= -0.7;
  }

  // Goal lines (left and right)
  // ARCADE RULE: The ball stays in play if it hits the goal line OUTSIDE the goal mouth.
  // We only allow goals when crossing the goal line strictly between goalTop and goalBottom.
  if (ball.x - ball.radius < f.x) {
    if (ball.y >= goalTop && ball.y <= goalBottom) {
      return 'GOAL_AWAY'; // Ball crossed left goal line in goal mouth
    } else {
      ball.x = f.x + ball.radius;
      ball.vx *= -0.7;
    }
  } else if (ball.x + ball.radius > f.x + f.width) {
    if (ball.y >= goalTop && ball.y <= goalBottom) {
      return 'GOAL_HOME'; // Ball crossed right goal line in goal mouth
    } else {
      ball.x = f.x + f.width - ball.radius;
      ball.vx *= -0.7;
    }
  }
  return null;
}

export function resolveCollisions(players, ball) {
  for (const p of players) {
    const dx = ball.x - p.x;
    const dy = ball.y - p.y;
    const dist = Math.hypot(dx, dy);
    const minDist = ball.radius + p.radius;
    if (dist < minDist) {
      if (dist === 0) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = minDist - dist;
      ball.x += nx * overlap;
      ball.y += ny * overlap;

      // Kick impulse if player is kicking or just general bounce/dribble
      const relVx = ball.vx - p.vx;
      const relVy = ball.vy - p.vy;
      const normalVel = relVx * nx + relVy * ny;
      if (normalVel < 0) {
        const restitution = 0.6;
        const impulse = -(1 + restitution) * normalVel;
        ball.vx += nx * impulse;
        ball.vy += ny * impulse;
      }
    }
  }
}
