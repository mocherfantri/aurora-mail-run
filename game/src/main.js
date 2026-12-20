// Aurora Mail Run — boot, game loop, screen flow (original code)
window.AM = window.AM || {};
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const g = AM.newGame();
  let W = 1280, H = 720;
  function resize() {
    W = innerWidth; H = innerHeight;
    canvas.width = W; canvas.height = H;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  }
  addEventListener('resize', resize); resize();

  const inRect = (e, r) => {
    if (!r) return false;
    const b = canvas.getBoundingClientRect();
    const x = (e.clientX - b.left) * W / b.width, y = (e.clientY - b.top) * H / b.height;
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  };
  const hooks = {
    select(i) {
      if (g.screen !== 'title' || i + 1 > g.unlocked) return;
      AM.audio.click(); AM.startContract(g, i);
    },
    confirm() {
      if (g.screen === 'briefing') { g.screen = 'flying'; AM.say(g, 'Airborne — follow the amber marker'); AM.audio.click(); }
      else if (g.screen === 'complete') AM.startContract(g, Math.min(2, g.contractIdx + 1));
      else if (g.screen === 'campaign') { g.screen = 'title'; g.plane = null; }
      else if (g.screen === 'crashed') hooks.restart();
    },
    restart() {
      if (g.screen === 'title') return;
      AM.startContract(g, g.contractIdx);
      g.screen = 'flying'; AM.say(g, 'Contract restarted — mail waits for no one');
    },
    pauseOrBack() {
      if (g.screen === 'flying') g.paused = !g.paused;
      else if (g.screen !== 'title') { g.screen = 'title'; g.plane = null; g.paused = false; }
    },
    toggleCam() { if (g.plane) { g.cam = g.cam === 'chase' ? 'cockpit' : 'chase'; AM.audio.click(); } },
    toggleMute() { g.muted = !g.muted; AM.audio.setMuted(g.muted); AM.say(g, g.muted ? 'Sound off' : 'Sound on', 1.6); },
    drop() { if (AM.dropCrate(g)) AM.say(g, 'Crate away!', 1.8); },
    click(e) {
      if (g.screen === 'title') {
        const cards = AM.titleCards(W, H);
        cards.forEach((r, i) => { if (inRect(e, r)) hooks.select(i); });
      } else if (g.screen === 'briefing' && inRect(e, AM._launchRect)) hooks.confirm();
      else if (g.screen === 'crashed' && inRect(e, AM._retryRect)) hooks.restart();
      else if ((g.screen === 'complete' || g.screen === 'campaign') && inRect(e, AM._nextRect)) hooks.confirm();
    },
  };
  AM.bindInput(canvas, hooks);
  AM.applyShot(g);
  window.__aurora = { game: g, AM, hooks };

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(1 / 12, (now - last) / 1000); last = now;
    if (g.shotFrozen) dt = 0;
    if (dt > 0) {
      // fixed substeps keep gate-crossing detection honest at low frame rates
      const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
      for (let i = 0; i < steps; i++) AM.step(g, AM.input, dt / steps);
      AM.audio.update(g, dt);
    }
    const cam = AM.makeCamera(g, W, H);
    AM.drawWorld(ctx, g, cam, W, H);
    AM.drawPlaneShadow(ctx, g, cam);
    AM.drawSeaplane(ctx, g, W, H);
    AM.drawCockpit(ctx, g, W, H);
    if (g.screen === 'title') AM.drawTitle(ctx, g, W, H);
    else {
      AM.drawHUD(ctx, g, cam, W, H);
      if (g.screen === 'briefing') AM.drawBriefing(ctx, g, W, H);
      if (g.screen === 'crashed' || g.screen === 'complete' || g.screen === 'campaign') AM.drawEnd(ctx, g, W, H);
    }
  }
  requestAnimationFrame(frame);
})();
