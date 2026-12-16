(function () {
  const scriptEl = document.currentScript;
  const ds = (scriptEl && scriptEl.dataset) || {};
  const title = ds.title || document.title || 'Gallery';
  const subtitle = ds.subtitle || '';
  const accent = ds.accent || '#00e5ff';
  const bg = ds.bg || '#0a0f1c';

  let dismissed = false;
  let sceneReady = false;
  let enterTimer = null;
  let fallbackTimer = null;
  let pollTimer = null;

  const styleEl = document.createElement('style');
  styleEl.textContent = [
    '#aw-gallery-loading{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;',
    'background:radial-gradient(circle at 50% 35%,rgba(255,255,255,0.06),transparent 58%),' + bg + ';',
    'color:#eef3ff;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;',
    'transition:opacity 0.55s cubic-bezier(0.22,1,0.36,1),visibility 0.55s ease;}',
    '#aw-gallery-loading.aw-gl-done{opacity:0;visibility:hidden;pointer-events:none;}',
    '.aw-gl-card{width:min(420px,86vw);text-align:center;padding:34px 28px 30px;border-radius:20px;',
    'background:rgba(12,16,28,0.68);border:1px solid rgba(255,255,255,0.12);',
    'box-shadow:0 24px 64px rgba(0,0,0,0.45);backdrop-filter:blur(14px);}',
    '.aw-gl-ring{width:46px;height:46px;margin:0 auto 18px;border-radius:50%;',
    'border:2.5px solid rgba(255,255,255,0.14);border-top-color:' + accent + ';',
    'animation:awGlSpin 0.95s linear infinite;}',
    '@keyframes awGlSpin{to{transform:rotate(360deg);}}',
    '.aw-gl-title{margin:0;font-size:24px;font-weight:700;letter-spacing:0.04em;color:#f6f9ff;}',
    '.aw-gl-sub{margin:6px 0 22px;font-size:13px;letter-spacing:0.03em;color:rgba(220,232,250,0.68);}',
    '.aw-gl-track{width:100%;height:6px;border-radius:999px;background:rgba(255,255,255,0.1);overflow:hidden;}',
    '.aw-gl-fill{height:100%;width:8%;border-radius:999px;background:linear-gradient(90deg,' + accent + ',#ffffff);',
    'transition:width 0.3s ease;}',
    '.aw-gl-status{margin:14px 0 0;font-size:13px;color:rgba(228,238,255,0.82);font-variant-numeric:tabular-nums;}',
    '.aw-gl-enter{margin-top:18px;padding:9px 20px;border-radius:999px;border:1px solid rgba(255,255,255,0.24);',
    'background:rgba(255,255,255,0.08);color:#f6f9ff;font-size:13px;font-weight:600;cursor:pointer;',
    'opacity:0;pointer-events:none;transition:opacity 0.3s ease,background 0.2s ease;}',
    '.aw-gl-enter.aw-gl-visible{opacity:1;pointer-events:auto;}',
    '.aw-gl-enter:hover{background:rgba(255,255,255,0.18);}'
  ].join('');
  (document.head || document.documentElement).appendChild(styleEl);

  const overlay = document.createElement('div');
  overlay.id = 'aw-gallery-loading';
  overlay.setAttribute('role', 'status');
  overlay.setAttribute('aria-live', 'polite');

  const card = document.createElement('div');
  card.className = 'aw-gl-card';

  const ring = document.createElement('div');
  ring.className = 'aw-gl-ring';
  card.appendChild(ring);

  const titleEl = document.createElement('h1');
  titleEl.className = 'aw-gl-title';
  titleEl.textContent = title;
  card.appendChild(titleEl);

  if (subtitle) {
    const subEl = document.createElement('p');
    subEl.className = 'aw-gl-sub';
    subEl.textContent = subtitle;
    card.appendChild(subEl);
  }

  const track = document.createElement('div');
  track.className = 'aw-gl-track';
  const fill = document.createElement('div');
  fill.className = 'aw-gl-fill';
  track.appendChild(fill);
  card.appendChild(track);

  const statusEl = document.createElement('p');
  statusEl.className = 'aw-gl-status';
  statusEl.textContent = 'Preparing gallery\u2026';
  card.appendChild(statusEl);

  const enterBtn = document.createElement('button');
  enterBtn.type = 'button';
  enterBtn.className = 'aw-gl-enter';
  enterBtn.textContent = 'Enter now';
  card.appendChild(enterBtn);

  overlay.appendChild(card);

  function mountOverlay() {
    if (dismissed || overlay.parentNode) return;
    if (document.body) {
      document.body.appendChild(overlay);
    }
  }

  function clearTimers() {
    if (enterTimer) {
      clearTimeout(enterTimer);
      enterTimer = null;
    }
    if (fallbackTimer) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function dismiss() {
    if (dismissed) return;
    dismissed = true;
    clearTimers();
    fill.style.width = '100%';
    overlay.classList.add('aw-gl-done');
    setTimeout(function () {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    }, 620);
  }

  enterBtn.addEventListener('click', dismiss);

  function updateProgress(detail) {
    if (dismissed || !detail) return;
    const total = Number(detail.total) || 0;
    const done = Number(detail.done != null ? detail.done : (Number(detail.loaded) || 0) + (Number(detail.failed) || 0));
    if (total > 0) {
      const pct = Math.max(8, Math.min(100, Math.round((done / total) * 100)));
      fill.style.width = pct + '%';
      statusEl.textContent = 'Loading avatars\u2026 ' + Math.min(done, total) + ' / ' + total;
      if (detail.ready || done >= total) {
        statusEl.textContent = 'Ready';
        setTimeout(dismiss, 220);
      }
    } else if (sceneReady) {
      dismiss();
    }
  }

  function wireScene() {
    mountOverlay();
    const sceneEl = document.querySelector('a-scene');
    if (!sceneEl) {
      dismiss();
      return;
    }

    const stands = sceneEl.querySelectorAll('[aw-avatar-stand]');
    if (stands.length > 0) {
      statusEl.textContent = 'Loading avatars\u2026 0 / ' + stands.length;
    }

    enterTimer = setTimeout(function () {
      if (!dismissed) enterBtn.classList.add('aw-gl-visible');
    }, 10000);

    fallbackTimer = setTimeout(function () {
      dismiss();
    }, 22000);

    sceneEl.addEventListener('aw-avatar-stands-progress', function (evt) {
      updateProgress(evt && evt.detail);
    });

    sceneEl.addEventListener('aw-avatar-stands-ready', function (evt) {
      const detail = evt && evt.detail ? evt.detail : { total: stands.length, done: stands.length, ready: true };
      updateProgress({
        total: detail.total != null ? detail.total : stands.length,
        done: detail.total != null ? detail.total : stands.length,
        ready: true
      });
    });

    function onSceneLoaded() {
      sceneReady = true;
      const api = window.AWorldsAvatarStand;
      if (api && typeof api.getPreloadStatus === 'function') {
        const current = api.getPreloadStatus(sceneEl);
        if (current) updateProgress(current);
        if (!dismissed) {
          pollTimer = setInterval(function () {
            if (dismissed) {
              clearTimers();
              return;
            }
            const next = api.getPreloadStatus(sceneEl);
            if (next) updateProgress(next);
          }, 200);
        }
      } else {
        setTimeout(dismiss, 350);
      }
    }

    if (sceneEl.hasLoaded) onSceneLoaded();
    else sceneEl.addEventListener('loaded', onSceneLoaded, { once: true });
  }

  window.AWorldsGalleryLoading = { dismiss };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireScene, { once: true });
  } else {
    wireScene();
  }
})();
