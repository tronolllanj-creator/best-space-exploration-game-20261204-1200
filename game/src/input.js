export function createInput(canvas) {
  const keys = {
    ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false,
    KeyW: false, KeyS: false, KeyA: false, KeyD: false,
    Space: false, KeyE: false, KeyP: false, KeyM: false,
    KeyR: false, Enter: false, Escape: false
  };

  const mouse = { x: canvas.width / 2, y: canvas.height / 2, down: false };
  const clickQueue = [];
  
  let surveyPressed = false;
  let confirmPressed = false;
  let restartPressed = false;
  let pausePressed = false;
  let mutePressed = false;

  function mapKey(code) {
    if (code === 'Space') return 'Space';
    return code;
  }

  window.addEventListener('keydown', (e) => {
    const k = mapKey(e.code);
    if (k in keys) {
      keys[k] = true;
    }
    if (e.code === 'KeyE') surveyPressed = true;
    if (e.code === 'Enter') confirmPressed = true;
    if (e.code === 'KeyR') restartPressed = true;
    if (e.code === 'KeyP' || e.code === 'Escape') pausePressed = true;
    if (e.code === 'KeyM') mutePressed = true;
    
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
  });

  window.addEventListener('keyup', (e) => {
    const k = mapKey(e.code);
    if (k in keys) {
      keys[k] = false;
    }
  });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    mouse.x = (e.clientX - rect.left) * scaleX;
    mouse.y = (e.clientY - rect.top) * scaleY;
  });

  canvas.addEventListener('mousedown', (e) => {
    mouse.down = true;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    clickQueue.push({ x, y });
  });

  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  return {
    keys,
    mouse,
    clickQueue,
    get actions() {
      const survey = surveyPressed;
      const confirm = confirmPressed;
      const restart = restartPressed;
      const pause = pausePressed;
      const mute = mutePressed;
      
      surveyPressed = false;
      confirmPressed = false;
      restartPressed = false;
      pausePressed = false;
      mutePressed = false;

      return { survey, confirm, restart, pause, mute };
    }
  };
}
