// Aurora Mail Run — keyboard + mouse input (original code)
window.AM = window.AM || {};
AM.input = { left: false, right: false, climb: false, descend: false, throttleUp: false, throttleDown: false, brake: false, mouseSteer: false, mouseDX: 0, mouseDY: 0 };

AM.bindInput = (canvas, hooks) => {
  const I = AM.input, down = {};
  const map = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'climb', ArrowDown: 'descend',
    KeyW: 'throttleUp', KeyS: 'throttleDown', Space: 'brake',
  };
  addEventListener('keydown', e => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (map[e.code]) I[map[e.code]] = true;
    if (e.repeat) return;
    AM.audio.ensure();
    if (e.code === 'KeyC') hooks.toggleCam();
    else if (e.code === 'KeyP' || e.code === 'Escape') hooks.pauseOrBack();
    else if (e.code === 'KeyR') hooks.restart();
    else if (e.code === 'KeyM') hooks.toggleMute();
    else if (e.code === 'KeyX') hooks.drop();
    else if (e.code === 'Enter') hooks.confirm();
    else if (e.code === 'Digit1') hooks.select(0);
    else if (e.code === 'Digit2') hooks.select(1);
    else if (e.code === 'Digit3') hooks.select(2);
  });
  addEventListener('keyup', e => { if (map[e.code]) I[map[e.code]] = false; });
  let dragging = false;
  canvas.addEventListener('pointerdown', e => {
    AM.audio.ensure(); dragging = true; I.mouseSteer = true;
    updateMouse(e);
    hooks.click(e);
  });
  addEventListener('pointermove', e => { if (dragging) updateMouse(e); });
  addEventListener('pointerup', () => { dragging = false; I.mouseSteer = false; I.mouseDX = 0; I.mouseDY = 0; });
  canvas.addEventListener('contextmenu', e => { e.preventDefault(); hooks.drop(); });
  function updateMouse(e) {
    const r = canvas.getBoundingClientRect();
    I.mouseDX = ((e.clientX - r.left) / r.width - 0.5) * 2;
    I.mouseDY = ((e.clientY - r.top) / r.height - 0.5) * 2;
  }
};
