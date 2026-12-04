import { PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_EXPEDITION = 'expedition';
export const SCREEN_WIN = 'win';
export const SCREEN_CRASH = 'crash';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = 1280;
  const H = 720;

  function draw(state, screen, best) {
    ctx.save();
    ctx.clearRect(0, 0, W, H);

    // Screen shake
    let sx = 0;
    let sy = 0;
    if (state.shake > 0) {
      sx = (Math.sin(state.time * 43) * state.shake * 4);
      sy = (Math.cos(state.time * 37) * state.shake * 4);
      ctx.translate(sx, sy);
    }

    // Background space gradient
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, PALETTE.spaceTop);
    grad.addColorStop(0.5, PALETTE.spaceMid);
    grad.addColorStop(1, PALETTE.spaceLow);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Camera tracking state
    const camX = Math.max(0, Math.min(4000 - W, state.x - W / 2));
    const camY = Math.max(0, Math.min(2800 - H, state.y - H / 2));

    drawStarfield(ctx, camX, camY, state.time);
    drawNebulae(ctx, camX, camY, state.expeditionIndex);

    ctx.save();
    ctx.translate(-camX, -camY);

    drawSun(ctx);
    drawOrbits(ctx, state.planets);
    drawAsteroids(ctx, state.asteroids);
    drawDerelicts(ctx, state.derelicts, state.time);
    drawAnomalies(ctx, state.anomalies, state.time);
    drawPlanets(ctx, state.planets, state.time);
    drawParticles(ctx, state.particles);
    drawShip(ctx, state);
    drawFloats(ctx, state.floats);

    ctx.restore();

    // Veil storm effects for expedition 3
    if (state.expeditionIndex === 2) {
      if (state.flash > 0) {
        ctx.fillStyle = `rgba(180, 74, 122, ${state.flash * 0.4})`;
        ctx.fillRect(0, 0, W, H);
      }
    }

    // HUD or Screens
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawHUD(ctx, state, best);
    }

    if (screen === SCREEN_TITLE) {
      drawTitleScreen(ctx, state, best);
    } else if (screen === SCREEN_PAUSED) {
      drawPausedScreen(ctx);
    } else if (screen === SCREEN_EXPEDITION) {
      drawExpeditionScreen(ctx, state);
    } else if (screen === SCREEN_WIN) {
      drawWinScreen(ctx, state, best);
    } else if (screen === SCREEN_CRASH) {
      drawCrashScreen(ctx, state);
    }

    ctx.restore();
  }

  return { draw };
}

function drawStarfield(ctx, camX, camY, time) {
  // 3-layer parallax starfield
  const layers = [
    { speed: 0.1, size: 1, count: 120, alpha: 0.5 },
    { speed: 0.3, size: 1.5, count: 80, alpha: 0.8 },
    { speed: 0.6, size: 2, count: 40, alpha: 1.0 }
  ];

  layers.forEach((l, idx) => {
    ctx.fillStyle = idx === 2 ? PALETTE.starWhite : PALETTE.starDim;
    for (let i = 0; i < l.count; i++) {
      // Pseudo-random deterministic star coords based on index
      const px = (i * 377 + idx * 913) % 4000;
      const py = (i * 587 + idx * 311) % 2800;
      const sx = (px - camX * l.speed + 4000) % 1280;
      const sy = (py - camY * l.speed + 2800) % 720;

      const twinkle = Math.sin(time * 3 + i) * 0.3 + 0.7;
      ctx.globalAlpha = l.alpha * twinkle;
      ctx.fillRect(sx, sy, l.size, l.size);
    }
  });
  ctx.globalAlpha = 1.0;
}

