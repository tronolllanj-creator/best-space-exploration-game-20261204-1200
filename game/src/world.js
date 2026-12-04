import { CONFIG, MISSIONS } from './config.js';

export const EVENT_SURVEY = 'survey';
export const EVENT_MINE = 'mine';
export const EVENT_HIT = 'hit';
export const EVENT_CRASH = 'crash';
export const EVENT_EXPEDITION = 'expedition';
export const EVENT_WIN = 'win';
export const EVENT_TIMEOUT = 'timeout';
export const EVENT_DERELICT = 'derelict';
export const EVENT_ANOMALY = 'anomaly';

export function createWorld(rng, expeditionIndex) {
  const mission = MISSIONS[expeditionIndex] || MISSIONS[0];
  const state = {
    expeditionIndex,
    x: 2000,
    y: 1400,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    thrust: 0,
    fuel: 100,
    hull: 100,
    he3: 0,
    xeno: 0,
    data: 0,
    score: 0,
    surveyed: 0,
    sitesTotal: mission.planets + (mission.derelicts || 0),
    timeLeft: mission.timeLimit,
    mined: 0,
    he3Mined: 0,
    docked: false,
    crashed: false,
    won: false,
    surveyTarget: null,
    surveyProgress: 0,
    planets: [],
    asteroids: [],
    derelicts: [],
    anomalies: [],
    particles: [],
    floats: [],
    events: [],
    log: [],
    shake: 0,
    time: 0,
    gust: 0,
    flash: 0,
    message: '',
    messageTime: 0
  };

  // Generate planets
  const pKinds = ['rock', 'ice', 'gas', 'lava', 'ringed'];
  const pNames = ['Aria', 'Vara', 'Thalos', 'Caelum', 'Nova Prime', 'Zeta', 'Oasis', 'Pyre'];
  for (let i = 0; i < mission.planets; i++) {
    let px, py, ok = false, attempts = 0;
    while (!ok && attempts < 50) {
      attempts++;
      px = rng.range(400, CONFIG.mapWidth - 400);
      py = rng.range(400, CONFIG.mapHeight - 400);
      ok = true;
      for (const p of state.planets) {
        const dist = Math.hypot(p.x - px, p.y - py);
        if (dist < 600) { ok = false; break; }
      }
    }
    const kind = pKinds[i % pKinds.length];
    const name = pNames[(expeditionIndex * 5 + i) % pNames.length] + ' ' + (i + 1);
    state.planets.push({
      x: px,
      y: py,
      r: rng.range(65, 110),
      kind,
      name,
      surveyed: false,
      resource: kind === 'ice' ? 'Water' : kind === 'gas' ? 'Hydrogen' : 'Minerals',
      amount: rng.int(10, 30)
    });
  }

  // Generate derelicts
  const dNames = ['Wreck 77', 'Derelict Nautilus', 'HSC Odyssey', 'Ghost Beacon'];
  for (let i = 0; i < (mission.derelicts || 0); i++) {
    let dx, dy, ok = false;
    while (!ok) {
      dx = rng.range(500, CONFIG.mapWidth - 500);
      dy = rng.range(500, CONFIG.mapHeight - 500);
      ok = true;
      for (const p of state.planets) {
        if (Math.hypot(p.x - dx, p.y - dy) < 400) ok = false;
      }
    }
    state.derelicts.push({
      x: dx,
      y: dy,
      name: dNames[(expeditionIndex * 2 + i) % dNames.length],
      surveyed: false
    });
  }

  // Generate asteroids
  const astCount = mission.asteroids || 20;
  for (let i = 0; i < astCount; i++) {
    let ax, ay, ok = false;
    while (!ok) {
      ax = rng.range(200, CONFIG.mapWidth - 200);
      ay = rng.range(200, CONFIG.mapHeight - 200);
      ok = true;
      for (const p of state.planets) {
        if (Math.hypot(p.x - ax, p.y - ay) < p.r + 80) ok = false;
      }
    }
    state.asteroids.push({
      x: ax,
      y: ay,
      r: rng.range(18, 45),
      vx: rng.range(-15, 15),
      vy: rng.range(-15, 15),
      mined: false
    });
  }

  // Generate anomalies
  for (let i = 0; i < 3; i++) {
    state.anomalies.push({
      x: rng.range(300, CONFIG.mapWidth - 300),
      y: rng.range(300, CONFIG.mapHeight - 300),
      taken: false
    });
  }

  pushLog(state, 'Entered ' + mission.name, 'info');
  return state;
}

export function planetGravity(x, y, planets) {
  let ax = 0, ay = 0;
  for (const p of planets) {
    const dx = p.x - x;
    const dy = p.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist < 400 && dist > 1) {
      const force = Math.min(30, 9000 / (dist * dist));
      ax += (dx / dist) * force;
      ay += (dy / dist) * force;
    }
  }
  return { ax, ay };
}

function pushLog(state, text, kind = 'info') {
  state.log.unshift({ text, kind, time: state.time });
  if (state.log.length > 25) state.log.pop();
}

function addFloat(state, text, x, y, color = '#ffd94d') {
  state.floats.push({ text, x, y, vy: -20, life: 1.0, color });
}

