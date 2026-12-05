// Fullscreen and install-as-app. A classic script, separate from the game module, so it works even
// while the game is still loading. Inside claude.ai only the fullscreen part runs.
(() => {
  const $ = (id) => document.getElementById(id);
  const inClaude = !!(window.claude && window.claude.use);
  const standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true;

  // ---- fullscreen (Android, desktop; iPhone Safari has no page fullscreen, so it installs to the home screen instead)
  const root = document.documentElement;
  const canFs = !standalone && !!(root.requestFullscreen || root.webkitRequestFullscreen);
  const fsButtons = [$('fsBtn'), $('fsHud')].filter(Boolean);
  const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  async function toggleFs() {
    try {
      if (isFs()) { await (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
      await (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen());
      try { await screen.orientation.lock('landscape'); } catch (e) {}   // phones: race sideways
    } catch (e) {}
  }
  const syncFs = () => fsButtons.forEach((b) => { b.textContent = isFs() ? b.dataset.off : b.dataset.on; });
  fsButtons.forEach((b) => { b.hidden = !canFs; b.addEventListener('click', toggleFs); });
  document.addEventListener('fullscreenchange', syncFs);
  document.addEventListener('webkitfullscreenchange', syncFs);
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyF' && canFs && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) toggleFs();
  });
  syncFs();
  // the small in-race button only shows while racing (the garage has its own)
  const garage = $('garage'), fsHud = $('fsHud');
  if (garage && fsHud && canFs) {
    const sync = () => { fsHud.hidden = garage.style.display !== 'none'; };
    new MutationObserver(sync).observe(garage, { attributes: true, attributeFilter: ['style'] });
    sync();
  }

  // phones: the CAM touch button cycles the camera the same way the C key does
  const camTouch = $('camTouch');
  if (camTouch) camTouch.addEventListener('click', () => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyC' })));

  // ---- install as an app (website only)
  if (inClaude) return;
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
  const btn = $('installBtn'), hint = $('installHint');
  let deferred = null;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; if (btn) btn.hidden = false; });
  if (btn) btn.addEventListener('click', async () => {
    if (!deferred) return;
    deferred.prompt();
    try { await deferred.userChoice; } catch (e) {}
    deferred = null; btn.hidden = true;
  });
  addEventListener('appinstalled', () => { if (btn) btn.hidden = true; if (hint) hint.hidden = true; });
  if (hint && /iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone) hint.hidden = false;
})();
