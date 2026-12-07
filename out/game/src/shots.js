export function stageShot(name, world) {
  if (name === 'start') {
    world.state = 'title';
    return { screen: 'title', best: 0 };
  }

  if (name === 'play') {
    world.state = 'play';
    // Advance open play until match clock reaches ~40s, stepping through any goals correctly
    while (world.time < 40) {
      simulateAutopilotStep(world);
    }
    // Ensure clean open-play scene: score 0-0, state 'play', no goal banner
    world.scoreHome = 0;
    world.scoreAway = 0;
    world.lastEvent = null;
    if (world.state === 'goal' || world.state === 'fulltime') {
      world.state = 'play';
      world.initFormations();
    }
    return { screen: 'play', best: world.scoreHome };
  }

  if (name === 'goal') {
    world.state = 'play';
    let steps = 0;
    while (world.state !== 'goal' && steps < 150 * 60) {
      simulateAutopilotStep(world);
      steps++;
    }
    if (world.state === 'goal') {
      world.celebrationTimer = 1.0;
    } else {
      world.scoreHome = 1;
      world.state = 'goal';
      world.lastEvent = 'GOAL HOME';
      world.celebrationTimer = 1.0;
    }
    return { screen: 'goal', best: world.scoreHome };
  }

  if (name === 'end') {
    world.state = 'play';
    let steps = 0;
    const maxSteps = 200 * 60;
    while (world.state !== 'fulltime' && steps < maxSteps) {
      simulateAutopilotStep(world);
      steps++;
    }
    if (world.state !== 'fulltime') {
      world.state = 'fulltime';
    }
    return { screen: 'fulltime', best: world.scoreHome };
  }

  world.state = 'title';
  return { screen: 'title', best: 0 };
}

function simulateAutopilotStep(world) {
  const mockInput = { isDown: () => false, isPressed: () => false };

  // Always step the world so celebrations and timers count down regardless of state
  world.step(mockInput);

  if (world.state === 'title' || world.state === 'paused' || world.state === 'fulltime' || world.state === 'goal') {
    return;
  }

  // Simple autopilot for player striker: chase ball, move toward goal, shoot in range
  const striker = world.homeTeam.players[4];
  const ball = world.ball;

  const dx = ball.x - striker.x;
  const dy = ball.y - striker.y;
  const dist = Math.hypot(dx, dy);

  if (dist > 5) {
    striker.vx = (dx / dist) * 5;
    striker.vy = (dy / dist) * 5;
  } else {
    striker.vx = 0;
    striker.vy = 0;
  }

  striker.x += striker.vx;
  striker.y += striker.vy;

  // Dribble / kick towards right goal when close, using world.rng (no Math.random)
  if (dist < 25 && ball.x < 1100) {
    ball.vx = 8;
    ball.vy = (world.rng.next() - 0.5) * 2;
  }
}
