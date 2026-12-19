(function () {
  const scriptEl = document.currentScript;
  const ds = (scriptEl && scriptEl.dataset) || {};
  const title = ds.title || document.title || 'Gallery';
  const subtitle = ds.subtitle || '';
  const accent = ds.accent || '#00e5ff';

  let dismissed = false;
  let pollTimer = null;
  let fallbackTimer = null;
  let fadeRaf = null;
  let hudEntity = null;
  let hudMat = null;
  let hudTex = null;
  let hudGeo = null;
  let lastKey = '';

  function clearTimers() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    if (fallbackTimer) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    if (fadeRaf && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(fadeRaf);
      fadeRaf = null;
    }
  }

  function destroyHud() {
    clearTimers();
    if (hudEntity && hudEntity.parentNode) {
      hudEntity.parentNode.removeChild(hudEntity);
    }
    if (hudTex && typeof hudTex.dispose === 'function') hudTex.dispose();
    if (hudMat && typeof hudMat.dispose === 'function') hudMat.dispose();
    if (hudGeo && typeof hudGeo.dispose === 'function') hudGeo.dispose();
    hudEntity = null;
    hudMat = null;
    hudTex = null;
    hudGeo = null;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function paintHud(canvas, done, total, ready) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    drawRoundedRect(ctx, 8, 8, w - 16, h - 16, 36);
    ctx.fillStyle = 'rgba(10, 15, 28, 0.86)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(54, 62, 11, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = '700 34px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(title, 82, 62);

    const statusText = ready
      ? 'All avatars ready'
      : total > 0
        ? 'Streaming avatars · ' + Math.min(done, total) + ' / ' + total
        : subtitle || 'Streaming gallery…';
    ctx.textAlign = 'right';
    ctx.font = '600 26px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillStyle = 'rgba(226, 238, 255, 0.88)';
    ctx.fillText(statusText, w - 38, 62);

    const barX = 42;
    const barY = 114;
    const barW = w - 84;
    const barH = 16;
    drawRoundedRect(ctx, barX, barY, barW, barH, 8);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fill();

    const frac = ready ? 1 : total > 0 ? Math.max(0.08, Math.min(1, done / total)) : 0.12;
    const fillW = Math.max(16, barW * frac);
    const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    grad.addColorStop(0, accent);
    grad.addColorStop(1, '#ffffff');
    drawRoundedRect(ctx, barX, barY, fillW, barH, 8);
    ctx.fillStyle = grad;
    ctx.fill();
  }

  function dismiss() {
    if (dismissed) return;
    dismissed = true;
    clearTimers();
    if (!hudMat || !hudEntity) {
      destroyHud();
      return;
    }
    const start = performance.now();
    const startOp = hudMat.opacity;
    function stepFade(now) {
      const t = Math.min(1, (now - start) / 480);
      if (hudMat) hudMat.opacity = startOp * (1 - t);
      if (t < 1 && hudEntity && hudEntity.isConnected) {
        fadeRaf = requestAnimationFrame(stepFade);
      } else {
        destroyHud();
      }
    }
    if (typeof requestAnimationFrame === 'function') {
      fadeRaf = requestAnimationFrame(stepFade);
    } else {
      destroyHud();
    }
  }

  function mountInSceneHud(sceneEl) {
    if (dismissed || hudEntity || !sceneEl || typeof AFRAME === 'undefined' || !AFRAME.THREE) return false;
    const THREE = AFRAME.THREE;
    const camEl = sceneEl.querySelector('#camera, [camera]');
    const parentEl = camEl || sceneEl;
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 164;

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;

    const geo = new THREE.PlaneGeometry(0.86, 0.184);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      depthTest: false,
      toneMapped: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 25;
    mesh.frustumCulled = false;

    const el = document.createElement('a-entity');
    el.id = 'aw-gallery-loading-3d';
    el.setAttribute('position', camEl ? '0 0.42 -1.75' : '0 2.35 -3.0');
    el.setObject3D('mesh', mesh);
    parentEl.appendChild(el);

    hudEntity = el;
    hudMat = mat;
    hudTex = tex;
    hudGeo = geo;
    return true;
  }

  function updateProgress(detail) {
    if (dismissed || !detail) return;
    const total = Number(detail.total) || 0;
    const done = Number(
      detail.done != null ? detail.done : (Number(detail.loaded) || 0) + (Number(detail.failed) || 0)
    );
    const ready = Boolean(detail.ready || (total > 0 && done >= total));
    const key = done + '/' + total + '/' + (ready ? 1 : 0);
    if (key !== lastKey && hudTex && hudTex.image) {
      lastKey = key;
      paintHud(hudTex.image, done, total, ready);
      hudTex.needsUpdate = true;
    }
    if (ready || total === 0) {
      setTimeout(dismiss, 550);
    }
  }

  function wireScene() {
    const sceneEl = document.querySelector('a-scene');
    if (!sceneEl) {
      dismiss();
      return;
    }

    function onSceneLoaded() {
      if (dismissed) return;
      const api = window.AWorldsAvatarStand;
      const stands = sceneEl.querySelectorAll('[aw-avatar-stand]');
      const initial =
        api && typeof api.getPreloadStatus === 'function'
          ? api.getPreloadStatus(sceneEl)
          : { total: stands.length, done: 0, ready: stands.length === 0 };
      if (!initial || initial.total === 0 || initial.ready) {
        dismiss();
        return;
      }

      if (mountInSceneHud(sceneEl)) {
        updateProgress(initial);
      }

      fallbackTimer = setTimeout(dismiss, 24000);

      sceneEl.addEventListener('aw-avatar-stands-progress', function (evt) {
        updateProgress(evt && evt.detail);
      });

      sceneEl.addEventListener('aw-avatar-stands-ready', function (evt) {
        const d = evt && evt.detail ? evt.detail : { total: stands.length, done: stands.length, ready: true };
        updateProgress({
          total: d.total != null ? d.total : stands.length,
          done: d.total != null ? d.total : stands.length,
          ready: true
        });
      });

      pollTimer = setInterval(function () {
        if (dismissed) {
          clearTimers();
          return;
        }
        if (api && typeof api.getPreloadStatus === 'function') {
          updateProgress(api.getPreloadStatus(sceneEl));
        }
      }, 250);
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
