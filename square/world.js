(function () {
  const THREE = AFRAME.THREE;

  const MAIN_RADIUS = 14.6;
  const WALK_MAIN_RADIUS = 13.7;
  const AVATAR_CENTER_Z = -20.8;
  const AVATAR_RADIUS = 10.8;
  const WALK_AVATAR_RADIUS = 9.9;
  const PROM_HALF_W = 4.5;
  const PROM_Z_MIN = -16.6;
  const PROM_Z_MAX = -10.0;
  const SEAM_Z = -12.8;
  const FOUNTAIN_COLLIDE_R = 3.15;

  const MAIN_SPAWN = { x: 0, z: 8.4 };
  const AVATAR_SPAWN = { x: 0, z: -17.0 };
  const MIRROR_POS = { x: 6.1, z: -17.2 };

  const MAIN_PORTALS = [
    { x: -12.2, z: 0, rotDeg: 90, color: '#3dffa8' },
    { x: 12.2, z: 0, rotDeg: -90, color: '#d946ef' },
    { x: 0, z: 12.2, rotDeg: 180, color: '#f59e0b' }
  ];

  const AVATAR_PORTALS = [
    { x: 0, z: -29.2, rotDeg: 0, color: '#00e5ff' },
    { x: -5.94, z: -26.74, rotDeg: 45, color: '#ffb86c' },
    { x: 5.94, z: -26.74, rotDeg: -45, color: '#6ee7b7' },
    { x: -8.27, z: -19.34, rotDeg: 100, color: '#cbd5e1' }
  ];

  const ALL_STATIC_PORTALS = MAIN_PORTALS.concat(AVATAR_PORTALS);

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function seededHash(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function hexToVec3(hex) {
    const n = parseInt(hex.slice(1), 16);
    return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
  }

  function polarPoint(deg, radius, cx, cz) {
    const a = THREE.MathUtils.degToRad(deg);
    return new THREE.Vector3(cx + Math.sin(a) * radius, 0, cz - Math.cos(a) * radius);
  }

  function createGlowSpriteTexture(innerColor, midColor) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, innerColor);
    g.addColorStop(0.32, midColor);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createClippedDiscGeometry(radius, cutY, keepBelowCut) {
    const shape = new THREE.Shape();
    const a = Math.asin(clamp(cutY / radius, -0.999, 0.999));
    if (keepBelowCut) {
      const start = Math.PI - a;
      const end = Math.PI * 2 + a;
      shape.absarc(0, 0, radius, start, end, false);
    } else {
      const start = a;
      const end = Math.PI - a;
      shape.absarc(0, 0, radius, start, end, false);
    }
    shape.closePath();

    const geo = new THREE.ShapeGeometry(shape, 96);
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      uv.setXY(i, x / (radius * 2) + 0.5, y / (radius * 2) + 0.5);
    }
    uv.needsUpdate = true;
    return geo;
  }

  function createArchBackGeometry(width, springY, archHeight) {
    const hw = width * 0.5;
    const shape = new THREE.Shape();
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(hw, springY);
    const steps = 24;
    for (let i = 1; i <= steps; i++) {
      const ang = (i / steps) * Math.PI;
      shape.lineTo(Math.cos(ang) * hw, springY + Math.sin(ang) * archHeight);
    }
    shape.lineTo(-hw, 0);
    return new THREE.ShapeGeometry(shape);
  }

  function createCobblestoneTextures() {
    const size = 1024;
    const aC = document.createElement('canvas');
    const bC = document.createElement('canvas');
    const rC = document.createElement('canvas');
    aC.width = bC.width = rC.width = size;
    aC.height = bC.height = rC.height = size;
    const aCtx = aC.getContext('2d');
    const bCtx = bC.getContext('2d');
    const rCtx = rC.getContext('2d');
    const half = size * 0.5;

    aCtx.fillStyle = '#38302c';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#dadada';
    rCtx.fillRect(0, 0, size, size);

    const ringCount = 20;
    const innerR = 92;
    const outerR = 496;
    const ringStep = (outerR - innerR) / ringCount;

    for (let ri = 0; ri < ringCount; ri++) {
      const r0 = innerR + ri * ringStep;
      const r1 = r0 + ringStep;
      const midR = (r0 + r1) * 0.5;
      const segs = Math.max(24, Math.round((2 * Math.PI * midR) / 24));
      const phase = (ri % 2) * (Math.PI / segs);
      for (let s = 0; s < segs; s++) {
        const a0 = phase + (s / segs) * Math.PI * 2;
        const a1 = phase + ((s + 1) / segs) * Math.PI * 2;
        const h = seededHash(ri * 137 + s * 29 + 11);
        const warm = seededHash(ri * 53 + s * 71 + 3);
        const gap = 0.0045 * (340 / Math.max(120, midR));

        const baseR = 98 + Math.round((h - 0.5) * 30 + (warm - 0.5) * 14);
        const baseG = 86 + Math.round((h - 0.5) * 26 + (warm - 0.5) * 6);
        const baseB = 78 + Math.round((h - 0.5) * 24 - (warm - 0.5) * 10);

        aCtx.beginPath();
        aCtx.arc(half, half, r1 - 1.6, a0 + gap, a1 - gap);
        aCtx.arc(half, half, r0 + 1.6, a1 - gap, a0 + gap, true);
        aCtx.closePath();
        aCtx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
        aCtx.fill();

        const bv = 148 + Math.round((h - 0.5) * 44);
        bCtx.beginPath();
        bCtx.arc(half, half, r1 - 2.0, a0 + gap * 1.1, a1 - gap * 1.1);
        bCtx.arc(half, half, r0 + 2.0, a1 - gap * 1.1, a0 + gap * 1.1, true);
        bCtx.closePath();
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fill();

        const rv = 152 + Math.round((h - 0.5) * 46);
        rCtx.beginPath();
        rCtx.arc(half, half, r1 - 1.6, a0 + gap, a1 - gap);
        rCtx.arc(half, half, r0 + 1.6, a1 - gap, a0 + gap, true);
        rCtx.closePath();
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fill();
      }
    }

    for (let i = 0; i < 6000; i++) {
      const x = seededHash(i * 3.7) * size;
      const y = seededHash(i * 9.1) * size;
      const w = 1 + seededHash(i * 5.3) * 3.5;
      const bright = seededHash(i * 13.1) > 0.52;
      aCtx.fillStyle = bright ? 'rgba(230,205,175,0.06)' : 'rgba(24,18,16,0.09)';
      aCtx.fillRect(x, y, w, w);
      bCtx.fillStyle = bright ? 'rgba(220,220,220,0.12)' : 'rgba(50,50,50,0.12)';
      bCtx.fillRect(x, y, w, w);
    }

    const brassRadii = [110, 232, 392, 476];
    for (let i = 0; i < brassRadii.length; i++) {
      const rad = brassRadii[i];
      aCtx.beginPath();
      aCtx.arc(half, half, rad, 0, Math.PI * 2);
      aCtx.strokeStyle = i === 1 ? 'rgba(218,182,116,0.78)' : 'rgba(205,170,108,0.62)';
      aCtx.lineWidth = i === 1 ? 5.5 : 3.5;
      aCtx.stroke();

      rCtx.beginPath();
      rCtx.arc(half, half, rad, 0, Math.PI * 2);
      rCtx.strokeStyle = '#3c3c3c';
      rCtx.lineWidth = 6;
      rCtx.stroke();

      bCtx.beginPath();
      bCtx.arc(half, half, rad, 0, Math.PI * 2);
      bCtx.strokeStyle = '#d8d8d8';
      bCtx.lineWidth = 4;
      bCtx.stroke();
    }

    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const major = k % 4 === 0;
      const rStart = major ? 110 : 232;
      const rEnd = major ? 476 : 392;
      aCtx.beginPath();
      aCtx.moveTo(half + Math.cos(a) * rStart, half + Math.sin(a) * rStart);
      aCtx.lineTo(half + Math.cos(a) * rEnd, half + Math.sin(a) * rEnd);
      aCtx.strokeStyle = major ? 'rgba(222,186,118,0.74)' : 'rgba(196,162,102,0.34)';
      aCtx.lineWidth = major ? 4.5 : 2.2;
      aCtx.stroke();

      rCtx.beginPath();
      rCtx.moveTo(half + Math.cos(a) * rStart, half + Math.sin(a) * rStart);
      rCtx.lineTo(half + Math.cos(a) * rEnd, half + Math.sin(a) * rEnd);
      rCtx.strokeStyle = '#404040';
      rCtx.lineWidth = major ? 6 : 3;
      rCtx.stroke();
    }

    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const tipR = k % 2 === 0 ? 224 : 184;
      aCtx.beginPath();
      aCtx.moveTo(half + Math.cos(a - 0.14) * 116, half + Math.sin(a - 0.14) * 116);
      aCtx.lineTo(half + Math.cos(a) * tipR, half + Math.sin(a) * tipR);
      aCtx.lineTo(half + Math.cos(a + 0.14) * 116, half + Math.sin(a + 0.14) * 116);
      aCtx.closePath();
      aCtx.fillStyle = k % 2 === 0 ? 'rgba(218,180,114,0.36)' : 'rgba(182,152,104,0.20)';
      aCtx.fill();
      aCtx.strokeStyle = 'rgba(226,192,126,0.68)';
      aCtx.lineWidth = 2.2;
      aCtx.stroke();
    }

    const map = new THREE.CanvasTexture(aC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const bumpMap = new THREE.CanvasTexture(bC);
    bumpMap.anisotropy = 8;
    const roughnessMap = new THREE.CanvasTexture(rC);
    roughnessMap.anisotropy = 8;
    return { map, bumpMap, roughnessMap };
  }

  function createMarbleTextures() {
    const size = 1024;
    const aC = document.createElement('canvas');
    const bC = document.createElement('canvas');
    const rC = document.createElement('canvas');
    aC.width = bC.width = rC.width = size;
    aC.height = bC.height = rC.height = size;
    const aCtx = aC.getContext('2d');
    const bCtx = bC.getContext('2d');
    const rCtx = rC.getContext('2d');
    const half = size * 0.5;

    const grad = aCtx.createRadialGradient(half, half, 30, half, half, half);
    grad.addColorStop(0, '#3e4d6c');
    grad.addColorStop(0.55, '#2d3955');
    grad.addColorStop(1, '#1e273e');
    aCtx.fillStyle = grad;
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#8a8a8a';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#727272';
    rCtx.fillRect(0, 0, size, size);

    const rings = [78, 174, 276, 384, 488];
    for (let ri = 0; ri < rings.length - 1; ri++) {
      const r0 = rings[ri];
      const r1 = rings[ri + 1];
      const segs = ri === 0 ? 12 : 24;
      for (let s = 0; s < segs; s++) {
        const a0 = (s / segs) * Math.PI * 2;
        const a1 = ((s + 1) / segs) * Math.PI * 2;
        const v = seededHash(ri * 89 + s * 17);
        const d = Math.round((v - 0.5) * 18);

        aCtx.beginPath();
        aCtx.arc(half, half, r1 - 2, a0 + 0.0035, a1 - 0.0035);
        aCtx.arc(half, half, r0 + 2, a1 - 0.0035, a0 + 0.0035, true);
        aCtx.closePath();
        aCtx.fillStyle = `rgb(${50 + d},${63 + d},${90 + d})`;
        aCtx.fill();

        const rv = 94 + Math.round((v - 0.5) * 34);
        rCtx.beginPath();
        rCtx.arc(half, half, r1 - 2, a0 + 0.0035, a1 - 0.0035);
        rCtx.arc(half, half, r0 + 2, a1 - 0.0035, a0 + 0.0035, true);
        rCtx.closePath();
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fill();
      }
    }

    for (let i = 0; i < 42; i++) {
      aCtx.beginPath();
      let x = seededHash(i * 19.3) * size;
      let y = seededHash(i * 41.7) * size;
      aCtx.moveTo(x, y);
      for (let step = 0; step < 8; step++) {
        x += (seededHash(i * 13 + step * 7.1) - 0.5) * 90;
        y += (seededHash(i * 23 + step * 11.9) - 0.5) * 90;
        aCtx.lineTo(x, y);
      }
      aCtx.strokeStyle = i % 3 === 0 ? 'rgba(165,205,245,0.09)' : 'rgba(218,195,155,0.07)';
      aCtx.lineWidth = 1.4;
      aCtx.stroke();
    }

    for (let i = 0; i < rings.length; i++) {
      const rad = rings[i];
      aCtx.beginPath();
      aCtx.arc(half, half, rad, 0, Math.PI * 2);
      aCtx.strokeStyle = i % 2 === 0 ? 'rgba(214,182,122,0.68)' : 'rgba(110,224,255,0.44)';
      aCtx.lineWidth = i === 0 || i === 3 ? 4 : 2.5;
      aCtx.stroke();

      bCtx.beginPath();
      bCtx.arc(half, half, rad, 0, Math.PI * 2);
      bCtx.strokeStyle = '#383838';
      bCtx.lineWidth = 4;
      bCtx.stroke();

      rCtx.beginPath();
      rCtx.arc(half, half, rad, 0, Math.PI * 2);
      rCtx.strokeStyle = '#303030';
      rCtx.lineWidth = 5;
      rCtx.stroke();
    }

    const spokeAngles = [-Math.PI * 0.5, -Math.PI * 0.75, -Math.PI * 0.25, Math.PI * 0.5, -Math.PI * 0.5 - THREE.MathUtils.degToRad(100), THREE.MathUtils.degToRad(30)];
    for (let i = 0; i < spokeAngles.length; i++) {
      const a = spokeAngles[i];
      aCtx.beginPath();
      aCtx.moveTo(half + Math.cos(a) * 78, half + Math.sin(a) * 78);
      aCtx.lineTo(half + Math.cos(a) * 488, half + Math.sin(a) * 488);
      aCtx.strokeStyle = 'rgba(130,235,255,0.46)';
      aCtx.lineWidth = 3.2;
      aCtx.stroke();

      aCtx.beginPath();
      aCtx.moveTo(half + Math.cos(a) * 78, half + Math.sin(a) * 78);
      aCtx.lineTo(half + Math.cos(a) * 488, half + Math.sin(a) * 488);
      aCtx.strokeStyle = 'rgba(218,184,122,0.65)';
      aCtx.lineWidth = 1.4;
      aCtx.stroke();
    }

    const map = new THREE.CanvasTexture(aC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const bumpMap = new THREE.CanvasTexture(bC);
    bumpMap.anisotropy = 8;
    const roughnessMap = new THREE.CanvasTexture(rC);
    roughnessMap.anisotropy = 8;
    return { map, bumpMap, roughnessMap };
  }

  function createTravertineTextures() {
    const size = 512;
    const aC = document.createElement('canvas');
    const bC = document.createElement('canvas');
    aC.width = bC.width = size;
    aC.height = bC.height = size;
    const aCtx = aC.getContext('2d');
    const bCtx = bC.getContext('2d');

    aCtx.fillStyle = '#c9b79e';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#888888';
    bCtx.fillRect(0, 0, size, size);

    const rows = 8;
    const rowH = size / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 4;
      const colW = size / cols;
      const offset = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offset;
        const y = r * rowH;
        const v = seededHash(r * 31 + c * 17 + 7);
        const shift = Math.round((v - 0.5) * 18);
        aCtx.fillStyle = `rgb(${202 + shift},${184 + shift},${158 + shift})`;
        aCtx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

        const bv = 138 + Math.round((v - 0.5) * 24);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
      }
      aCtx.fillStyle = 'rgba(72,58,46,0.42)';
      aCtx.fillRect(0, r * rowH, size, 2);
      bCtx.fillStyle = '#303030';
      bCtx.fillRect(0, r * rowH, size, 3);
    }

    for (let i = 0; i < 2400; i++) {
      const x = seededHash(i * 4.3) * size;
      const y = seededHash(i * 8.9) * size;
      const w = 2 + seededHash(i * 6.7) * 10;
      const h = 1 + seededHash(i * 2.9) * 2;
      aCtx.fillStyle = seededHash(i * 15.1) > 0.5 ? 'rgba(255,246,232,0.08)' : 'rgba(96,78,60,0.08)';
      aCtx.fillRect(x, y, w, h);
    }

    const map = new THREE.CanvasTexture(aC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 8;
    const bumpMap = new THREE.CanvasTexture(bC);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    return { map, bumpMap };
  }

  function createFlutedTextures(darkRgb, lightRgb) {
    const size = 512;
    const aC = document.createElement('canvas');
    const bC = document.createElement('canvas');
    aC.width = bC.width = size;
    aC.height = bC.height = size;
    const aCtx = aC.getContext('2d');
    const bCtx = bC.getContext('2d');

    const flutes = 16;
    const fw = size / flutes;
    for (let i = 0; i < flutes; i++) {
      const x = i * fw;
      const g = aCtx.createLinearGradient(x, 0, x + fw, 0);
      g.addColorStop(0, darkRgb);
      g.addColorStop(0.5, lightRgb);
      g.addColorStop(1, darkRgb);
      aCtx.fillStyle = g;
      aCtx.fillRect(x, 0, fw, size);

      const bg = bCtx.createLinearGradient(x, 0, x + fw, 0);
      bg.addColorStop(0, '#444444');
      bg.addColorStop(0.5, '#d8d8d8');
      bg.addColorStop(1, '#444444');
      bCtx.fillStyle = bg;
      bCtx.fillRect(x, 0, fw, size);
    }

    for (let r = 1; r < 5; r++) {
      const y = (r / 5) * size;
      aCtx.fillStyle = 'rgba(24,20,26,0.28)';
      aCtx.fillRect(0, y, size, 2.5);
      bCtx.fillStyle = '#282828';
      bCtx.fillRect(0, y, size, 3);
    }

    const map = new THREE.CanvasTexture(aC);
    map.colorSpace = THREE.SRGBColorSpace;
    const bumpMap = new THREE.CanvasTexture(bC);
    return { map, bumpMap };
  }

  function createWoodTextures() {
    const size = 512;
    const aC = document.createElement('canvas');
    const bC = document.createElement('canvas');
    aC.width = bC.width = size;
    aC.height = bC.height = size;
    const aCtx = aC.getContext('2d');
    const bCtx = bC.getContext('2d');

    aCtx.fillStyle = '#6f482e';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    const slats = 6;
    const sh = size / slats;
    for (let s = 0; s < slats; s++) {
      const y = s * sh;
      const v = seededHash(s * 23.7);
      const d = Math.round((v - 0.5) * 18);
      aCtx.fillStyle = `rgb(${112 + d},${74 + Math.round(d * 0.7)},${47 + Math.round(d * 0.5)})`;
      aCtx.fillRect(0, y + 2, size, sh - 4);
      aCtx.fillStyle = '#2e1c12';
      aCtx.fillRect(0, y, size, 3);
      bCtx.fillStyle = '#242424';
      bCtx.fillRect(0, y, size, 4);

      for (let g = 0; g < 18; g++) {
        const gy = y + 4 + seededHash(s * 97 + g * 13) * (sh - 8);
        aCtx.fillStyle = g % 2 === 0 ? 'rgba(46,26,14,0.16)' : 'rgba(182,130,88,0.12)';
        aCtx.fillRect(0, gy, size, 1.8);
      }
    }

    const map = new THREE.CanvasTexture(aC);
    map.colorSpace = THREE.SRGBColorSpace;
    const bumpMap = new THREE.CanvasTexture(bC);
    return { map, bumpMap };
  }

  function createThresholdTexture() {
    const w = 1024;
    const h = 256;
    const aC = document.createElement('canvas');
    const bC = document.createElement('canvas');
    aC.width = bC.width = w;
    aC.height = bC.height = h;
    const aCtx = aC.getContext('2d');
    const bCtx = bC.getContext('2d');

    const grad = aCtx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#2a3652');
    grad.addColorStop(0.5, '#3e4252');
    grad.addColorStop(1, '#5d5248');
    aCtx.fillStyle = grad;
    aCtx.fillRect(0, 0, w, h);
    bCtx.fillStyle = '#888888';
    bCtx.fillRect(0, 0, w, h);

    const cols = 12;
    const cw = w / cols;
    for (let c = 0; c < cols; c++) {
      const v = seededHash(c * 37 + 9);
      aCtx.fillStyle = v > 0.5 ? 'rgba(240,224,200,0.06)' : 'rgba(14,18,32,0.08)';
      aCtx.fillRect(c * cw + 3, 18, cw - 6, h - 36);
      aCtx.strokeStyle = 'rgba(20,22,34,0.42)';
      aCtx.lineWidth = 2;
      aCtx.strokeRect(c * cw, 16, cw, h - 32);
      bCtx.strokeStyle = '#323232';
      bCtx.lineWidth = 3;
      bCtx.strokeRect(c * cw, 16, cw, h - 32);
    }

    aCtx.fillStyle = '#d4ae6a';
    aCtx.fillRect(0, 8, w, 8);
    aCtx.fillRect(0, h - 16, w, 8);
    aCtx.fillStyle = 'rgba(110,232,255,0.45)';
    aCtx.fillRect(0, 20, w, 3);
    aCtx.fillRect(0, h - 23, w, 3);

    const map = new THREE.CanvasTexture(aC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const bumpMap = new THREE.CanvasTexture(bC);
    return { map, bumpMap };
  }

  function createArchSignTexture(text, accentHex) {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 384;
    const ctx = c.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 0, 384);
    bg.addColorStop(0, '#10182b');
    bg.addColorStop(0.5, '#0b1222');
    bg.addColorStop(1, '#121c32');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 2048, 384);

    ctx.strokeStyle = '#cca668';
    ctx.lineWidth = 8;
    ctx.strokeRect(16, 16, 2016, 352);

    ctx.strokeStyle = 'rgba(130, 224, 255, 0.34)';
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 32, 1984, 320);

    const accent = ctx.createLinearGradient(300, 0, 1748, 0);
    accent.addColorStop(0, 'rgba(204,166,104,0)');
    accent.addColorStop(0.25, '#d6b06e');
    accent.addColorStop(0.5, accentHex);
    accent.addColorStop(0.75, '#d6b06e');
    accent.addColorStop(1, 'rgba(204,166,104,0)');
    ctx.fillStyle = accent;
    ctx.fillRect(300, 310, 1448, 5);

    ctx.fillStyle = '#f8f4ec';
    ctx.font = '700 132px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = accentHex;
    ctx.shadowBlur = 22;
    ctx.fillText(text, 1024, 182);
    ctx.shadowBlur = 0;

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function createMirrorLabelTexture() {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 176;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#0d1528';
    ctx.fillRect(0, 0, 768, 176);
    ctx.strokeStyle = '#cca668';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, 752, 160);
    ctx.strokeStyle = 'rgba(126, 244, 255, 0.38)';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 732, 140);

    ctx.fillStyle = '#f2f7ff';
    ctx.font = '700 50px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('M I R R O R', 384, 90);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createNicheRecessTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 768;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 768);
    grad.addColorStop(0, '#13203a');
    grad.addColorStop(0.45, '#192a4b');
    grad.addColorStop(1, '#0e172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 768);

    const halo = ctx.createRadialGradient(256, 360, 20, 256, 360, 240);
    halo.addColorStop(0, 'rgba(120, 218, 255, 0.24)');
    halo.addColorStop(0.55, 'rgba(218, 178, 114, 0.10)');
    halo.addColorStop(1, 'rgba(12, 20, 36, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 512, 768);

    ctx.strokeStyle = 'rgba(212, 174, 106, 0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(256, 340, 145, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(256, 340, 96, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(126, 232, 255, 0.18)';
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createMaterialLibrary() {
    const travTex = createTravertineTextures();
    const warmFlute = createFlutedTextures('#9f8b73', '#d4c3aa');
    const coolFlute = createFlutedTextures('#26324d', '#495c84');
    const woodTex = createWoodTextures();

    return {
      travertine: new THREE.MeshStandardMaterial({
        map: travTex.map,
        bumpMap: travTex.bumpMap,
        bumpScale: 0.03,
        roughness: 0.72,
        metalness: 0.08
      }),
      travertineDark: new THREE.MeshStandardMaterial({
        color: '#8f7d69',
        map: travTex.map,
        bumpMap: travTex.bumpMap,
        bumpScale: 0.035,
        roughness: 0.78,
        metalness: 0.1
      }),
      warmColumn: new THREE.MeshStandardMaterial({
        map: warmFlute.map,
        bumpMap: warmFlute.bumpMap,
        bumpScale: 0.035,
        roughness: 0.64,
        metalness: 0.1
      }),
      coolColumn: new THREE.MeshStandardMaterial({
        map: coolFlute.map,
        bumpMap: coolFlute.bumpMap,
        bumpScale: 0.035,
        roughness: 0.46,
        metalness: 0.24
      }),
      twilightStone: new THREE.MeshStandardMaterial({
        color: '#2e3b59',
        roughness: 0.5,
        metalness: 0.28
      }),
      twilightSlate: new THREE.MeshStandardMaterial({
        color: '#192238',
        roughness: 0.42,
        metalness: 0.36
      }),
      brass: new THREE.MeshStandardMaterial({
        color: '#d4ae6a',
        roughness: 0.26,
        metalness: 0.86
      }),
      bronze: new THREE.MeshStandardMaterial({
        color: '#73583c',
        roughness: 0.36,
        metalness: 0.76
      }),
      iron: new THREE.MeshStandardMaterial({
        color: '#222630',
        roughness: 0.46,
        metalness: 0.78
      }),
      wood: new THREE.MeshStandardMaterial({
        map: woodTex.map,
        bumpMap: woodTex.bumpMap,
        bumpScale: 0.025,
        roughness: 0.68,
        metalness: 0.06
      }),
      soil: new THREE.MeshStandardMaterial({
        color: '#2d221c',
        roughness: 0.96,
        metalness: 0.0
      }),
      cypress: new THREE.MeshStandardMaterial({
        color: '#2c5442',
        roughness: 0.84,
        metalness: 0.04
      }),
      olive: new THREE.MeshStandardMaterial({
        color: '#4f6e52',
        roughness: 0.82,
        metalness: 0.04
      }),
      bark: new THREE.MeshStandardMaterial({
        color: '#513c2d',
        roughness: 0.9,
        metalness: 0.02
      }),
      blossomWarm: new THREE.MeshStandardMaterial({
        color: '#ffbf86',
        emissive: '#ff8a4c',
        emissiveIntensity: 0.72,
        roughness: 0.5
      }),
      lanternAmber: new THREE.MeshStandardMaterial({
        color: '#fff2d0',
        emissive: '#ffba5c',
        emissiveIntensity: 2.0,
        roughness: 0.2
      }),
      lanternCyan: new THREE.MeshStandardMaterial({
        color: '#dffaff',
        emissive: '#5ce6ff',
        emissiveIntensity: 1.85,
        roughness: 0.2
      }),
      nicheRecess: new THREE.MeshBasicMaterial({
        map: createNicheRecessTexture(),
        side: THREE.DoubleSide
      }),
      warmGlowSprite: createGlowSpriteTexture('rgba(255,232,175,0.92)', 'rgba(255,176,84,0.34)'),
      cyanGlowSprite: createGlowSpriteTexture('rgba(210,252,255,0.88)', 'rgba(92,226,255,0.30)')
    };
  }

  function createSkyDome() {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        time: { value: 0 }
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        varying vec3 vDir;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(vec3(i, 1.0));
          float b = hash(vec3(i + vec2(1.0, 0.0), 1.0));
          float c = hash(vec3(i + vec2(0.0, 1.0), 1.0));
          float d = hash(vec3(i + vec2(1.0, 1.0), 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, -1.0, 1.0);

          vec3 zenith = vec3(0.032, 0.056, 0.148);
          vec3 mid = vec3(0.108, 0.168, 0.335);
          vec3 duskBand = vec3(0.36, 0.28, 0.42);
          vec3 coral = vec3(0.92, 0.52, 0.36);
          vec3 amber = vec3(0.98, 0.72, 0.44);
          vec3 valley = vec3(0.045, 0.055, 0.11);

          vec3 col = mix(duskBand, mid, smoothstep(0.0, 0.26, max(h, 0.0)));
          col = mix(col, zenith, smoothstep(0.22, 0.84, max(h, 0.0)));
          col = mix(col, valley, smoothstep(0.0, -0.28, h));

          vec3 sunDir = normalize(vec3(-0.72, 0.08, 0.68));
          float sunDot = max(dot(d, sunDir), 0.0);
          float horizonGlow = exp(-abs(h - 0.025) * 9.5);
          col += coral * horizonGlow * (0.34 + 0.56 * pow(sunDot, 2.2));
          col += amber * exp(-abs(h - 0.01) * 18.0) * pow(sunDot, 4.5) * 0.65;

          float northGlow = max(dot(d, normalize(vec3(0.0, 0.12, -1.0))), 0.0);
          col += vec3(0.08, 0.32, 0.48) * exp(-abs(h - 0.08) * 7.5) * pow(northGlow, 2.0) * 0.35;

          if (h > 0.02 && h < 0.62) {
            vec2 uv = d.xz / (h + 0.24) * 1.45 + vec2(time * 0.008, -time * 0.005);
            float n = noise2(uv * 2.2) * 0.6 + noise2(uv * 4.8 + 4.3) * 0.4;
            float wisp = smoothstep(0.54, 0.82, n) * smoothstep(0.02, 0.14, h) * (1.0 - smoothstep(0.32, 0.62, h));
            vec3 cloudTint = mix(vec3(0.32, 0.36, 0.58), vec3(0.95, 0.64, 0.48), pow(sunDot, 1.8));
            col = mix(col, cloudTint, wisp * 0.32);
          }

          if (h > 0.07) {
            vec3 sp = d * 90.0;
            vec3 cell = floor(sp);
            vec3 local = fract(sp) - 0.5;
            float s = hash(cell);
            if (s > 0.974) {
              float dist = length(local);
              float star = smoothstep(0.18, 0.015, dist);
              float twinkle = 0.64 + 0.36 * sin(time * 2.2 + s * 83.0);
              vec3 tint = mix(vec3(0.78, 0.92, 1.0), vec3(1.0, 0.86, 0.70), fract(s * 37.3));
              col += tint * star * smoothstep(0.07, 0.36, h) * twinkle * 1.1;
            }
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(122, 48, 32), mat);
    return { mesh, mat };
  }

  function createDistantHorizon() {
    const group = new THREE.Group();

    const hillMatFar = new THREE.MeshBasicMaterial({ color: '#1b2038', side: THREE.DoubleSide });
    const hillMatNear = new THREE.MeshBasicMaterial({ color: '#14192d', side: THREE.DoubleSide });

    function buildRidge(radius, baseY, amp, freqA, freqB, seed, mat) {
      const segs = 128;
      const geo = new THREE.CylinderGeometry(radius, radius, 1, segs, 1, true);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        if (y > 0) {
          const ang = Math.atan2(z, x);
          const h = baseY +
            Math.sin(ang * freqA + seed) * amp * 0.55 +
            Math.cos(ang * freqB - seed * 1.7) * amp * 0.32 +
            Math.sin(ang * (freqA + freqB) + seed * 0.5) * amp * 0.18;
          pos.setY(i, h);
        } else {
          pos.setY(i, -18);
        }
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, mat);
    }

    group.add(buildRidge(84, 5.4, 5.8, 3, 7, 1.2, hillMatFar));
    group.add(buildRidge(68, 1.6, 3.6, 5, 11, 2.7, hillMatNear));

    const viaductMat = new THREE.MeshBasicMaterial({ color: '#212742' });
    const lampMat = new THREE.MeshBasicMaterial({ color: '#ffd088' });
    const windowMat = new THREE.MeshBasicMaterial({ color: '#ffbe6e' });

    function addViaductArc(startDeg, endDeg, radius, deckY, piers) {
      const spanGroup = new THREE.Group();
      const step = (endDeg - startDeg) / piers;
      for (let i = 0; i <= piers; i++) {
        const deg = startDeg + i * step;
        const a = THREE.MathUtils.degToRad(deg);
        const px = Math.sin(a) * radius;
        const pz = -Math.cos(a) * radius - 6.0;

        const pier = new THREE.Mesh(new THREE.BoxGeometry(1.15, 14.0, 1.4), viaductMat);
        pier.position.set(px, deckY - 7.0, pz);
        pier.rotation.y = -a;
        spanGroup.add(pier);

        if (i < piers) {
          const midDeg = deg + step * 0.5;
          const ma = THREE.MathUtils.degToRad(midDeg);
          const mx = Math.sin(ma) * radius;
          const mz = -Math.cos(ma) * radius - 6.0;
          const chord = 2 * radius * Math.sin(THREE.MathUtils.degToRad(step * 0.5));

          const deck = new THREE.Mesh(new THREE.BoxGeometry(chord + 0.5, 1.05, 1.55), viaductMat);
          deck.position.set(mx, deckY + 0.2, mz);
          deck.rotation.y = -ma;
          spanGroup.add(deck);

          const arch = new THREE.Mesh(
            new THREE.TorusGeometry(chord * 0.44, 0.36, 6, 12, Math.PI),
            viaductMat
          );
          arch.position.set(mx, deckY - 1.9, mz);
          arch.rotation.y = -ma;
          spanGroup.add(arch);

          if (i % 2 === 0) {
            const dot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), lampMat);
            dot.position.set(mx, deckY + 1.05, mz);
            spanGroup.add(dot);
          }
        }
      }
      group.add(spanGroup);
    }

    addViaductArc(-122, -52, 58, 1.6, 11);
    addViaductArc(52, 124, 62, 2.2, 11);

    const villageMat = new THREE.MeshBasicMaterial({ color: '#1b223a' });
    const roofMat = new THREE.MeshBasicMaterial({ color: '#242944' });
    const villageAngles = [132, 144, 156, -134, -148, -162, 34, -36];
    for (let vi = 0; vi < villageAngles.length; vi++) {
      const baseDeg = villageAngles[vi];
      for (let b = 0; b < 5; b++) {
        const deg = baseDeg + (b - 2) * 2.2;
        const rad = 54 + seededHash(vi * 19 + b * 7) * 9;
        const a = THREE.MathUtils.degToRad(deg);
        const bx = Math.sin(a) * rad;
        const bz = -Math.cos(a) * rad - 4.0;
        const bw = 2.0 + seededHash(vi * 31 + b * 11) * 2.2;
        const bh = 2.2 + seededHash(vi * 13 + b * 23) * 3.8;
        const by = -2.4 + bh * 0.5 + seededHash(vi * 5 + b * 17) * 1.8;

        const houseGroup = new THREE.Group();
        houseGroup.position.set(bx, by, bz);
        houseGroup.rotation.y = -a;

        const body = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw * 0.85), villageMat);
        houseGroup.add(body);

        const roofH = b === 2 && vi % 2 === 0 ? 2.0 : 1.15;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(bw * 0.72, roofH, 4), roofMat);
        roof.position.y = bh * 0.5 + roofH * 0.5;
        roof.rotation.y = Math.PI * 0.25;
        houseGroup.add(roof);

        if (seededHash(vi * 43 + b * 9) > 0.34) {
          const win = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.44), windowMat);
          win.position.set(0, bh * 0.12, bw * 0.435);
          houseGroup.add(win);
        }

        group.add(houseGroup);
      }
    }

    const mistGeo = new THREE.RingGeometry(20, 92, 64);
    const mistMat = new THREE.MeshBasicMaterial({
      color: '#11162a',
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide
    });
    const mist = new THREE.Mesh(mistGeo, mistMat);
    mist.rotation.x = -Math.PI * 0.5;
    mist.position.set(0, -6.5, -8.0);
    group.add(mist);

    return group;
  }

  function createTerracesAndFloors(mats) {
    const group = new THREE.Group();
    const cobble = createCobblestoneTextures();
    const marble = createMarbleTextures();
    const threshTex = createThresholdTexture();

    const mainFloorMat = new THREE.MeshStandardMaterial({
      map: cobble.map,
      bumpMap: cobble.bumpMap,
      bumpScale: 0.045,
      roughnessMap: cobble.roughnessMap,
      roughness: 0.74,
      metalness: 0.14
    });
    const mainGeo = createClippedDiscGeometry(MAIN_RADIUS, -SEAM_Z, true);
    const mainDisc = new THREE.Mesh(mainGeo, mainFloorMat);
    mainDisc.rotation.x = -Math.PI * 0.5;
    mainDisc.position.set(0, 0, 0);
    group.add(mainDisc);

    const avatarFloorMat = new THREE.MeshStandardMaterial({
      map: marble.map,
      bumpMap: marble.bumpMap,
      bumpScale: 0.03,
      roughnessMap: marble.roughnessMap,
      roughness: 0.54,
      metalness: 0.24
    });
    const avatarCutY = -(SEAM_Z - AVATAR_CENTER_Z);
    const avatarGeo = createClippedDiscGeometry(AVATAR_RADIUS, avatarCutY, false);
    const avatarDisc = new THREE.Mesh(avatarGeo, avatarFloorMat);
    avatarDisc.rotation.x = -Math.PI * 0.5;
    avatarDisc.position.set(0, 0, AVATAR_CENTER_Z);
    group.add(avatarDisc);

    const threshMat = new THREE.MeshStandardMaterial({
      map: threshTex.map,
      bumpMap: threshTex.bumpMap,
      bumpScale: 0.025,
      roughness: 0.58,
      metalness: 0.22
    });
    const threshDeck = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 2.2), threshMat);
    threshDeck.rotation.x = -Math.PI * 0.5;
    threshDeck.position.set(0, 0.005, SEAM_Z);
    group.add(threshDeck);

    const mainGlowMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        time: { value: 0 },
        pPos: { value: MAIN_PORTALS.map((p) => new THREE.Vector2(p.x, p.z)) },
        pCol: { value: MAIN_PORTALS.map((p) => hexToVec3(p.color)) }
      },
      vertexShader: `
        varying vec2 vXZ;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vXZ = wp.xz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform vec2 pPos[3];
        uniform vec3 pCol[3];
        varying vec2 vXZ;
        void main() {
          float r = length(vXZ);
          vec3 glow = vec3(0.0);
          float alpha = 0.0;

          float fRing = exp(-pow((r - 2.95) * 2.2, 2.0));
          float pulse = 0.85 + 0.15 * sin(time * 1.4);
          glow += vec3(1.0, 0.72, 0.36) * fRing * 0.28 * pulse;
          alpha += fRing * 0.22;

          for (int i = 0; i < 3; i++) {
            float d = length(vXZ - pPos[i]);
            float pool = exp(-d * 0.42);
            glow += pCol[i] * pool * 0.34;
            alpha += pool * 0.26;
          }

          float edgeFade = 1.0 - smoothstep(13.2, 14.5, r);
          gl_FragColor = vec4(glow * edgeFade, clamp(alpha * edgeFade, 0.0, 0.46));
        }
      `
    });
    const mainGlow = new THREE.Mesh(createClippedDiscGeometry(MAIN_RADIUS - 0.1, -SEAM_Z, true), mainGlowMat);
    mainGlow.rotation.x = -Math.PI * 0.5;
    mainGlow.position.set(0, 0.008, 0);
    group.add(mainGlow);

    const avatarGlowMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        time: { value: 0 },
        pPos: { value: AVATAR_PORTALS.map((p) => new THREE.Vector2(p.x, p.z)) },
        pCol: { value: AVATAR_PORTALS.map((p) => hexToVec3(p.color)) },
        center: { value: new THREE.Vector2(0, AVATAR_CENTER_Z) }
      },
      vertexShader: `
        varying vec2 vXZ;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vXZ = wp.xz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform vec2 pPos[4];
        uniform vec3 pCol[4];
        uniform vec2 center;
        varying vec2 vXZ;
        void main() {
          vec2 rel = vXZ - center;
          float r = length(rel);
          vec3 glow = vec3(0.0);
          float alpha = 0.0;

          float cRing = exp(-pow((r - 1.9) * 3.2, 2.0));
          float pulse = 0.8 + 0.2 * sin(time * 1.6);
          glow += vec3(0.38, 0.88, 1.0) * cRing * 0.24 * pulse;
          alpha += cRing * 0.18;

          for (int i = 0; i < 4; i++) {
            float d = length(vXZ - pPos[i]);
            float pool = exp(-d * 0.48);
            glow += pCol[i] * pool * 0.34;
            alpha += pool * 0.28;
          }

          float edgeFade = 1.0 - smoothstep(9.5, 10.7, r);
          gl_FragColor = vec4(glow * edgeFade, clamp(alpha * edgeFade, 0.0, 0.48));
        }
      `
    });
    const avatarGlow = new THREE.Mesh(
      createClippedDiscGeometry(AVATAR_RADIUS - 0.1, avatarCutY, false),
      avatarGlowMat
    );
    avatarGlow.rotation.x = -Math.PI * 0.5;
    avatarGlow.position.set(0, 0.009, AVATAR_CENTER_Z);
    group.add(avatarGlow);

    const guideMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        time: { value: 0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        varying vec2 vUv;
        void main() {
          float cx = abs(vUv.x - 0.5) * 2.0;
          float rail = smoothstep(0.95, 0.82, cx) * smoothstep(0.68, 0.78, cx);
          float chevronCoord = vUv.y * 14.0 + cx * 1.15 - time * 0.55;
          float chev = pow(max(0.0, 1.0 - abs(fract(chevronCoord) - 0.5) * 5.2), 2.0) * (1.0 - smoothstep(0.42, 0.72, cx));
          float endFade = smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(0.92, 1.0, vUv.y));
          vec3 col = vec3(0.86, 0.72, 0.42) * rail * 0.55 + vec3(0.42, 0.92, 1.0) * chev * 0.52;
          float a = (rail * 0.42 + chev * 0.42) * endFade;
          gl_FragColor = vec4(col, a);
        }
      `
    });
    const guidePlane = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 16.4), guideMat);
    guidePlane.rotation.x = -Math.PI * 0.5;
    guidePlane.position.set(0, 0.011, -11.9);
    group.add(guidePlane);

    const podiumMain1 = new THREE.Mesh(
      new THREE.CylinderGeometry(MAIN_RADIUS + 0.16, MAIN_RADIUS + 0.45, 0.55, 64),
      mats.travertine
    );
    podiumMain1.position.set(0, -0.31, 0);
    group.add(podiumMain1);

    const podiumMain2 = new THREE.Mesh(
      new THREE.CylinderGeometry(MAIN_RADIUS + 0.55, MAIN_RADIUS + 1.2, 2.3, 64),
      mats.travertineDark
    );
    podiumMain2.position.set(0, -1.7, 0);
    group.add(podiumMain2);

    const mainRimBrass = new THREE.Mesh(
      new THREE.TorusGeometry(MAIN_RADIUS + 0.14, 0.045, 10, 96),
      mats.brass
    );
    mainRimBrass.rotation.x = Math.PI * 0.5;
    mainRimBrass.position.set(0, -0.08, 0);
    group.add(mainRimBrass);

    const podiumAvatar1 = new THREE.Mesh(
      new THREE.CylinderGeometry(AVATAR_RADIUS + 0.16, AVATAR_RADIUS + 0.45, 0.55, 64),
      mats.twilightStone
    );
    podiumAvatar1.position.set(0, -0.31, AVATAR_CENTER_Z);
    group.add(podiumAvatar1);

    const podiumAvatar2 = new THREE.Mesh(
      new THREE.CylinderGeometry(AVATAR_RADIUS + 0.55, AVATAR_RADIUS + 1.15, 2.3, 64),
      mats.twilightSlate
    );
    podiumAvatar2.position.set(0, -1.7, AVATAR_CENTER_Z);
    group.add(podiumAvatar2);

    const avatarRimBrass = new THREE.Mesh(
      new THREE.TorusGeometry(AVATAR_RADIUS + 0.14, 0.045, 10, 96),
      mats.brass
    );
    avatarRimBrass.rotation.x = Math.PI * 0.5;
    avatarRimBrass.position.set(0, -0.08, AVATAR_CENTER_Z);
    group.add(avatarRimBrass);

    const promSub = new THREE.Mesh(new THREE.BoxGeometry(10.8, 2.6, 5.4), mats.travertineDark);
    promSub.position.set(0, -1.36, SEAM_Z);
    group.add(promSub);

    return { group, mainGlowMat, avatarGlowMat, guideMat };
  }

  function createFountain(mats) {
    const group = new THREE.Group();

    const baseStep = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.78, 0.2, 16), mats.travertine);
    baseStep.position.y = 0.1;
    group.add(baseStep);

    const outerBasin = new THREE.Mesh(new THREE.CylinderGeometry(2.44, 2.54, 0.42, 16), mats.travertine);
    outerBasin.position.y = 0.41;
    group.add(outerBasin);

    const basinWall = new THREE.Mesh(new THREE.CylinderGeometry(2.38, 2.38, 0.56, 32, 1, true), mats.travertine);
    basinWall.position.y = 0.52;
    group.add(basinWall);

    const coping = new THREE.Mesh(new THREE.TorusGeometry(2.32, 0.14, 12, 32), mats.travertine);
    coping.rotation.x = Math.PI * 0.5;
    coping.position.y = 0.72;
    group.add(coping);

    const brassTrim = new THREE.Mesh(new THREE.TorusGeometry(2.47, 0.028, 8, 48), mats.brass);
    brassTrim.rotation.x = Math.PI * 0.5;
    brassTrim.position.y = 0.62;
    group.add(brassTrim);

    const underLipGlow = new THREE.Mesh(
      new THREE.TorusGeometry(2.62, 0.022, 8, 48),
      new THREE.MeshBasicMaterial({ color: '#ffba66' })
    );
    underLipGlow.rotation.x = Math.PI * 0.5;
    underLipGlow.position.y = 0.21;
    group.add(underLipGlow);

    const innerFloor = new THREE.Mesh(
      new THREE.CircleGeometry(2.2, 32),
      new THREE.MeshStandardMaterial({ color: '#1b3848', roughness: 0.4, metalness: 0.2 })
    );
    innerFloor.rotation.x = -Math.PI * 0.5;
    innerFloor.position.y = 0.52;
    group.add(innerFloor);

    const waterMat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        time: { value: 0 }
      },
      vertexShader: `
        varying vec2 vPos;
        void main() {
          vPos = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        varying vec2 vPos;
        void main() {
          float r = length(vPos) / 2.22;
          float a = atan(vPos.y, vPos.x);
          float ripple1 = sin(r * 24.0 - time * 3.1) * 0.5 + 0.5;
          float ripple2 = sin(r * 15.0 + sin(a * 6.0 + time * 0.9) * 1.4 - time * 2.2) * 0.5 + 0.5;
          float caustic = pow(ripple1 * 0.6 + ripple2 * 0.4, 2.2);

          vec3 deepCol = vec3(0.08, 0.34, 0.46);
          vec3 aqua = vec3(0.26, 0.82, 0.92);
          vec3 gold = vec3(1.0, 0.78, 0.44);

          vec3 col = mix(deepCol, aqua, caustic * 0.78);
          col += gold * exp(-r * 2.4) * (0.45 + 0.25 * ripple1);
          col += vec3(0.65, 0.95, 1.0) * smoothstep(0.84, 0.98, r) * 0.32;
          gl_FragColor = vec4(col, 0.9);
        }
      `
    });
    const waterDisc = new THREE.Mesh(new THREE.CircleGeometry(2.22, 48), waterMat);
    waterDisc.rotation.x = -Math.PI * 0.5;
    waterDisc.position.y = 0.66;
    group.add(waterDisc);

    const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.72, 0.86, 16), mats.travertine);
    pedBase.position.y = 0.86;
    group.add(pedBase);

    const pedShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 0.96, 16), mats.warmColumn);
    pedShaft.position.y = 1.72;
    group.add(pedShaft);

    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.4, 0.26, 24), mats.travertine);
    bowl.position.y = 1.54;
    group.add(bowl);

    const bowlBrass = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.026, 8, 32), mats.brass);
    bowlBrass.rotation.x = Math.PI * 0.5;
    bowlBrass.position.y = 1.67;
    group.add(bowlBrass);

    const upperWater = new THREE.Mesh(new THREE.CircleGeometry(0.84, 24), waterMat);
    upperWater.rotation.x = -Math.PI * 0.5;
    upperWater.position.y = 1.66;
    group.add(upperWater);

    const waterVeilMat = new THREE.MeshBasicMaterial({
      color: '#9eeeff',
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const waterVeil = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 1.04, 0.98, 24, 1, true), waterVeilMat);
    waterVeil.position.y = 1.15;
    group.add(waterVeil);

    const pedCap = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.18, 16), mats.bronze);
    pedCap.position.y = 2.26;
    group.add(pedCap);

    const cradleRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 10, 28), mats.brass);
    cradleRing.rotation.x = Math.PI * 0.5;
    cradleRing.position.y = 2.4;
    group.add(cradleRing);

    const cradleGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.018, 8, 28),
      new THREE.MeshBasicMaterial({ color: "#ffd896" })
    );
    cradleGlow.rotation.x = Math.PI * 0.5;
    cradleGlow.position.y = 2.44;
    group.add(cradleGlow);

    const mistRings = [];
    for (let i = 0; i < 3; i++) {
      const mMat = new THREE.MeshBasicMaterial({
        color: i === 1 ? '#ffe0a6' : '#8ef2ff',
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.018, 6, 36), mMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = 0.8 + i * 0.45;
      group.add(ring);
      mistRings.push({ mesh: ring, mat: mMat, phase: i / 3 });
    }

    const armillary = new THREE.Group();
    armillary.position.y = 4.24;
    group.add(armillary);

    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.034, 12, 64), mats.brass);
    ringOuter.rotation.x = 0.35;
    armillary.add(ringOuter);

    const ringMid = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.028, 12, 56), mats.brass);
    ringMid.rotation.y = 0.7;
    ringMid.rotation.z = 0.45;
    armillary.add(ringMid);

    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.022, 10, 48), mats.bronze);
    ringInner.rotation.x = 1.15;
    ringInner.rotation.y = -0.5;
    armillary.add(ringInner);

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const pip = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), mats.brass);
      pip.position.set(Math.cos(a) * 0.96, Math.sin(a) * 0.96, 0);
      ringOuter.add(pip);
    }

    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#fff2cc',
      emissive: '#ffbe62',
      emissiveIntensity: 1.65,
      roughness: 0.14,
      metalness: 0.25
    });
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), crystalMat);
    armillary.add(crystal);

    const crystalHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mats.warmGlowSprite,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.75
      })
    );
    crystalHalo.scale.set(1.6, 1.6, 1);
    armillary.add(crystalHalo);

    const beadsGroup = new THREE.Group();
    armillary.add(beadsGroup);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.044, 8, 8),
        i % 2 === 0 ? mats.lanternAmber : mats.lanternCyan
      );
      bead.position.set(Math.cos(a) * 0.44, Math.sin(a * 2) * 0.16, Math.sin(a) * 0.44);
      beadsGroup.add(bead);
    }

    return {
      group,
      waterMat,
      waterVeil,
      mistRings,
      ringOuter,
      ringMid,
      ringInner,
      crystal,
      crystalHalo,
      beadsGroup
    };
  }

  function createBracketLantern(mats, isCyan) {
    const g = new THREE.Group();
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.36), mats.iron);
    arm.position.set(0, 0.16, 0.16);
    g.add(arm);

    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.32), mats.iron);
    brace.position.set(0, 0.04, 0.12);
    brace.rotation.x = 0.65;
    g.add(brace);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 6), mats.iron);
    cap.position.set(0, 0.12, 0.3);
    g.add(cap);

    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.085, 0.26, 6),
      isCyan ? mats.lanternCyan : mats.lanternAmber
    );
    glass.position.set(0, -0.05, 0.3);
    g.add(glass);

    const base = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.1, 6), mats.iron);
    base.rotation.x = Math.PI;
    base.position.set(0, -0.22, 0.3);
    g.add(base);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: isCyan ? mats.cyanGlowSprite : mats.warmGlowSprite,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.72
      })
    );
    halo.position.set(0, -0.05, 0.3);
    halo.scale.set(1.15, 1.15, 1);
    g.add(halo);

    return g;
  }

  function createMainPortalArchways(mats) {
    const group = new THREE.Group();

    for (let i = 0; i < MAIN_PORTALS.length; i++) {
      const p = MAIN_PORTALS[i];
      const arch = new THREE.Group();
      arch.position.set(p.x, 0, p.z);
      arch.rotation.y = THREE.MathUtils.degToRad(p.rotDeg);

      const accentMat = new THREE.MeshStandardMaterial({
        color: p.color,
        emissive: p.color,
        emissiveIntensity: 1.35,
        roughness: 0.25,
        metalness: 0.3
      });

      for (const side of [-1, 1]) {
        const px = side * 2.08;
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.42, 0.78), mats.travertine);
        plinth.position.set(px, 0.21, 0);
        arch.add(plinth);

        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.31, 3.05, 14), mats.warmColumn);
        shaft.position.set(px, 1.94, 0);
        arch.add(shaft);

        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.032, 8, 18), mats.brass);
        collar.rotation.x = Math.PI * 0.5;
        collar.position.set(px, 3.36, 0);
        arch.add(collar);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.28, 0.78), mats.travertine);
        cap.position.set(px, 3.58, 0);
        arch.add(cap);

        const lantern = createBracketLantern(mats, false);
        lantern.position.set(px, 2.75, 0.26);
        arch.add(lantern);
      }

      const archRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.08, 0.24, 10, 28, Math.PI),
        mats.travertine
      );
      archRing.position.set(0, 3.58, 0);
      archRing.scale.set(1, 0.48, 1.05);
      arch.add(archRing);

      const brassArch = new THREE.Mesh(
        new THREE.TorusGeometry(1.88, 0.036, 8, 28, Math.PI),
        mats.brass
      );
      brassArch.position.set(0, 3.58, 0.14);
      brassArch.scale.set(1, 0.48, 1);
      arch.add(brassArch);

      const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.58), mats.travertine);
      keystone.position.set(0, 4.62, 0);
      arch.add(keystone);

      const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), accentMat);
      jewel.position.set(0, 4.62, 0.3);
      arch.add(jewel);

      const pad = new THREE.Mesh(
        new THREE.RingGeometry(1.16, 1.32, 32),
        new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: 0.48, side: THREE.DoubleSide })
      );
      pad.rotation.x = -Math.PI * 0.5;
      pad.position.set(0, 0.012, 0);
      arch.add(pad);

      group.add(arch);
    }

    return group;
  }

  function createStreetlamp(mats, isCyan) {
    const g = new THREE.Group();

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.55, 8), mats.iron);
    base.position.y = 0.275;
    g.add(base);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 3.15, 10), mats.iron);
    pole.position.y = 2.08;
    g.add(pole);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 8, 16), mats.brass);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = 3.55;
    g.add(ring);

    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.26, 8), mats.brass);
    finial.position.y = 3.84;
    g.add(finial);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.68), mats.iron);
    arm.position.set(0, 3.55, 0.34);
    g.add(arm);

    const scroll = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.024, 8, 16, Math.PI * 0.8), mats.iron);
    scroll.rotation.y = Math.PI * 0.5;
    scroll.position.set(0, 3.34, 0.24);
    g.add(scroll);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 6), mats.iron);
    cap.position.set(0, 3.48, 0.64);
    g.add(cap);

    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.105, 0.34, 6),
      isCyan ? mats.lanternCyan : mats.lanternAmber
    );
    glass.position.set(0, 3.24, 0.64);
    g.add(glass);

    const bottom = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.12, 6), mats.iron);
    bottom.rotation.x = Math.PI;
    bottom.position.set(0, 3.02, 0.64);
    g.add(bottom);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: isCyan ? mats.cyanGlowSprite : mats.warmGlowSprite,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.78
      })
    );
    halo.position.set(0, 3.24, 0.64);
    halo.scale.set(1.65, 1.65, 1);
    g.add(halo);

    return g;
  }

  function createPlanterAndTrees(mats, seed) {
    const g = new THREE.Group();

    const box = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.56, 1.1), mats.travertine);
    box.position.y = 0.28;
    g.add(box);

    const lip = new THREE.Mesh(new THREE.BoxGeometry(3.36, 0.1, 1.24), mats.travertine);
    lip.position.y = 0.58;
    g.add(lip);

    const brassBand = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.04, 1.16), mats.brass);
    brassBand.position.y = 0.44;
    g.add(brassBand);

    const dirt = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.08, 0.88), mats.soil);
    dirt.position.y = 0.56;
    g.add(dirt);

    const cypressX = -0.82;
    const cTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 1.1, 8), mats.bark);
    cTrunk.position.set(cypressX, 1.05, 0);
    g.add(cTrunk);

    const tiers = [
      { y: 1.75, r: 0.56, h: 1.35 },
      { y: 2.55, r: 0.48, h: 1.35 },
      { y: 3.35, r: 0.36, h: 1.3 },
      { y: 4.15, r: 0.24, h: 1.15 }
    ];
    for (let t = 0; t < tiers.length; t++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(tiers[t].r, tiers[t].h, 9), mats.cypress);
      cone.position.set(cypressX, tiers[t].y, 0);
      cone.rotation.y = seed + t * 0.6;
      g.add(cone);
    }

    const oliveX = 0.72;
    const oTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 1.55, 8), mats.bark);
    oTrunk.position.set(oliveX, 1.28, 0);
    oTrunk.rotation.z = -0.1;
    g.add(oTrunk);

    const tufts = [
      { x: 0.72, y: 2.38, z: 0.0, r: 0.68 },
      { x: 0.25, y: 2.18, z: 0.22, r: 0.48 },
      { x: 1.15, y: 2.24, z: -0.18, r: 0.52 },
      { x: 0.76, y: 2.75, z: -0.1, r: 0.46 }
    ];
    for (let t = 0; t < tufts.length; t++) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(tufts[t].r, 1), mats.olive);
      puff.position.set(tufts[t].x, tufts[t].y, tufts[t].z);
      puff.scale.set(1.15, 0.82, 1.05);
      g.add(puff);
    }

    for (let b = 0; b < 7; b++) {
      const bx = -1.15 + (b / 6) * 2.3;
      const bz = (seededHash(seed * 19 + b * 7) - 0.5) * 0.46;
      const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), mats.olive);
      shrub.position.set(bx, 0.72, bz);
      g.add(shrub);

      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.068, 7, 7), mats.blossomWarm);
      bloom.position.set(bx + 0.06, 0.9, bz + 0.08);
      g.add(bloom);
    }

    return g;
  }

  function createCurvedBench(mats) {
    const g = new THREE.Group();

    for (const sx of [-0.95, 0, 0.95]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.44, 0.56), mats.travertine);
      leg.position.set(sx, 0.22, 0);
      g.add(leg);
    }

    for (let i = 0; i < 3; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.06, 0.16), mats.wood);
      slat.position.set(0, 0.47, -0.18 + i * 0.18);
      g.add(slat);
    }

    for (let i = 0; i < 2; i++) {
      const backSlat = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.13, 0.055), mats.wood);
      backSlat.position.set(0, 0.68 + i * 0.17, -0.32 - i * 0.04);
      backSlat.rotation.x = -0.22;
      g.add(backSlat);
    }

    for (const sx of [-1.14, 1.14]) {
      const armPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.44, 8), mats.iron);
      armPost.position.set(sx, 0.68, -0.28);
      armPost.rotation.x = -0.2;
      g.add(armPost);

      const armRest = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.54), mats.iron);
      armRest.position.set(sx, 0.66, -0.04);
      g.add(armRest);
    }

    return g;
  }

  function createStringLightArc(startPos, endPos, sag, bulbCount, mats) {
    const g = new THREE.Group();
    const pts = [];
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = new THREE.Vector3().lerpVectors(startPos, endPos, t);
      p.y -= Math.sin(t * Math.PI) * sag;
      pts.push(p);
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.012, 5, false), mats.iron);
    g.add(wire);

    const bulbGeo = new THREE.SphereGeometry(0.055, 8, 8);
    for (let b = 1; b <= bulbCount; b++) {
      const t = b / (bulbCount + 1);
      const bp = curve.getPoint(t);
      const bulb = new THREE.Mesh(bulbGeo, mats.lanternAmber);
      bulb.position.copy(bp);
      bulb.position.y -= 0.06;
      g.add(bulb);

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: mats.warmGlowSprite,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: 0.45
        })
      );
      halo.position.copy(bulb.position);
      halo.scale.set(0.46, 0.46, 1);
      g.add(halo);
    }
    return g;
  }

  function createBalustradeArc(startDeg, endDeg, radius, cx, cz, stoneMat, brassMat) {
    const g = new THREE.Group();
    const steps = Math.max(6, Math.round(Math.abs(endDeg - startDeg) / 5));
    const stepDeg = (endDeg - startDeg) / steps;

    for (let i = 0; i < steps; i++) {
      const d0 = startDeg + i * stepDeg;
      const d1 = d0 + stepDeg;
      const midDeg = (d0 + d1) * 0.5;
      const p = polarPoint(midDeg, radius, cx, cz);
      const chord = 2 * radius * Math.sin(THREE.MathUtils.degToRad(Math.abs(stepDeg) * 0.5));
      const rotY = -THREE.MathUtils.degToRad(midDeg);

      const base = new THREE.Mesh(new THREE.BoxGeometry(chord + 0.04, 0.22, 0.34), stoneMat);
      base.position.set(p.x, 0.11, p.z);
      base.rotation.y = rotY;
      g.add(base);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(chord + 0.05, 0.12, 0.38), stoneMat);
      rail.position.set(p.x, 0.92, p.z);
      rail.rotation.y = rotY;
      g.add(rail);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(chord + 0.04, 0.025, 0.4), brassMat);
      trim.position.set(p.x, 0.85, p.z);
      trim.rotation.y = rotY;
      g.add(trim);

      const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.66, 8), stoneMat);
      baluster.position.set(p.x, 0.54, p.z);
      g.add(baluster);
    }
    return g;
  }

  function createMainPlazaFurnishings(mats) {
    const group = new THREE.Group();

    const bays = [
      { start: 23, end: 77, mid: 50, cols: [25, 42, 58, 75], lamps: [33, 67] },
      { start: 103, end: 167, mid: 135, cols: [105, 125, 145, 165], lamps: [115, 155] },
      { start: -167, end: -103, mid: -135, cols: [-165, -145, -125, -105], lamps: [-155, -115] },
      { start: -77, end: -23, mid: -50, cols: [-75, -58, -42, -25], lamps: [-67, -33] }
    ];

    for (let bi = 0; bi < bays.length; bi++) {
      const bay = bays[bi];
      group.add(createBalustradeArc(bay.start, bay.end, 14.3, 0, 0, mats.travertine, mats.brass));

      const colTops = [];
      for (let ci = 0; ci < bay.cols.length; ci++) {
        const deg = bay.cols[ci];
        const p = polarPoint(deg, 14.15, 0, 0);
        const col = new THREE.Group();
        col.position.set(p.x, 0, p.z);

        const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.68), mats.travertine);
        base.position.y = 0.23;
        col.add(base);

        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.85, 14), mats.warmColumn);
        shaft.position.y = 2.38;
        col.add(shaft);

        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.03, 8, 16), mats.brass);
        collar.rotation.x = Math.PI * 0.5;
        collar.position.y = 4.25;
        col.add(collar);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.24, 0.66), mats.travertine);
        cap.position.y = 4.42;
        col.add(cap);

        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), mats.brass);
        orb.position.y = 4.66;
        col.add(orb);

        group.add(col);
        colTops.push(new THREE.Vector3(p.x, 4.3, p.z));
      }

      for (let ci = 0; ci < colTops.length - 1; ci++) {
        group.add(createStringLightArc(colTops[ci], colTops[ci + 1], 0.55, 7, mats));
      }

      for (let li = 0; li < bay.lamps.length; li++) {
        const deg = bay.lamps[li];
        const p = polarPoint(deg, 13.95, 0, 0);
        const lamp = createStreetlamp(mats, false);
        lamp.position.set(p.x, 0, p.z);
        lamp.lookAt(0, 0, 0);
        group.add(lamp);
      }

      const planterPos = polarPoint(bay.mid, 13.95, 0, 0);
      const planter = createPlanterAndTrees(mats, bi * 17 + 3);
      planter.position.set(planterPos.x, 0, planterPos.z);
      planter.lookAt(0, 0, 0);
      group.add(planter);

      const benchPos = polarPoint(bay.mid, 12.55, 0, 0);
      const bench = createCurvedBench(mats);
      bench.position.set(benchPos.x, 0, benchPos.z);
      bench.lookAt(0, 0, 0);
      group.add(bench);
    }

    const portalCurbArcs = [
      { start: 78, end: 102 },
      { start: -102, end: -78 },
      { start: 168, end: 192 }
    ];
    for (let i = 0; i < portalCurbArcs.length; i++) {
      const a = portalCurbArcs[i];
      const steps = 6;
      const stepDeg = (a.end - a.start) / steps;
      for (let s = 0; s < steps; s++) {
        const mid = a.start + (s + 0.5) * stepDeg;
        const p = polarPoint(mid, 14.42, 0, 0);
        const chord = 2 * 14.42 * Math.sin(THREE.MathUtils.degToRad(stepDeg * 0.5));
        const curb = new THREE.Mesh(new THREE.BoxGeometry(chord + 0.05, 0.16, 0.34), mats.travertine);
        curb.position.set(p.x, 0.08, p.z);
        curb.rotation.y = -THREE.MathUtils.degToRad(mid);
        group.add(curb);
      }
    }

    return group;
  }

  function createNorthPromenade(mats) {
    const group = new THREE.Group();

    for (const side of [-1, 1]) {
      const wingX = side * 5.6;
      const wingWall = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.96, 0.44), mats.travertine);
      wingWall.position.set(wingX, 0.48, SEAM_Z);
      group.add(wingWall);

      const wingCap = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.12, 0.54), mats.travertine);
      wingCap.position.set(wingX, 0.98, SEAM_Z);
      group.add(wingCap);

      for (const cz of [-12.38, -13.22]) {
        const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.5, 0.76), mats.travertine);
        colBase.position.set(side * 4.98, 0.25, cz);
        group.add(colBase);

        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.31, 3.48, 16), mats.warmColumn);
        shaft.position.set(side * 4.98, 2.24, cz);
        group.add(shaft);

        const brassRing = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.034, 8, 20), mats.brass);
        brassRing.rotation.x = Math.PI * 0.5;
        brassRing.position.set(side * 4.98, 3.94, cz);
        group.add(brassRing);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.28, 0.84), mats.travertine);
        cap.position.set(side * 4.98, 4.12, cz);
        group.add(cap);
      }

      const hangLantern = createBracketLantern(mats, true);
      hangLantern.position.set(side * 4.6, 3.25, SEAM_Z);
      hangLantern.rotation.y = side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
      group.add(hangLantern);
    }

    const beamLower = new THREE.Mesh(new THREE.BoxGeometry(11.1, 0.34, 1.56), mats.travertine);
    beamLower.position.set(0, 4.3, SEAM_Z);
    group.add(beamLower);

    const beamCore = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.96, 1.38), mats.twilightSlate);
    beamCore.position.set(0, 4.94, SEAM_Z);
    group.add(beamCore);

    const beamTop = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.26, 1.72), mats.travertine);
    beamTop.position.set(0, 5.52, SEAM_Z);
    group.add(beamTop);

    const brassTrimBottom = new THREE.Mesh(new THREE.BoxGeometry(11.16, 0.055, 1.6), mats.brass);
    brassTrimBottom.position.set(0, 4.47, SEAM_Z);
    group.add(brassTrimBottom);

    const brassTrimTop = new THREE.Mesh(new THREE.BoxGeometry(11.44, 0.055, 1.74), mats.brass);
    brassTrimTop.position.set(0, 5.39, SEAM_Z);
    group.add(brassTrimTop);

    for (const sx of [-5.0, 5.0]) {
      const fin = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mats.brass);
      fin.position.set(sx, 5.84, SEAM_Z);
      group.add(fin);
    }

    const frontSignMat = new THREE.MeshBasicMaterial({ map: createArchSignTexture('A V A T A R S', '#6cecff') });
    const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.0), frontSignMat);
    frontSign.position.set(0, 4.94, SEAM_Z + 0.72);
    group.add(frontSign);

    const backSignMat = new THREE.MeshBasicMaterial({ map: createArchSignTexture('T O W N   S Q U A R E', '#ffc470') });
    const backSign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.0), backSignMat);
    backSign.position.set(0, 4.94, SEAM_Z - 0.72);
    backSign.rotation.y = Math.PI;
    group.add(backSign);

    return group;
  }

  function createAvatarQuarter(mats) {
    const group = new THREE.Group();

    const balArcs = [
      { start: 18, end: 27 },
      { start: 63, end: 81 },
      { start: 95, end: 145 },
      { start: -145, end: -116 },
      { start: -27, end: -18 }
    ];
    for (let i = 0; i < balArcs.length; i++) {
      group.add(createBalustradeArc(
        balArcs[i].start,
        balArcs[i].end,
        10.5,
        0,
        AVATAR_CENTER_Z,
        mats.twilightStone,
        mats.brass
      ));
    }

    const colAngles = [-142, -122, -74, -22, 22, 68, 108, 142];
    for (let i = 0; i < colAngles.length; i++) {
      const deg = colAngles[i];
      const p = polarPoint(deg, 10.4, 0, AVATAR_CENTER_Z);
      const col = new THREE.Group();
      col.position.set(p.x, 0, p.z);

      const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.62), mats.twilightStone);
      base.position.y = 0.22;
      col.add(base);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.25, 4.1, 14), mats.coolColumn);
      shaft.position.y = 2.48;
      col.add(shaft);

      const brass = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 8, 16), mats.brass);
      brass.rotation.x = Math.PI * 0.5;
      brass.position.y = 4.52;
      col.add(brass);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.62), mats.twilightStone);
      cap.position.y = 4.68;
      col.add(cap);

      const beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        i % 2 === 0 ? mats.lanternCyan : mats.lanternAmber
      );
      beacon.position.y = 5.0;
      col.add(beacon);

      const ribCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 4.78, 0),
        new THREE.Vector3(-Math.sin(THREE.MathUtils.degToRad(deg)) * 2.2, 6.7, Math.cos(THREE.MathUtils.degToRad(deg)) * 2.2),
        new THREE.Vector3(-Math.sin(THREE.MathUtils.degToRad(deg)) * 4.8, 7.6, Math.cos(THREE.MathUtils.degToRad(deg)) * 4.8)
      );
      const rib = new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 12, 0.042, 6, false), mats.brass);
      col.add(rib);

      group.add(col);
    }

    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.05, 8, 64), mats.brass);
    crownRing.rotation.x = Math.PI * 0.5;
    crownRing.position.set(0, 7.6, AVATAR_CENTER_Z);
    group.add(crownRing);

    const lampAngles = [-132, -62, 62, 132];
    for (let i = 0; i < lampAngles.length; i++) {
      const p = polarPoint(lampAngles[i], 10.15, 0, AVATAR_CENTER_Z);
      const lamp = createStreetlamp(mats, i % 2 === 0);
      lamp.position.set(p.x, 0, p.z);
      lamp.lookAt(0, 0, AVATAR_CENTER_Z);
      group.add(lamp);
    }

    for (let i = 0; i < AVATAR_PORTALS.length; i++) {
      const p = AVATAR_PORTALS[i];
      const frame = new THREE.Group();
      frame.position.set(p.x, 0, p.z);
      frame.rotation.y = THREE.MathUtils.degToRad(p.rotDeg);

      const glowMat = new THREE.MeshStandardMaterial({
        color: p.color,
        emissive: p.color,
        emissiveIntensity: 1.4,
        roughness: 0.25
      });

      for (const side of [-1, 1]) {
        const px = side * 1.88;
        const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.45, 10), mats.coolColumn);
        bollard.position.set(px, 0.725, 0);
        frame.add(bollard);

        const cap = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.024, 8, 16), mats.brass);
        cap.rotation.x = Math.PI * 0.5;
        cap.position.set(px, 1.44, 0);
        frame.add(cap);

        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), glowMat);
        crystal.position.set(px, 1.62, 0);
        frame.add(crystal);
      }

      const pad = new THREE.Mesh(
        new THREE.RingGeometry(1.12, 1.28, 32),
        new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
      );
      pad.rotation.x = -Math.PI * 0.5;
      pad.position.set(0, 0.012, 0);
      frame.add(pad);

      group.add(frame);
    }

    const nicheAngles = [88, -73];
    const archBackGeo = createArchBackGeometry(1.94, 2.52, 0.74);
    for (let i = 0; i < nicheAngles.length; i++) {
      const deg = nicheAngles[i];
      const p = polarPoint(deg, 10.28, 0, AVATAR_CENTER_Z);
      const niche = new THREE.Group();
      niche.position.set(p.x, 0, p.z);
      niche.rotation.y = -THREE.MathUtils.degToRad(deg);

      for (const side of [-1, 1]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(0.34, 2.54, 0.44), mats.twilightStone);
        pier.position.set(side * 1.12, 1.27, 0);
        niche.add(pier);

        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.48, 0.06), mats.brass);
        trim.position.set(side * 0.96, 1.27, 0.18);
        niche.add(trim);
      }

      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(1.12, 0.18, 10, 28, Math.PI),
        mats.twilightStone
      );
      arch.position.set(0, 2.52, 0);
      arch.scale.set(1, 0.72, 1.1);
      niche.add(arch);

      const brassInner = new THREE.Mesh(
        new THREE.TorusGeometry(0.96, 0.028, 8, 28, Math.PI),
        mats.brass
      );
      brassInner.position.set(0, 2.52, 0.16);
      brassInner.scale.set(1, 0.74, 1);
      niche.add(brassInner);

      const back = new THREE.Mesh(archBackGeo, mats.nicheRecess);
      back.position.set(0, 0.02, -0.1);
      niche.add(back);

      const sill = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.18, 0.56), mats.twilightStone);
      sill.position.set(0, 0.09, 0.04);
      niche.add(sill);

      const sconcePed = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.36, 12), mats.twilightSlate);
      sconcePed.position.set(0, 0.34, 0.06);
      niche.add(sconcePed);

      const sconceRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.02, 8, 20), mats.brass);
      sconceRing.rotation.x = Math.PI * 0.5;
      sconceRing.position.set(0, 0.52, 0.06);
      niche.add(sconceRing);

      const sconceOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mats.lanternCyan);
      sconceOrb.position.set(0, 0.78, 0.06);
      niche.add(sconceOrb);

      const sconceHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: mats.cyanGlowSprite,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: 0.58
        })
      );
      sconceHalo.position.set(0, 0.78, 0.08);
      sconceHalo.scale.set(0.95, 0.95, 1);
      niche.add(sconceHalo);

      group.add(niche);
    }

    const mirrorGroup = new THREE.Group();
    mirrorGroup.position.set(MIRROR_POS.x, 0, MIRROR_POS.z);
    mirrorGroup.rotation.y = THREE.MathUtils.degToRad(-52);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.09, 0.68), mats.twilightStone);
    plinth.position.set(0, 0.045, -0.04);
    mirrorGroup.add(plinth);

    const plinthBrass = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.024, 0.72), mats.brass);
    plinthBrass.position.set(0, 0.095, -0.04);
    mirrorGroup.add(plinthBrass);

    const backdrop = new THREE.Mesh(new THREE.BoxGeometry(2.26, 2.54, 0.14), mats.twilightSlate);
    backdrop.position.set(0, 1.32, -0.18);
    mirrorGroup.add(backdrop);

    for (const side of [-1, 1]) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.54, 0.1), mats.brass);
      trim.position.set(side * 1.15, 1.32, -0.14);
      mirrorGroup.add(trim);

      const accentStrip = new THREE.Mesh(new THREE.BoxGeometry(0.025, 2.38, 0.025), mats.lanternCyan);
      accentStrip.position.set(side * 1.11, 1.32, -0.08);
      mirrorGroup.add(accentStrip);
    }

    const topCap = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.08, 0.22), mats.brass);
    topCap.position.set(0, 2.6, -0.14);
    mirrorGroup.add(topCap);

    const labelMat = new THREE.MeshBasicMaterial({ map: createMirrorLabelTexture() });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.27), labelMat);
    label.position.set(0, 2.82, 0.01);
    mirrorGroup.add(label);

    group.add(mirrorGroup);

    return group;
  }

  function createFireflies(mats) {
    const count = 240;
    const pos = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const warm = new THREE.Color('#ffd084');
    const gold = new THREE.Color('#ffaa60');
    const cyan = new THREE.Color('#7ef4ff');

    for (let i = 0; i < count; i++) {
      const inAvatar = i >= 155;
      const a = seededHash(i * 17.3) * Math.PI * 2;
      if (inAvatar) {
        const r = 1.8 + seededHash(i * 29.1) * 9.5;
        pos[i * 3] = Math.cos(a) * r;
        pos[i * 3 + 1] = 0.6 + seededHash(i * 41.7) * 6.8;
        pos[i * 3 + 2] = AVATAR_CENTER_Z + Math.sin(a) * r;
        const c = i % 3 === 0 ? warm : cyan;
        cols[i * 3] = c.r;
        cols[i * 3 + 1] = c.g;
        cols[i * 3 + 2] = c.b;
      } else {
        const r = 2.6 + seededHash(i * 23.7) * 12.2;
        pos[i * 3] = Math.cos(a) * r;
        pos[i * 3 + 1] = 0.6 + seededHash(i * 37.9) * 6.8;
        pos[i * 3 + 2] = Math.sin(a) * r;
        const c = i % 4 === 0 ? gold : i % 7 === 0 ? cyan : warm;
        cols[i * 3] = c.r;
        cols[i * 3 + 1] = c.g;
        cols[i * 3 + 2] = c.b;
      }
      phases[i] = seededHash(i * 53.3) * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));

    const points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 0.14,
        map: mats.warmGlowSprite,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );

    return { points, phases };
  }

  function constrainWalkPoint(to, out) {
    let nx = to.x;
    let nz = to.z;

    const inMain = nx * nx + nz * nz <= WALK_MAIN_RADIUS * WALK_MAIN_RADIUS;
    const inProm = Math.abs(nx) <= PROM_HALF_W && nz >= PROM_Z_MIN && nz <= PROM_Z_MAX;
    const dzA = nz - AVATAR_CENTER_Z;
    const inAvatar = nx * nx + dzA * dzA <= WALK_AVATAR_RADIUS * WALK_AVATAR_RADIUS;

    if (!inMain && !inProm && !inAvatar) {
      const lenMain = Math.hypot(nx, nz) || 1;
      const p1x = (nx / lenMain) * WALK_MAIN_RADIUS;
      const p1z = (nz / lenMain) * WALK_MAIN_RADIUS;
      const d1 = (nx - p1x) * (nx - p1x) + (nz - p1z) * (nz - p1z);

      const p2x = clamp(nx, -PROM_HALF_W, PROM_HALF_W);
      const p2z = clamp(nz, PROM_Z_MIN, PROM_Z_MAX);
      const d2 = (nx - p2x) * (nx - p2x) + (nz - p2z) * (nz - p2z);

      const lenAv = Math.hypot(nx, dzA) || 1;
      const p3x = (nx / lenAv) * WALK_AVATAR_RADIUS;
      const p3z = AVATAR_CENTER_Z + (dzA / lenAv) * WALK_AVATAR_RADIUS;
      const d3 = (nx - p3x) * (nx - p3x) + (nz - p3z) * (nz - p3z);

      if (d1 <= d2 && d1 <= d3) {
        nx = p1x;
        nz = p1z;
      } else if (d2 <= d1 && d2 <= d3) {
        nx = p2x;
        nz = p2z;
      } else {
        nx = p3x;
        nz = p3z;
      }
    }

    const rFountain = Math.hypot(nx, nz);
    if (rFountain < FOUNTAIN_COLLIDE_R) {
      if (rFountain < 0.0001) {
        nx = 0;
        nz = FOUNTAIN_COLLIDE_R;
      } else {
        nx = (nx / rFountain) * FOUNTAIN_COLLIDE_R;
        nz = (nz / rFountain) * FOUNTAIN_COLLIDE_R;
      }
    }

    const ny = Math.max(0, Number.isFinite(to.y) ? to.y : 0);
    return out.set(nx, ny, nz);
  }

  function validatePortalPlacement(pt) {
    if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y) || !Number.isFinite(pt.z)) {
      return false;
    }
    const x = pt.x;
    const y = pt.y;
    const z = pt.z;
    if (Math.abs(y) >= 0.5) return false;

    const inMain = Math.hypot(x, z) <= 12.6;
    const inProm = Math.abs(x) <= 3.6 && z >= PROM_Z_MIN && z <= PROM_Z_MAX;
    const inAvatar = Math.hypot(x, z - AVATAR_CENTER_Z) <= 8.8;
    if (!inMain && !inProm && !inAvatar) return false;

    if (Math.hypot(x, z) < 3.9) return false;
    if (Math.hypot(x - MAIN_SPAWN.x, z - MAIN_SPAWN.z) < 2.3) return false;
    if (Math.hypot(x - AVATAR_SPAWN.x, z - AVATAR_SPAWN.z) < 2.3) return false;
    if (Math.hypot(x - MIRROR_POS.x, z - MIRROR_POS.z) < 2.2) return false;

    for (let i = 0; i < ALL_STATIC_PORTALS.length; i++) {
      const sp = ALL_STATIC_PORTALS[i];
      if (Math.hypot(sp.x - x, sp.z - z) < 2.2) return false;
    }
    return true;
  }

  function applyHashSpawn(sceneEl) {
    if (window.location.hash !== '#avatars') return;
    const rig = sceneEl.querySelector('#rig');
    if (!rig) return;
    rig.setAttribute('position', `${AVATAR_SPAWN.x} 0 ${AVATAR_SPAWN.z}`);
    rig.setAttribute('rotation', '0 0 0');
    if (rig.object3D) {
      rig.object3D.position.set(AVATAR_SPAWN.x, 0, AVATAR_SPAWN.z);
      rig.object3D.rotation.set(0, 0, 0);
      rig.object3D.updateMatrixWorld(true);
    }
    const cam = rig.querySelector('#camera');
    const look = cam && cam.components && cam.components['look-controls'];
    if (look) {
      if (look.yawObject) look.yawObject.rotation.y = 0;
      if (look.pitchObject) look.pitchObject.rotation.x = 0;
    }
  }

  AFRAME.registerComponent('town-square-world', {
    init() {
      const root = this.el.object3D;
      const mats = createMaterialLibrary();

      this.sky = createSkyDome();
      this.terraces = createTerracesAndFloors(mats);
      this.fountain = createFountain(mats);
      this.fireflies = createFireflies(mats);

      root.add(this.sky.mesh);
      root.add(createDistantHorizon());
      root.add(this.terraces.group);
      root.add(this.fountain.group);
      root.add(createMainPortalArchways(mats));
      root.add(createMainPlazaFurnishings(mats));
      root.add(createNorthPromenade(mats));
      root.add(createAvatarQuarter(mats));
      root.add(this.fireflies.points);

      const sceneEl = this.el.sceneEl;
      const constrainOut = new THREE.Vector3();

      const hookControls = () => {
        const rig = sceneEl.querySelector('#rig');
        if (!rig) return;
        const bindConstrain = () => {
          const ctrl = rig.components && rig.components['aw-controls'];
          if (!ctrl) return false;
          ctrl.constrain = (_from, to) => constrainWalkPoint(to, constrainOut);
          return true;
        };
        if (!bindConstrain()) {
          rig.addEventListener('componentinitialized', (ev) => {
            if (ev.detail && ev.detail.name === 'aw-controls') bindConstrain();
          });
        }
      };

      const hookPortals = () => {
        const portals = sceneEl.components && sceneEl.components['aw-portals'];
        if (!portals) return;
        portals.validate = validatePortalPlacement;
      };

      const onReady = () => {
        hookControls();
        hookPortals();
        applyHashSpawn(sceneEl);
      };

      hookControls();
      hookPortals();
      applyHashSpawn(sceneEl);

      if (sceneEl.hasLoaded) {
        onReady();
      } else {
        sceneEl.addEventListener('loaded', onReady, { once: true });
      }

      this._onHashChange = () => applyHashSpawn(sceneEl);
      window.addEventListener('hashchange', this._onHashChange);
    },

    remove() {
      if (this._onHashChange) {
        window.removeEventListener('hashchange', this._onHashChange);
        this._onHashChange = null;
      }
    },

    tick(t, dt) {
      const sec = t * 0.001;
      const step = Math.min(dt, 100) * 0.001;

      if (this.sky) {
        this.sky.mat.uniforms.time.value = sec;
      }
      if (this.terraces) {
        this.terraces.mainGlowMat.uniforms.time.value = sec;
        this.terraces.avatarGlowMat.uniforms.time.value = sec;
        this.terraces.guideMat.uniforms.time.value = sec;
      }
      if (this.fountain) {
        this.fountain.waterMat.uniforms.time.value = sec;
        this.fountain.ringOuter.rotation.y = sec * 0.24;
        this.fountain.ringMid.rotation.x = 0.5 + sec * 0.34;
        this.fountain.ringMid.rotation.z = -sec * 0.2;
        this.fountain.ringInner.rotation.y = -sec * 0.48;
        this.fountain.ringInner.rotation.z = sec * 0.3;
        this.fountain.crystal.rotation.y = sec * 0.72;
        this.fountain.crystal.rotation.x = Math.sin(sec * 0.8) * 0.22;
        this.fountain.beadsGroup.rotation.y = -sec * 0.52;
        const haloScale = 1.55 + Math.sin(sec * 2.1) * 0.14;
        this.fountain.crystalHalo.scale.set(haloScale, haloScale, 1);

        for (let i = 0; i < this.fountain.mistRings.length; i++) {
          const mr = this.fountain.mistRings[i];
          const p = (sec * 0.32 + mr.phase) % 1;
          mr.mesh.position.y = 0.72 + p * 1.45;
          const sc = 0.8 + p * 0.9;
          mr.mesh.scale.set(sc, sc, 1);
          mr.mat.opacity = Math.sin(p * Math.PI) * 0.34;
        }
      }
      if (this.fireflies) {
        const attr = this.fireflies.points.geometry.attributes.position;
        const phases = this.fireflies.phases;
        for (let i = 0; i < attr.count; i++) {
          let y = attr.getY(i) + step * (0.12 + (i % 5) * 0.025);
          if (y > 7.4) y = 0.6;
          attr.setY(i, y);
          attr.setX(i, attr.getX(i) + Math.sin(sec * 0.65 + phases[i]) * step * 0.06);
        }
        attr.needsUpdate = true;
      }
    }
  });
})();
