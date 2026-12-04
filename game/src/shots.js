import { createWorld, EVENT_SURVEY, EVENT_MINE, EVENT_HIT } from './world.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_WIN } from './render.js';

export function stageShot(state, shot, rng) {
  let screen = SCREEN_TITLE;
  let best = 1450;

  // Reset state to clean baseline
  const fresh = createWorld(rng, 0);
  Object.assign(state, fresh);

  if (shot === 'start') {
    screen = SCREEN_TITLE;
    best = 1420;
    state.x = 2000;
    state.y = 1400;
    state.angle = -0.5;
    state.fuel = 95;
    state.hull = 100;
    // Place a ringed gas giant nearby for the shot
    state.planets = [
      { x: 2300, y: 1200, r: 120, kind: 'ringed', name: 'Chronos Prime', surveyed: false, resource: 'Helium-3', amount: 20 },
      { x: 1500, y: 1700, r: 70, kind: 'rock', name: 'Ares IV', surveyed: false, resource: 'Iron', amount: 10 },
      { x: 2800, y: 1800, r: 90, kind: 'ice', name: 'Borealis', surveyed: false, resource: 'Water', amount: 15 }
    ];
    state.log = [
      { text: 'System initialized. Star map online.', kind: 'info' },
      { text: 'Awaiting expedition launch command.', kind: 'info' }
    ];
  } else if (shot === 'play') {
    screen = SCREEN_PLAY;
    best = 2100;
    state.expeditionIndex = 0;
    state.x = 1800;
    state.y = 1400;
    state.vx = 45;
    state.vy = -25;
    state.angle = 0.3;
    state.fuel = 78;
    state.hull = 100;
    state.he3 = 12;
    state.xeno = 4;
    state.data = 2;
    state.surveyed = 2;
    state.sitesTotal = 5;
    state.planets = [
      { x: 2200, y: 1100, r: 85, kind: 'ringed', name: 'Calypso', surveyed: true, resource: 'Helium-3', amount: 15 },
      { x: 1400, y: 1300, r: 60, kind: 'ice', name: 'Thalia', surveyed: true, resource: 'Heavy Water', amount: 10 },
      { x: 2600, y: 1600, r: 75, kind: 'rock', name: 'Erato', surveyed: false, resource: 'Silicates', amount: 12 },
      { x: 1900, y: 2100, r: 90, kind: 'gas', name: 'Zephyr', surveyed: false, resource: 'Gas', amount: 18 },
      { x: 1100, y: 1900, r: 65, kind: 'rock', name: 'Melpomene', surveyed: false, resource: 'Ore', amount: 8 }
    ];
    state.log = [
      { text: 'Surveyed Thalia: found 10 Heavy Water', kind: 'survey' },
      { text: 'Surveyed Calypso: found 15 Helium-3', kind: 'survey' }
    ];
  } else if (shot === 'rush') {
    screen = SCREEN_PLAY;
    best = 3400;
    state.expeditionIndex = 2;
    state.x = 2100;
    state.y = 1500;
    state.vx = 80;
    state.vy = 40;
    state.angle = -1.2;
    state.fuel = 18;
    state.hull = 74;
    state.he3 = 34;
    state.xeno = 12;
    state.data = 6;
    state.surveyed = 4;
    state.sitesTotal = 6;
    state.flash = 0.8;
    state.gust = 45;
    state.planets = [
      { x: 2000, y: 1400, r: 95, kind: 'lava', name: 'Ignis Prime', surveyed: false, resource: 'Magma', amount: 25 },
      { x: 2500, y: 1900, r: 80, kind: 'lava', name: 'Pyre', surveyed: false, resource: 'Plasma', amount: 20 },
      { x: 1500, y: 1200, r: 70, kind: 'rock', name: 'Cinder', surveyed: true, resource: 'Ore', amount: 10 },
      { x: 2800, y: 1200, r: 60, kind: 'ice', name: 'Frost', surveyed: true, resource: 'Ice', amount: 12 }
    ];
    state.derelicts = [
      { x: 1700, y: 1800, name: 'Wreck-7', surveyed: true },
      { x: 2300, y: 2200, name: 'Vanguard', surveyed: true }
    ];
    state.log = [
      { text: 'Recovered Vanguard archive: +8 Xenocrystals', kind: 'derelict' },
      { text: 'Surveyed Cinder: found 10 Ore', kind: 'survey' }
    ];
  } else if (shot === 'end') {
    screen = SCREEN_WIN;
    best = 4820;
    state.won = true;
    state.score = 4820;
    state.surveyed = 15;
    state.sitesTotal = 15;
    state.he3 = 48;
    state.xeno = 22;
    state.data = 9;
    state.hull = 62;
    state.fuel = 5;
    state.log = [
      { text: 'Expedition 3 cleared: Veil charted successfully!', kind: 'win' },
      { text: 'Final mission objective achieved.', kind: 'info' }
    ];
  }

  // Simple autopilot setup for play/rush shots: orient ship toward nearest unsurveyed site
  if (screen === SCREEN_PLAY) {
    let target = state.planets.find(p => !p.surveyed) || state.derelicts?.find(d => !d.surveyed);
    if (target) {
      const dx = target.x - state.x;
      const dy = target.y - state.y;
      const targetAngle = Math.atan2(dy, dx);
      state.angle = targetAngle;
      state.thrust = 0.75;
    }
  }

  return { screen, best };
}