function drawNebulae(ctx, camX, camY, expeditionIndex) {
  const colors = [PALETTE.nebulaTeal, PALETTE.nebulaAmber, PALETTE.nebulaPink];
  const col = colors[expeditionIndex % colors.length];

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 5; i++) {
    const nx = ((i * 850 + 200) - camX * 0.2 + 4000) % 2500 - 300;
    const ny = ((i * 620 + 150) - camY * 0.2 + 2800) % 2000 - 300;
    const r = 400 + (i * 70) % 200;

    const grad = ctx.createRadialGradient(nx, ny, 20, nx, ny, r);
    grad.addColorStop(0, col);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.globalAlpha = 0.15;
    ctx.beginPath();
    ctx.arc(nx, ny, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSun(ctx) {
  const sx = -400;
  const sy = 1400;
  const r = 300;

  const grad = ctx.createRadialGradient(sx, sy, 50, sx, sy, r);
  grad.addColorStop(0, PALETTE.sunCore);
  grad.addColorStop(0.4, PALETTE.sunGlow);
  grad.addColorStop(1, 'transparent');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawOrbits(ctx, planets) {
  ctx.strokeStyle = '#ffffff11';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 8]);
  planets.forEach(p => {
    const dist = Math.hypot(p.x - 2000, p.y - 1400);
    ctx.beginPath();
    ctx.arc(2000, 1400, dist, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.setLineDash([]);
}

function drawAsteroids(ctx, asteroids) {
  asteroids.forEach(a => {
    if (a.mined) return;
    ctx.fillStyle = PALETTE.asteroid;
    ctx.strokeStyle = PALETTE.asteroidHi;
    ctx.lineWidth = 2;
    ctx.beginPath();
    const pts = 7;
    for (let i = 0; i < pts; i++) {
      const ang = (i / pts) * Math.PI * 2;
      const rad = a.r * (0.8 + Math.sin(i * 13 + a.x) * 0.2);
      const ax = a.x + Math.cos(ang) * rad;
      const ay = a.y + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(ax, ay);
      else ctx.lineTo(ax, ay);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });
}

function drawDerelicts(ctx, derelicts, time) {
  derelicts.forEach(d => {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.fillStyle = PALETTE.muted;
    ctx.fillRect(-12, -8, 24, 16);
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-16, -10, 32, 20);

    // Blinking wreck light
    if (Math.floor(time * 3) % 2 === 0) {
      ctx.fillStyle = PALETTE.red;
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

function drawAnomalies(ctx, anomalies, time) {
  anomalies.forEach(a => {
    if (a.taken) return;
    ctx.save();
    ctx.translate(a.x, a.y);
    const pulse = (Math.sin(time * 6) + 1) * 10;
    ctx.strokeStyle = PALETTE.shipGlow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 15 + pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = PALETTE.siteGold // unsurveyed sites glow gold, surveyed ones turn green;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawPlanets(ctx, planets, time) {
  planets.forEach(p => {
    ctx.save();
    ctx.translate(p.x, p.y);

    // Base sphere
    let baseCol = PALETTE.planetRock;
    if (p.kind === 'ice') baseCol = PALETTE.planetIce;
    if (p.kind === 'gas') baseCol = PALETTE.planetGas;
    if (p.kind === 'lava') baseCol = PALETTE.planetLava;
    if (p.kind === 'ringed') baseCol = PALETTE.planetGas;

    ctx.fillStyle = baseCol;
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, Math.PI * 2);
    ctx.fill();

    // Features
    if (p.kind === 'gas' || p.kind === 'ringed') {
      ctx.fillStyle = PALETTE.planetGasBand;
      ctx.beginPath();
      ctx.ellipse(0, -p.r * 0.3, p.r * 0.95, p.r * 0.3, 0, 0, Math.PI * 2);
      ctx.ellipse(0, p.r * 0.4, p.r * 0.8, p.r * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'ice') {
      ctx.fillStyle = '#ffffff44';
      ctx.beginPath();
      ctx.arc(-p.r * 0.3, -p.r * 0.3, p.r * 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'lava') {
      ctx.fillStyle = PALETTE.red;
      ctx.beginPath();
      ctx.arc(p.r * 0.2, p.r * 0.2, p.r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // craters
      ctx.fillStyle = '#00000033';
      ctx.beginPath();
      ctx.arc(-p.r * 0.4, 0, p.r * 0.2, 0, Math.PI * 2);
      ctx.arc(p.r * 0.3, -p.r * 0.3, p.r * 0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rings for ringed
    if (p.kind === 'ringed') {
      ctx.strokeStyle = PALETTE.ringIce;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r * 1.8, p.r * 0.6, 0.3, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Survey indicator ring
    ctx.strokeStyle = p.surveyed ? PALETTE.green : PALETTE.siteGold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, p.r + 20, 0, Math.PI * 2);
    ctx.stroke();

    // Label
    ctx.fillStyle = PALETTE.text;
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.name, 0, p.r + 38);

    ctx.restore();
  });
}

function drawParticles(ctx, particles) {
  particles.forEach(pt => {
    ctx.fillStyle = pt.color || PALETTE.thrust;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  });
}

function drawShip(ctx, state) {
  ctx.save();
  ctx.translate(state.x, state.y);
  ctx.rotate(state.angle);

  // Engine flame when thrusting
  if (state.thrust > 0.05 && state.fuel > 0) {
    ctx.fillStyle = PALETTE.thrust;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - state.thrust * 18 + Math.random() * 4, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }

  // Hull
  ctx.fillStyle = PALETTE.shipHull;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-12, -10);
  ctx.lineTo(-8, 0);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fill();

  // Accent stripe
  ctx.fillStyle = PALETTE.shipAccent;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.lineTo(-8, -4);
  ctx.lineTo(-8, 4);
  ctx.closePath();
  ctx.fill();

  // Cockpit
  ctx.fillStyle = PALETTE.shipGlow;
  ctx.beginPath();
  ctx.ellipse(4, 0, 5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Nav lights
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(-6, -11, 2, 2);
  ctx.fillStyle = PALETTE.green;
  ctx.fillRect(-6, 9, 2, 2);

  ctx.restore();

  // Survey progress arc if surveying
  if (state.surveyProgress > 0) {
    ctx.save();
    ctx.translate(state.x, state.y);
    ctx.strokeStyle = PALETTE.siteGold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * state.surveyProgress);
    ctx.stroke();
    ctx.restore();
  }
}

function drawFloats(ctx, floats) {
  floats.forEach(f => {
    ctx.fillStyle = PALETTE.siteGold;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(f.text, f.x, f.y);
  });
}

function drawHUD(ctx, state, best) {
  // Top-left: Fuel, Hull, Velocity
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(16, 16, 260, 90);
  ctx.strokeStyle = PALETTE.muted;
  ctx.strokeRect(16, 16, 260, 90);

  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '12px sans-serif';
  ctx.fillText('FUEL', 26, 36);
  ctx.fillStyle = state.fuel < 25 ? PALETTE.red : PALETTE.green;
  ctx.fillRect(70, 26, 180 * (state.fuel / 100), 12);
  ctx.strokeStyle = PALETTE.hudDim;
  ctx.strokeRect(70, 26, 180, 12);

  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText('HULL', 26, 60);
  ctx.fillStyle = state.hull < 35 ? PALETTE.red : PALETTE.green;
  ctx.fillRect(70, 50, 180 * (state.hull / 100), 12);
  ctx.strokeRect(70, 50, 180, 12);

  const vel = Math.hypot(state.vx, state.vy).toFixed(0);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText(`VEL: ${vel} px/s`, 26, 88);

  // Top-centre: Compass strip
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(440, 16, 400, 36);
  ctx.strokeRect(440, 16, 400, 36);
  ctx.save();
  ctx.beginPath();
  ctx.rect(440, 16, 400, 36);
  ctx.clip();

  state.planets.forEach(p => {
    if (p.surveyed) return;
    const ang = Math.atan2(p.y - state.y, p.x - state.x);
    const diff = Math.atan2(Math.sin(ang - state.angle), Math.cos(ang - state.angle));
    const cx = 640 + diff * 150;
    ctx.fillStyle = PALETTE.siteGold;
    ctx.beginPath();
    ctx.arc(cx, 34, 4, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  // Top-right: Score, Best, Surveyed x/y
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(1004, 16, 260, 60);
  ctx.strokeRect(1004, 16, 260, 60);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '14px sans-serif';
  ctx.fillText(`SCORE: ${state.score}`, 1016, 38);
  ctx.fillText(`BEST: ${best}`, 1150, 38);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '12px sans-serif';
  ctx.fillText(`SURVEYED: ${state.surveyed} / ${state.sitesTotal}`, 1016, 60);

  // Expedition objective & timer under top
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(440, 60, 400, 46);
  ctx.strokeRect(440, 60, 400, 46);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText(getExpeditionTitle(state.expeditionIndex), 452, 78);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '11px sans-serif';
  ctx.fillText(getExpeditionObjective(state.expeditionIndex), 452, 94);

  // Timer bar
  const timeRatio = Math.max(0, state.timeLeft / getExpeditionTimeLimit(state.expeditionIndex));
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillRect(720, 70, 100, 8);
  ctx.fillStyle = PALETTE.amber;
  ctx.fillRect(720, 70, 100 * timeRatio, 8);

  // Bottom-left: Resources
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(16, 620, 220, 84);
  ctx.strokeRect(16, 620, 220, 84);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '12px sans-serif';
  ctx.fillText(`Helium-3: ${state.he3.toFixed(0)}`, 28, 644);
  ctx.fillText(`Xenocrystals: ${state.xeno}`, 28, 668);
  ctx.fillText(`Data Archives: ${state.data}`, 28, 692);

  // Bottom-right: Minimap
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(1044, 520, 220, 184);
  ctx.strokeRect(1044, 520, 220, 184);
  ctx.save();
  ctx.translate(1044, 520);
  ctx.scale(220 / 4000, 184 / 2800);
  ctx.strokeStyle = PALETTE.muted;
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, 4000, 2800);

  state.planets.forEach(p => {
    ctx.fillStyle = p.surveyed ? PALETTE.green : PALETTE.siteGold;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 40, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = PALETTE.shipAccent;
  ctx.beginPath();
  ctx.arc(state.x, state.y, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Bottom-centre: Context prompt
  if (state.message) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(490, 640, 300, 40);
    ctx.strokeRect(490, 640, 300, 40);
    ctx.fillStyle = PALETTE.amber;
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, 640, 665);
    ctx.textAlign = 'left';
  }

  // Right-side log panel (last 5 entries)
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(1004, 100, 260, 200);
  ctx.strokeRect(1004, 100, 260, 200);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('MISSION LOG', 1016, 122);

  const recentLogs = state.log.slice(-5).reverse();
  recentLogs.forEach((l, idx) => {
    ctx.fillStyle = l.kind === 'good' ? PALETTE.green : PALETTE.hudDim;
    ctx.font = '10px sans-serif';
    ctx.fillText(l.text.substring(0, 38), 1016, 142 + idx * 26);
  });
}

function getExpeditionTitle(idx) {
  return ['EXPEDITION 1: INNER SURVEY', 'EXPEDITION 2: BELT RUN', 'EXPEDITION 3: VEIL STORM'][idx] || '';
}

function getExpeditionObjective(idx) {
  return [
    'Survey all 5 worlds',
    'Mine 30 Helium-3 and survey belt',
    'Chart the Veil before storm peaks'
  ][idx] || '';
}

function getExpeditionTimeLimit(idx) {
  return [300, 300, 360][idx] || 300;
}

function drawTitleScreen(ctx, state, best) {
  ctx.fillStyle = 'rgba(5, 6, 15, 0.85)';
  ctx.fillRect(0, 0, 1280, 720);

  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('STARFALL: EMBER SURVEY', 640, 220);

  ctx.fillStyle = PALETTE.amber;
  ctx.font = '20px sans-serif';
  ctx.fillText('Original Space Exploration & Survey Simulation', 640, 270);

  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '16px sans-serif';
  ctx.fillText(`BEST SCORE: ${best}`, 640, 340);

  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(440, 420, 400, 120);
  ctx.strokeStyle = PALETTE.muted;
  ctx.strokeRect(440, 420, 400, 120);

  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '14px sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO START', 640, 470);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '12px sans-serif';
  ctx.fillText('WASD / Arrows to Pilot | E to Survey/Mine | Space to Brake', 640, 510);
  ctx.textAlign = 'left';
}

function drawPausedScreen(ctx) {
  ctx.fillStyle = 'rgba(5, 6, 15, 0.75)';
  ctx.fillRect(0, 0, 1280, 720);

  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 36px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GAME PAUSED', 640, 340);

  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '16px sans-serif';
  ctx.fillText('Press P or ESC to Resume', 640, 390);
  ctx.textAlign = 'left';
}

function drawExpeditionScreen(ctx, state) {
  ctx.fillStyle = 'rgba(5, 6, 15, 0.9)';
  ctx.fillRect(0, 0, 1280, 720);

  ctx.fillStyle = PALETTE.green;
  ctx.font = 'bold 36px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EXPEDITION COMPLETE', 640, 220);

  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '18px sans-serif';
  ctx.fillText(getExpeditionTitle(state.expeditionIndex), 640, 270);

  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(440, 320, 400, 160);
  ctx.strokeStyle = PALETTE.muted;
  ctx.strokeRect(440, 320, 400, 160);

  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '14px sans-serif';
  ctx.fillText(`Score Gained: ${state.score}`, 470, 370);
  ctx.fillText(`Helium-3 Collected: ${state.he3.toFixed(0)}`, 470, 405);
  ctx.fillText(`Worlds Surveyed: ${state.surveyed}`, 470, 440);

  ctx.fillStyle = PALETTE.amber;
  ctx.font = '14px sans-serif';
  ctx.fillText('PRESS ENTER TO PROCEED TO NEXT SECTOR', 640, 530);
  ctx.textAlign = 'left';
}

function drawWinScreen(ctx, state, best) {
  ctx.fillStyle = 'rgba(5, 6, 15, 0.95)';
  ctx.fillRect(0, 0, 1280, 720);

  ctx.fillStyle = PALETTE.siteGold;
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VICTORY: SECTOR CHARTED', 640, 180);

  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(390, 240, 500, 280);
  ctx.strokeStyle = PALETTE.muted;
  ctx.strokeRect(390, 240, 500, 280);

  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '16px sans-serif';
  ctx.fillText(`Final Total Score: ${state.score}`, 640, 290);
  ctx.fillText(`Personal Best: ${best}`, 640, 330);
  ctx.fillText(`Total Worlds Surveyed: ${state.surveyed}`, 640, 370);
  ctx.fillText(`Helium-3: ${state.he3.toFixed(0)} | Xenocrystals: ${state.xeno}`, 640, 410);
  ctx.fillText(`Data Archives: ${state.data}`, 640, 450);

  ctx.fillStyle = PALETTE.amber;
  ctx.font = '16px sans-serif';
  ctx.fillText('PRESS ENTER TO RESTART MISSION', 640, 570);
  ctx.textAlign = 'left';
}

function drawCrashScreen(ctx, state) {
  ctx.fillStyle = 'rgba(15, 5, 5, 0.9)';
  ctx.fillRect(0, 0, 1280, 720);

  ctx.fillStyle = PALETTE.red;
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MISSION FAILED', 640, 240);

  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '18px sans-serif';
  ctx.fillText(state.message || 'Hull integrity compromised or fuel exhausted.', 640, 300);

  ctx.fillStyle = PALETTE.amber;
  ctx.font = '16px sans-serif';
  ctx.fillText('PRESS R TO RETRY EXPEDITION', 640, 400);
  ctx.textAlign = 'left';
}
