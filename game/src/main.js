import { CONFIG, MISSIONS } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_EXPEDITION, SCREEN_WIN, SCREEN_CRASH } from './render.js';
import { createRng } from './random.js';
import { createWorld, step } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

window.__shotError = null;
window.addEventListener('error', (e) => {
  window.__shotError = e.message;
});

const urlParams = new URLSearchParams(window.location.search);
const seedParam = urlParams.get('seed');
const shotParam = urlParams.get('shot');
const seed = seedParam ? parseInt(seedParam, 10) : 1337;

const canvas = document.getElementById('game');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';
document.body.style.background = '#05060f';

const statusDiv = document.getElementById('status');

const rng = createRng(seed);
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();

let bestScore = 0;
try {
  const saved = localStorage.getItem('starfall_best');
  if (saved) bestScore = parseInt(saved, 10) || 0;
} catch (e) {}

let state = createWorld(rng, 0);
let currentScreen = SCREEN_TITLE;
let lastTime = 0;
let accumulatedTime = 0;
const fixedDt = 1 / 60;

function updateStatus(msg) {
  statusDiv.textContent = msg;
}

if (shotParam) {
  try {
    const res = stageShot(state, shotParam, rng);
    currentScreen = res.screen;
    if (res.best !== undefined) bestScore = res.best;
    renderer.draw(state, currentScreen, bestScore);
    renderer.draw(state, currentScreen, bestScore);
    window.__shotReady = true;
    updateStatus('');
  } catch (err) {
    window.__shotError = err.message;
    updateStatus('SHOT ERROR: ' + err.message);
  }
} else {
  updateStatus('SYSTEMS NOMINAL. READY.');

  function runGameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    let dt = (timestamp - lastTime) / 1000;
    if (dt > 0.25) dt = 0.25;
    lastTime = timestamp;

    audio.unlock();

    if (input.keys['KeyM'] || input.actions.mute) {
      audio.setMuted(!audio.muted);
      input.actions.mute = false;
    }

    if (currentScreen === SCREEN_TITLE) {
      state.x += 15 * fixedDt;
      state.y += 10 * fixedDt;
      if (input.actions.confirm || input.keys['Space'] || input.keys['Enter']) {
        state = createWorld(rng, 0);
        currentScreen = SCREEN_PLAY;
        updateStatus('EXPEDITION 1: INNER SURVEY STARTED');
        audio.chime();
      }
    } else if (currentScreen === SCREEN_PLAY) {
      if (input.actions.pause || input.keys['KeyP'] || input.keys['Escape']) {
        currentScreen = SCREEN_PAUSED;
        updateStatus('MISSION PAUSED');
      } else {
        accumulatedTime += dt;
        while (accumulatedTime >= fixedDt) {
          step(state, input, fixedDt);
          accumulatedTime -= fixedDt;
        }

        audio.setThrust(state.thrust);
        if (state.thrust > 0.05) audio.hiss(true);
        else audio.hiss(false);

        while (state.events.length > 0) {
          const ev = state.events.shift();
          if (ev === 'EVENT_SURVEY') audio.ping();
          else if (ev === 'EVENT_MINE') audio.clink();
          else if (ev === 'EVENT_HIT') audio.hit();
          else if (ev === 'EVENT_CRASH') {
            audio.crash();
            currentScreen = SCREEN_CRASH;
            updateStatus('HULL INTEGRITY COMPROMISED - CRASH');
          } else if (ev === 'EVENT_TIMEOUT') {
            audio.crash();
            currentScreen = SCREEN_CRASH;
            updateStatus('MISSION TIME EXPIRED');
          } else if (ev === 'EVENT_EXPEDITION') {
            audio.fanfare();
            currentScreen = SCREEN_EXPEDITION;
            updateStatus('EXPEDITION CLEAR');
          } else if (ev === 'EVENT_WIN') {
            audio.win();
            currentScreen = SCREEN_WIN;
            updateStatus('SECTOR SURVEY COMPLETE - VICTORIOUS');
          }
        }

        if (state.score > bestScore) {
          bestScore = state.score;
          try {
            localStorage.setItem('starfall_best', bestScore);
          } catch (e) {}
        }
      }
    } else if (currentScreen === SCREEN_PAUSED) {
      if (input.actions.pause || input.keys['KeyP'] || input.keys['Escape']) {
        currentScreen = SCREEN_PLAY;
        updateStatus('MISSION RESUMED');
      } else if (input.actions.restart || input.keys['KeyR']) {
        state = createWorld(rng, state.expeditionIndex);
        currentScreen = SCREEN_PLAY;
        updateStatus('MISSION RESTARTED');
      }
    } else if (currentScreen === SCREEN_EXPEDITION) {
      if (input.actions.confirm || input.keys['Enter']) {
        const nextExp = state.expeditionIndex + 1;
        if (nextExp < MISSIONS.length) {
          state = createWorld(rng, nextExp);
          currentScreen = SCREEN_PLAY;
          updateStatus('EXPEDITION ' + (nextExp + 1) + ' STARTED');
          audio.chime();
        } else {
          currentScreen = SCREEN_WIN;
          updateStatus('VICTORIOUS');
        }
      }
    } else if (currentScreen === SCREEN_CRASH || currentScreen === SCREEN_WIN) {
      if (input.actions.restart || input.keys['KeyR'] || input.actions.confirm || input.keys['Enter']) {
        state = createWorld(rng, 0);
        currentScreen = SCREEN_PLAY;
        updateStatus('NEW EXPEDITION INITIATED');
        audio.chime();
      }
    }

    renderer.draw(state, currentScreen, bestScore);
    requestAnimationFrame(runGameLoop);
  }

  requestAnimationFrame(runGameLoop);
}