function addParticle(state, x, y, vx, vy, color, life = 0.5) {
  if (state.particles.length > 150) state.particles.shift();
  state.particles.push({ x, y, vx, vy, color, life, maxLife: life });
}

export function step(state, input, dt) {
  if (state.crashed || state.won) return;

  state.time += dt;
  state.timeLeft = Math.max(0, state.timeLeft - dt);
  if (state.timeLeft <= 0 && !state.won && !state.crashed) {
    state.crashed = true;
    state.events.push(EVENT_TIMEOUT);
    pushLog(state, 'Mission time expired.', 'danger');
    return;
  }

  // Storm expedition effects
  const mission = MISSIONS[state.expeditionIndex] || MISSIONS[0];
  if (mission.storm) {
    state.flash -= dt;
    if (state.flash <= 0) {
      state.flash = 6 + Math.random() * 5;
      state.shake = Math.max(state.shake, 0.3);
    }
    const gustAngle = state.time * 0.5;
    state.gust = Math.sin(gustAngle) * 45 + Math.cos(state.time * 0.3) * 25;
  } else {
    state.gust = 0;
  }

  // Rotation
  const rotSpeed = 3.2;
  if (input.left) state.angle -= rotSpeed * dt;
  if (input.right) state.angle += rotSpeed * dt;

  // Thrust & Fuel
  let isThrusting = false;
  state.thrust = 0;
  if (input.thrust && state.fuel > 0) {
    isThrusting = true;
    state.thrust = 1;
    const acc = 140;
    state.vx += Math.cos(state.angle) * acc * dt;
    state.vy += Math.sin(state.angle) * acc * dt;
    state.fuel = Math.max(0, state.fuel - 0.05 * 1.2 * dt);

    // Thrust particles
    if (Math.random() < 0.5) {
      const px = state.x - Math.cos(state.angle) * 16;
      const py = state.y - Math.sin(state.angle) * 16;
      const pvx = state.vx - Math.cos(state.angle) * 80 + (Math.random() - 0.5) * 30;
      const pvy = state.vy - Math.sin(state.angle) * 80 + (Math.random() - 0.5) * 30;
      addParticle(state, px, py, pvx, pvy, '#ffb03a', 0.4);
    }
  }

  // Brake
  if (input.brake) {
    const brakeAcc = 120;
    const speed = Math.hypot(state.vx, state.vy);
    if (speed > 1) {
      state.vx -= (state.vx / speed) * brakeAcc * dt;
      state.vy -= (state.vy / speed) * brakeAcc * dt;
    }
  }

  // Gravity pull from planets
  const grav = planetGravity(state.x, state.y, state.planets);
  state.vx += grav.ax * dt;
  state.vy += grav.ay * dt;

  // Storm gust
  if (state.gust !== 0) {
    state.vx += (state.gust / 45) * 30 * dt;
  }

  // Drag & soft max speed
  state.vx *= Math.pow(0.995, dt * 60);
  state.vy *= Math.pow(0.995, dt * 60);
  const currentSpeed = Math.hypot(state.vx, state.vy);
  const maxSpeed = 260;
  if (currentSpeed > maxSpeed) {
    state.vx = (state.vx / currentSpeed) * maxSpeed;
    state.vy = (state.vy / currentSpeed) * maxSpeed;
  }

  // Move ship
  state.x += state.vx * dt;
  state.y += state.vy * dt;

  // Map boundaries
  if (state.x < 50) { state.x = 50; state.vx *= -0.5; }
  if (state.x > CONFIG.mapWidth - 50) { state.x = CONFIG.mapWidth - 50; state.vx *= -0.5; }
  if (state.y < 50) { state.y = 50; state.vy *= -0.5; }
  if (state.y > CONFIG.mapHeight - 50) { state.y = CONFIG.mapHeight - 50; state.vy *= -0.5; }

  // Asteroids simulation & collision
  for (const ast of state.asteroids) {
    ast.x += ast.vx * dt;
    ast.y += ast.vy * dt;
    if (ast.x < 100 || ast.x > CONFIG.mapWidth - 100) ast.vx *= -1;
    if (ast.y < 100 || ast.y > CONFIG.mapHeight - 100) ast.vy *= -1;

    const dist = Math.hypot(ast.x - state.x, ast.y - state.y);
    if (dist < ast.r + 14) {
      const relSpeed = Math.hypot(state.vx - ast.vx, state.vy - ast.vy);
      if (relSpeed > 120) {
        state.hull -= 18 // a hard asteroid hit, not a crash, when the hull holds;
        state.shake = 0.6;
        state.events.push(EVENT_HIT);
        addFloat(state, '-18 HULL', state.x, state.y, '#e05a4e');
        pushLog(state, 'Collision with asteroid!', 'danger');
        // Bounce
        const nx = (state.x - ast.x) / dist;
        const ny = (state.y - ast.y) / dist;
        state.vx = nx * 150 + ast.vx;
        state.vy = ny * 150 + ast.vy;
        if (state.hull <= 0) {
          state.hull = 0;
          state.crashed = true;
          state.events.push(EVENT_CRASH);
          pushLog(state, 'Ship destroyed in asteroid impact!', 'danger');
          return;
        }
      } else {
        // Gentle push
        const nx = (state.x - ast.x) / dist;
        const ny = (state.y - ast.y) / dist;
        state.x = ast.x + nx * (ast.r + 14);
        state.y = ast.y + ny * (ast.r + 14);
      }
    }
  }

  // Anomalies check
  for (const anom of state.anomalies) {
    if (!anom.taken && Math.hypot(anom.x - state.x, anom.y - state.y) < 30) {
      anom.taken = true;
      state.score += 25;
      state.events.push(EVENT_ANOMALY);
      addFloat(state, '+25 PTS (Anomaly)', anom.x, anom.y, '#59c8e8');
      pushLog(state, 'Discovered spatial anomaly signal.', 'info');
    }
  }

  // Surveying logic (Planets & Derelicts)
  let targetFound = null;
  for (const p of state.planets) {
    if (!p.surveyed && Math.hypot(p.x - state.x, p.y - state.y) < p.r + 90) {
      targetFound = p;
      break;
    }
  }
  if (!targetFound) {
    for (const d of state.derelicts) {
      if (!d.surveyed && Math.hypot(d.x - state.x, d.y - state.y) < 100) {
        targetFound = d;
        break;
      }
    }
  }

  if (targetFound) {
    state.surveyTarget = targetFound;
    if (input.survey) {
      state.surveyProgress += dt / 2.0;
      if (state.surveyProgress >= 1.0) {
        state.surveyProgress = 0;
        targetFound.surveyed = true;
        state.surveyed++;
        if (targetFound.resource) {
          // Planet
          const timeBonus = Math.round(state.timeLeft);
          const earned = 120 + timeBonus;
          state.score += earned;
          if (targetFound.resource === 'Hydrogen') state.he3 += targetFound.amount;
          else if (targetFound.resource === 'Water') state.data += targetFound.amount;
          else state.he3 += targetFound.amount;

          state.events.push(EVENT_SURVEY);
          addFloat(state, `+${earned} PTS`, targetFound.x, targetFound.y);
          pushLog(state, `Surveyed ${targetFound.name}: found ${targetFound.amount} ${targetFound.resource}`, 'success');
        } else {
          // Derelict
          state.score += 150;
          state.xeno += 8;
          state.data += 5;
          state.events.push(EVENT_DERELICT);
          addFloat(state, '+150 PTS (Derelict)', targetFound.x, targetFound.y, '#59d867');
          pushLog(state, `Recovered ${targetFound.name} archive: +8 Xenocrystals`, 'success');
        }

        checkWinCondition(state);
      }
    } else {
      state.surveyProgress = Math.max(0, state.surveyProgress - dt * 1.5);
    }
  } else {
    state.surveyTarget = null;
    state.surveyProgress = 0;
  }

  // Mining logic (Asteroids)
  if (input.survey) {
    for (const ast of state.asteroids) {
      if (!ast.mined && Math.hypot(ast.x - state.x, ast.y - state.y) < ast.r + 55) {
        ast.mined = true;
        state.mined++;
        state.he3 += 6;
        state.he3Mined += 6;
        state.score += 40;
        state.events.push(EVENT_MINE);
        addFloat(state, '+6 He-3', ast.x, ast.y, '#59d867');
        pushLog(state, 'Mined asteroid: +6 Helium-3', 'success');
        for (let k = 0; k < 8; k++) {
          addParticle(state, ast.x, ast.y, (Math.random() - 0.5) * 80, (Math.random() - 0.5) * 80, '#ffd94d', 0.3);
        }
        break;
      }
    }
  }

  // Update particles
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }

  // Update floating text
  for (let i = state.floats.length - 1; i >= 0; i--) {
    const ft = state.floats[i];
    ft.y += ft.vy * dt;
    ft.life -= dt;
    if (ft.life <= 0) state.floats.splice(i, 1);
  }

  // Shake decay
  if (state.shake > 0) {
    state.shake = Math.max(0, state.shake - dt * 2);
  }

  // Message timer
  if (state.messageTime > 0) {
    state.messageTime -= dt;
    if (state.messageTime <= 0) state.message = '';
  }
}

function checkWinCondition(state) {
  const mission = MISSIONS[state.expeditionIndex] || MISSIONS[0];
  let cleared = false;
  if (state.expeditionIndex === 0) {
    cleared = state.surveyed >= mission.planets;
  } else if (state.expeditionIndex === 1) {
    cleared = state.he3Mined >= 30 && state.surveyed >= mission.planets;
  } else {
    cleared = state.surveyed >= mission.planets + (mission.derelicts || 0);
  }

  if (cleared && !state.won) {
    state.won = true;
    if (state.expeditionIndex >= MISSIONS.length - 1) {
      state.events.push(EVENT_WIN);
      pushLog(state, 'All expeditions successfully completed!', 'success');
    } else {
      state.events.push(EVENT_EXPEDITION);
      pushLog(state, 'Expedition objectives achieved!', 'success');
    }
  }
}
