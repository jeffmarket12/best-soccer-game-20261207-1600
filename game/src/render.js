import { CONFIG } from './config.js';

export function render(ctx, world) {
  ctx.save();

  // Screen shake
  if (world.screenShake > 0) {
    const ox = (Math.random() - 0.5) * 8;
    const oy = (Math.random() - 0.5) * 8;
    ctx.translate(ox, oy);
  }

  // Clear background
  ctx.fillStyle = '#1e5631';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

  renderPitch(ctx);
  renderCrowd(ctx, world);
  renderBall(ctx, world.ball);
  renderTeam(ctx, world.homeTeam);
  renderTeam(ctx, world.awayTeam);
  renderHUD(ctx, world);

  if (world.state === 'title') {
    renderTitleScreen(ctx);
  } else if (world.state === 'paused') {
    renderPausedOverlay(ctx);
  } else if (world.state === 'goal') {
    renderGoalBanner(ctx, world);
  } else if (world.state === 'fulltime') {
    renderFullTimeScreen(ctx, world);
  }

  ctx.restore();
}

function renderPitch(ctx) {
  const f = CONFIG.pitch;

  // Grass stripes
  const stripeWidth = 80;
  ctx.fillStyle = '#1b4d2b';
  for (let x = f.x; x < f.x + f.width; x += stripeWidth * 2) {
    ctx.fillRect(x, f.y, stripeWidth, f.height);
  }

  // Pitch border & lines
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.strokeRect(f.x, f.y, f.width, f.height);

  // Centre line
  ctx.beginPath();
  ctx.moveTo(f.x + f.width / 2, f.y);
  ctx.lineTo(f.x + f.width / 2, f.y + f.height);
  ctx.stroke();

  // Centre circle
  ctx.beginPath();
  ctx.arc(f.x + f.width / 2, f.y + f.height / 2, 70, 0, Math.PI * 2);
  ctx.stroke();

  // Centre spot
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(f.x + f.width / 2, f.y + f.height / 2, 4, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes
  const boxW = 160;
  const boxH = 340;
  // Left box
  ctx.strokeRect(f.x, f.y + (f.height - boxH) / 2, boxW, boxH);
  // Right box
  ctx.strokeRect(f.x + f.width - boxW, f.y + (f.height - boxH) / 2, boxW, boxH);

  // Goals
  const goalTop = (f.y + f.height / 2) - f.goalWidth / 2;
  // Left goal net & mouth
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(f.x - 30, goalTop, 30, f.goalWidth);
  ctx.strokeRect(f.x - 30, goalTop, 30, f.goalWidth);

  // Right goal net & mouth
  ctx.fillRect(f.x + f.width, goalTop, 30, f.goalWidth);
  ctx.strokeRect(f.x + f.width, goalTop, 30, f.goalWidth);
}

function renderCrowd(ctx, world) {
  const f = CONFIG.pitch;
  const bouncing = world.state === 'goal' ? Math.sin(Date.now() * 0.02) * 6 : 0;
  ctx.fillStyle = '#f1c40f';
  for (let x = 20; x < CONFIG.width - 20; x += 30) {
    ctx.fillRect(x, 15 - bouncing, 14, 25);
    ctx.fillRect(x, CONFIG.height - 35 + bouncing, 14, 25);
  }
}

function renderBall(ctx, ball) {
  // Trail
  for (let i = 0; i < ball.trail.length; i++) {
    const t = ball.trail[i];
    ctx.fillStyle = `rgba(255, 255, 255, ${i * 0.08})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, ball.radius * (i / 10), 0, Math.PI * 2);
    ctx.fill();
  }

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.arc(ball.x + 2, ball.y + 4, ball.radius, 0, Math.PI * 2);
  ctx.fill();

  // Ball body
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function renderTeam(ctx, team) {
  for (const p of team.players) {
    ctx.save();
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.arc(p.x + 3, p.y + 6, p.radius, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = team.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Number
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.number, p.x, p.y);

    // Controlled player highlight ring & arrow
    if (p.isControlled) {
      ctx.strokeStyle = '#f1c40f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 6, 0, Math.PI * 2);
      ctx.stroke();

      // Direction indicator
      ctx.fillStyle = '#f1c40f';
      ctx.beginPath();
      ctx.moveTo(p.x + p.direction * (p.radius + 12), p.y);
      ctx.lineTo(p.x + p.direction * (p.radius + 6), p.y - 5);
      ctx.lineTo(p.x + p.direction * (p.radius + 6), p.y + 5);
      ctx.fill();
    }

    ctx.restore();
  }
}

function renderHUD(ctx, world) {
  ctx.save();
  // Top HUD Bar background
  ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.fillRect(0, 0, CONFIG.width, 50);

  // Scoreboard
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const scoreText = `${world.homeTeam.name.toUpperCase()} ${world.scoreHome} - ${world.scoreAway} ${world.awayTeam.name.toUpperCase()}`;
  ctx.fillText(scoreText, CONFIG.width / 2, 25);

  // Match Clock
  const remaining = Math.max(0, Math.ceil(world.matchDuration - world.time));
  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const timeStr = `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  ctx.font = 'bold 20px monospace';
  ctx.fillStyle = '#f1c40f';
  ctx.textAlign = 'right';
  ctx.fillText(timeStr, CONFIG.width - 30, 25);

  // Stamina Bar
  ctx.fillStyle = '#444';
  ctx.fillRect(30, 15, 120, 12);
  ctx.fillStyle = world.stamina > 30 ? '#2ecc71' : '#e74c3c';
  ctx.fillRect(30, 15, (world.stamina / 100) * 120, 12);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1;
  ctx.strokeRect(30, 15, 120, 12);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STAMINA', 30, 38);

  // Shot Power Bar (if charging)
  if (world.isChargingShot) {
    ctx.fillStyle = '#444';
    ctx.fillRect(CONFIG.width / 2 - 60, 55, 120, 10);
    ctx.fillStyle = '#e67e22';
    ctx.fillRect(CONFIG.width / 2 - 60, 55, (world.shotPower / 100) * 120, 10);
    ctx.strokeStyle = '#fff';
    ctx.strokeRect(CONFIG.width / 2 - 60, 55, 120, 10);
    ctx.fillStyle = '#f1c40f';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SHOOT POWER', CONFIG.width / 2, 75);
  }

  ctx.restore();
}

function renderTitleScreen(ctx) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

  ctx.fillStyle = '#f1c40f';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GOLDEN BOOT DERBY', CONFIG.width / 2, 220);

  ctx.fillStyle = '#ffffff';
  ctx.font = '24px sans-serif';
  ctx.fillText('Ember Foxes vs Cobalt Herons', CONFIG.width / 2, 280);

  ctx.fillStyle = '#bdc3c7';
  ctx.font = '18px sans-serif';
  ctx.fillText('MOVE: WASD / Arrows  |  SPRINT: Shift', CONFIG.width / 2, 380);
  ctx.fillText('SHOOT: Hold SPACE & release  |  PASS: X', CONFIG.width / 2, 420);
  ctx.fillText('PAUSE: P', CONFIG.width / 2, 460);

  ctx.fillStyle = '#2ecc71';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('PRESS ENTER TO KICK OFF', CONFIG.width / 2, 560);
}

function renderPausedOverlay(ctx) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MATCH PAUSED', CONFIG.width / 2, CONFIG.height / 2 - 20);

  ctx.font = '20px sans-serif';
  ctx.fillText('Press P to Resume', CONFIG.width / 2, CONFIG.height / 2 + 30);
}

function renderGoalBanner(ctx, world) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

  ctx.fillStyle = '#f1c40f';
  ctx.font = 'bold 72px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GOAL!', CONFIG.width / 2, CONFIG.height / 2 - 20);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(world.lastEvent || '', CONFIG.width / 2, CONFIG.height / 2 + 40);
}

function renderFullTimeScreen(ctx, world) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

  ctx.fillStyle = '#e74c3c';
  ctx.font = 'bold 60px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FULL TIME', CONFIG.width / 2, 220);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText(`${world.homeTeam.name} ${world.scoreHome} - ${world.scoreAway} ${world.awayTeam.name}`, CONFIG.width / 2, 310);

  const winner = world.scoreHome > world.scoreAway ? 'EMBER FOXES WIN THE DERBY!' : world.scoreHome < world.scoreAway ? 'COBALT HERONS WIN!' : 'IT IS A DRAW!';
  ctx.fillStyle = '#f1c40f';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(winner, CONFIG.width / 2, 380);

  ctx.fillStyle = '#2ecc71';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('PRESS R TO PLAY AGAIN', CONFIG.width / 2, 500);
}
