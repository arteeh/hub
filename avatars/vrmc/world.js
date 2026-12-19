(function () {
  const THREE = AFRAME.THREE;
  const ROOM_W = 12.8;
  const Z_MIN = -6.8;
  const Z_MAX = 7.4;
  const ROOM_D = Z_MAX - Z_MIN;
  const Z_CENTER = (Z_MIN + Z_MAX) * 0.5;
  const WALL_H = 5.0;
  const SUN_DIR = [11, 7.5, 4.5];

  function seededHash(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function createHinokiTextures(G) {
    const size = 1024;
    const albedoC = document.createElement('canvas');
    const bumpC = document.createElement('canvas');
    const roughC = document.createElement('canvas');
    albedoC.width = bumpC.width = roughC.width = size;
    albedoC.height = bumpC.height = roughC.height = size;

    const aCtx = albedoC.getContext('2d');
    const bCtx = bumpC.getContext('2d');
    const rCtx = roughC.getContext('2d');

    aCtx.fillStyle = '#a87849';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#929292';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#787878';
    rCtx.fillRect(0, 0, size, size);

    const planks = 12;
    const pw = size / planks;
    for (let i = 0; i < planks; i++) {
      const x = i * pw;
      const v = seededHash(i * 19.3 + 5.1);
      const tone = Math.round((v - 0.5) * 28);
      const r = Math.min(255, Math.max(0, 174 + tone));
      const g = Math.min(255, Math.max(0, 125 + Math.round(tone * 0.85)));
      const b = Math.min(255, Math.max(0, 76 + Math.round(tone * 0.6)));

      const pGrad = aCtx.createLinearGradient(x, 0, x + pw, 0);
      pGrad.addColorStop(0, `rgb(${r - 12},${g - 10},${b - 8})`);
      pGrad.addColorStop(0.5, `rgb(${r},${g},${b})`);
      pGrad.addColorStop(1, `rgb(${r - 10},${g - 8},${b - 6})`);
      aCtx.fillStyle = pGrad;
      aCtx.fillRect(x, 0, pw - 2, size);

      const rv = 102 + Math.round((v - 0.5) * 40);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(x, 0, pw - 2, size);

      const bTone = 148 + Math.round((v - 0.5) * 18);
      bCtx.fillStyle = `rgb(${bTone},${bTone},${bTone})`;
      bCtx.fillRect(x + 2, 0, pw - 5, size);

      for (let s = 0; s < 22; s++) {
        const offset = (s / 22) * (pw - 8) + 4;
        const dark = s % 2 === 0;
        aCtx.strokeStyle = dark ? 'rgba(92, 54, 24, 0.16)' : 'rgba(235, 198, 148, 0.11)';
        aCtx.lineWidth = 1.2 + (s % 3) * 0.6;
        aCtx.beginPath();
        for (let y = 0; y <= size; y += 32) {
          const wave = Math.sin(y * 0.012 + i * 2.1 + s * 0.5) * 3.2;
          if (y === 0) aCtx.moveTo(x + offset + wave, y);
          else aCtx.lineTo(x + offset + wave, y);
        }
        aCtx.stroke();

        bCtx.strokeStyle = dark ? 'rgba(95, 95, 95, 0.28)' : 'rgba(195, 195, 195, 0.24)';
        bCtx.lineWidth = 1.4;
        bCtx.beginPath();
        for (let y = 0; y <= size; y += 32) {
          const wave = Math.sin(y * 0.012 + i * 2.1 + s * 0.5) * 3.2;
          if (y === 0) bCtx.moveTo(x + offset + wave, y);
          else bCtx.lineTo(x + offset + wave, y);
        }
        bCtx.stroke();
      }

      if (i % 3 === 1) {
        const ky = 180 + Math.floor(seededHash(i * 41.7) * 660);
        const kx = x + pw * 0.5 + (seededHash(i * 7.3) - 0.5) * pw * 0.35;
        const kg = aCtx.createRadialGradient(kx, ky, 1, kx, ky, 14);
        kg.addColorStop(0, 'rgba(72, 42, 18, 0.55)');
        kg.addColorStop(0.5, 'rgba(110, 68, 32, 0.22)');
        kg.addColorStop(1, 'rgba(110, 68, 32, 0)');
        aCtx.fillStyle = kg;
        aCtx.beginPath();
        aCtx.ellipse(kx, ky, 7, 16, 0, 0, Math.PI * 2);
        aCtx.fill();
      }

      aCtx.fillStyle = 'rgba(42, 24, 12, 0.65)';
      aCtx.fillRect(x + pw - 2.5, 0, 2.5, size);
      bCtx.fillStyle = '#181818';
      bCtx.fillRect(x + pw - 4, 0, 4, size);
      rCtx.fillStyle = '#dcdcdc';
      rCtx.fillRect(x + pw - 3, 0, 3, size);

      const joinY = Math.floor(seededHash(i * 53.9) * 760) + 120;
      aCtx.fillRect(x, joinY, pw, 2.5);
      bCtx.fillRect(x, joinY, pw, 4);
      rCtx.fillRect(x, joinY, pw, 3);
    }

    const repeat = [3.4, 3.8];
    const map = new THREE.CanvasTexture(albedoC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repeat[0], repeat[1]);

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(repeat[0], repeat[1]);

    const roughnessMap = new THREE.CanvasTexture(roughC);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(repeat[0], repeat[1]);

    const normalMap = G.createNormalMapFromCanvas(bumpC, 2.8, repeat);

    return { map, bumpMap, roughnessMap, normalMap };
  }

  function createYakisugiTextures(G) {
    const size = 512;
    const albedoC = document.createElement('canvas');
    const bumpC = document.createElement('canvas');
    albedoC.width = bumpC.width = size;
    albedoC.height = bumpC.height = size;
    const aCtx = albedoC.getContext('2d');
    const bCtx = bumpC.getContext('2d');

    aCtx.fillStyle = '#2d1e15';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#787878';
    bCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 160; i++) {
      const x = seededHash(i * 3.7) * size;
      const w = 1.5 + seededHash(i * 11.1) * 4.5;
      const bright = seededHash(i * 7.9) > 0.45;
      aCtx.fillStyle = bright ? 'rgba(92, 66, 48, 0.24)' : 'rgba(14, 9, 6, 0.35)';
      aCtx.fillRect(x, 0, w, size);
      bCtx.fillStyle = bright ? 'rgba(198, 198, 198, 0.32)' : 'rgba(34, 34, 34, 0.35)';
      bCtx.fillRect(x, 0, w, size);
    }

    const map = new THREE.CanvasTexture(albedoC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

    const normalMap = G.createNormalMapFromCanvas(bumpC, 2.4, [1, 1]);

    return { map, bumpMap, normalMap };
  }

  function createPlasterTextures(G) {
    const size = 512;
    const albedoC = document.createElement('canvas');
    const bumpC = document.createElement('canvas');
    albedoC.width = bumpC.width = size;
    albedoC.height = bumpC.height = size;
    const aCtx = albedoC.getContext('2d');
    const bCtx = bumpC.getContext('2d');

    aCtx.fillStyle = '#dfd2be';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 60; i++) {
      const cx = seededHash(i * 8.3) * size;
      const cy = seededHash(i * 13.1) * size;
      const rad = 28 + seededHash(i * 5.7) * 78;
      const g = aCtx.createRadialGradient(cx, cy, 4, cx, cy, rad);
      const warm = i % 2 === 0;
      g.addColorStop(0, warm ? 'rgba(248, 236, 214, 0.14)' : 'rgba(176, 152, 124, 0.14)');
      g.addColorStop(1, 'rgba(220, 205, 184, 0)');
      aCtx.fillStyle = g;
      aCtx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }

    for (let i = 0; i < 2400; i++) {
      const x = seededHash(i * 2.3) * size;
      const y = seededHash(i * 9.1) * size;
      const light = seededHash(i * 6.7) > 0.5;
      aCtx.fillStyle = light ? 'rgba(255, 248, 234, 0.09)' : 'rgba(125, 104, 82, 0.08)';
      aCtx.fillRect(x, y, 2, 2);
      bCtx.fillStyle = light ? 'rgba(178, 178, 178, 0.24)' : 'rgba(84, 84, 84, 0.24)';
      bCtx.fillRect(x, y, 2, 2);
    }

    const repeat = [3, 1.5];
    const map = new THREE.CanvasTexture(albedoC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repeat[0], repeat[1]);

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(repeat[0], repeat[1]);

    const normalMap = G.createNormalMapFromCanvas(bumpC, 1.9, repeat);

    return { map, bumpMap, normalMap };
  }

  function createShojiTextures() {
    const size = 512;
    const albedoC = document.createElement('canvas');
    const emissiveC = document.createElement('canvas');
    albedoC.width = emissiveC.width = size;
    albedoC.height = emissiveC.height = size;
    const aCtx = albedoC.getContext('2d');
    const eCtx = emissiveC.getContext('2d');

    const grad = aCtx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#ffe3b5');
    grad.addColorStop(0.55, '#ffd08e');
    grad.addColorStop(1, '#e6a662');
    aCtx.fillStyle = grad;
    aCtx.fillRect(0, 0, size, size);

    const eGrad = eCtx.createLinearGradient(0, 0, 0, size);
    eGrad.addColorStop(0, '#ffda9e');
    eGrad.addColorStop(0.5, '#ffb862');
    eGrad.addColorStop(1, '#d87d34');
    eCtx.fillStyle = eGrad;
    eCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 280; i++) {
      const x = seededHash(i * 4.7) * size;
      const y = seededHash(i * 8.9) * size;
      aCtx.fillStyle = 'rgba(255, 250, 238, 0.24)';
      aCtx.fillRect(x, y, 16 + (i % 14), 1.5);
    }

    const cols = 4;
    const rows = 6;
    for (const [ctx, color] of [
      [aCtx, '#342217'],
      [eCtx, '#000000']
    ]) {
      ctx.fillStyle = color;
      for (let i = 0; i <= cols; i++) {
        ctx.fillRect(i * (size / cols) - 4, 0, 8, size);
      }
      for (let j = 0; j <= rows; j++) {
        ctx.fillRect(0, j * (size / rows) - 3.5, size, 7);
      }
    }

    const map = new THREE.CanvasTexture(albedoC);
    map.colorSpace = THREE.SRGBColorSpace;

    const emissiveMap = new THREE.CanvasTexture(emissiveC);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;

    return { map, emissiveMap };
  }

  function createRakedGravelTextures(G) {
    const size = 512;
    const albedoC = document.createElement('canvas');
    const bumpC = document.createElement('canvas');
    albedoC.width = bumpC.width = size;
    albedoC.height = bumpC.height = size;
    const aCtx = albedoC.getContext('2d');
    const bCtx = bumpC.getContext('2d');

    aCtx.fillStyle = '#c2b6a3';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    const grooves = 16;
    const gw = size / grooves;
    for (let i = 0; i < grooves; i++) {
      const y = i * gw;
      const g = aCtx.createLinearGradient(0, y, 0, y + gw);
      g.addColorStop(0, '#918674');
      g.addColorStop(0.28, '#cfc4b2');
      g.addColorStop(0.5, '#dcd2c0');
      g.addColorStop(0.72, '#c8bca9');
      g.addColorStop(1, '#8c8170');
      aCtx.fillStyle = g;
      aCtx.fillRect(0, y, size, gw);

      const bg = bCtx.createLinearGradient(0, y, 0, y + gw);
      bg.addColorStop(0, '#161616');
      bg.addColorStop(0.26, '#b8b8b8');
      bg.addColorStop(0.5, '#f5f5f5');
      bg.addColorStop(0.74, '#b0b0b0');
      bg.addColorStop(1, '#161616');
      bCtx.fillStyle = bg;
      bCtx.fillRect(0, y, size, gw);
    }

    for (let i = 0; i < 3600; i++) {
      const x = seededHash(i * 5.3) * size;
      const y = seededHash(i * 11.9) * size;
      const light = seededHash(i * 3.1) > 0.5;
      aCtx.fillStyle = light ? 'rgba(255,250,242,0.18)' : 'rgba(65,58,48,0.18)';
      aCtx.fillRect(x, y, 2, 2);
      bCtx.fillStyle = light ? 'rgba(235,235,235,0.14)' : 'rgba(35,35,35,0.16)';
      bCtx.fillRect(x, y, 2, 2);
    }

    const repeat = [6, 1.25];
    const map = new THREE.CanvasTexture(albedoC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repeat[0], repeat[1]);

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(repeat[0], repeat[1]);

    const normalMap = G.createNormalMapFromCanvas(bumpC, 3.8, repeat);

    return { map, bumpMap, normalMap };
  }

  function createTatamiTextures(G) {
    const size = 512;
    const c = document.createElement('canvas');
    const b = document.createElement('canvas');
    c.width = b.width = size;
    c.height = b.height = size;
    const ctx = c.getContext('2d');
    const bCtx = b.getContext('2d');

    ctx.fillStyle = '#bab478';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#888888';
    bCtx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 3) {
      const even = y % 6 === 0;
      ctx.fillStyle = even ? 'rgba(130, 128, 76, 0.24)' : 'rgba(226, 222, 166, 0.18)';
      ctx.fillRect(0, y, size, 1.5);
      bCtx.fillStyle = even ? '#686868' : '#a8a8a8';
      bCtx.fillRect(0, y, size, 1.5);
    }
    for (let x = 0; x < size; x += 8) {
      ctx.fillStyle = 'rgba(145, 138, 86, 0.08)';
      ctx.fillRect(x, 0, 1, size);
      bCtx.fillStyle = 'rgba(95, 95, 95, 0.22)';
      bCtx.fillRect(x, 0, 1, size);
    }

    ctx.strokeStyle = '#243528';
    ctx.lineWidth = 22;
    ctx.strokeRect(11, 11, size - 22, size - 22);
    bCtx.strokeStyle = '#c4c4c4';
    bCtx.lineWidth = 22;
    bCtx.strokeRect(11, 11, size - 22, size - 22);

    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const normalMap = G.createNormalMapFromCanvas(b, 1.8, [1, 1]);
    return { map, normalMap };
  }

  function createAttributionPlaqueTexture() {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 500;
    const ctx = c.getContext('2d');

    drawRoundedRect(ctx, 14, 14, 2020, 472, 20);
    const bg = ctx.createLinearGradient(0, 0, 0, 500);
    bg.addColorStop(0, '#eadbc1');
    bg.addColorStop(1, '#d9c5a3');
    ctx.fillStyle = bg;
    ctx.fill();

    ctx.lineWidth = 10;
    ctx.strokeStyle = '#342217';
    ctx.stroke();

    drawRoundedRect(ctx, 32, 32, 1984, 436, 12);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#c98832';
    ctx.stroke();

    ctx.fillStyle = '#9c5a14';
    ctx.font = '700 28px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OFFICIAL VRM 1.0 REFERENCE SAMPLES', 1024, 86);

    ctx.fillStyle = '#23160d';
    ctx.font = '800 84px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('VRM Consortium Showcase', 1024, 180);

    ctx.fillStyle = '#c98832';
    ctx.fillRect(420, 246, 1208, 4);

    ctx.fillStyle = '#332215';
    ctx.font = '700 42px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('Seed-san — VirtualCast, Inc. · VRM Public License 1.0 (credit required)', 1024, 322);
    ctx.fillText('Twist Sample — pixiv Inc. · VRM Public License 1.0', 1024, 396);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createGoldenHourSkyDome() {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: [
        'varying vec3 vDir;',
        'void main() {',
        '  vDir = normalize(position);',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'varying vec3 vDir;',
        'void main() {',
        '  vec3 d = normalize(vDir);',
        '  float h = clamp(d.y, 0.0, 1.0);',
        '  vec3 horizon = vec3(0.98, 0.58, 0.3);',
        '  vec3 mid = vec3(0.52, 0.34, 0.54);',
        '  vec3 zenith = vec3(0.11, 0.14, 0.33);',
        '  vec3 col = mix(horizon, mid, smoothstep(0.0, 0.35, h));',
        '  col = mix(col, zenith, smoothstep(0.28, 0.92, h));',
        '  float sun = max(dot(d, normalize(vec3(0.75, 0.42, 0.32))), 0.0);',
        '  col += vec3(1.0, 0.78, 0.42) * pow(sun, 6.0) * 0.72;',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });
    return new THREE.Mesh(new THREE.SphereGeometry(72, 32, 20), mat);
  }

  function addShojiMullions(batcher, unitBox, cedarMat, x, y, z, width, height, faceNormalX) {
    const cols = 4;
    const rows = 6;
    const depth = 0.065;
    const barThick = 0.036;
    const frameThick = 0.062;
    const mx = x + faceNormalX * 0.032;

    batcher.add(unitBox, cedarMat, mx, y + height * 0.5, z, 0, 0, 0, depth, frameThick, width + frameThick);
    batcher.add(unitBox, cedarMat, mx, y - height * 0.5, z, 0, 0, 0, depth, frameThick, width + frameThick);
    batcher.add(unitBox, cedarMat, mx, y, z - width * 0.5, 0, 0, 0, depth, height, frameThick);
    batcher.add(unitBox, cedarMat, mx, y, z + width * 0.5, 0, 0, 0, depth, height, frameThick);

    for (let i = 1; i < cols; i++) {
      const oz = -width * 0.5 + (i / cols) * width;
      batcher.add(unitBox, cedarMat, mx, y, z + oz, 0, 0, 0, depth * 0.72, height, barThick);
    }
    for (let j = 1; j < rows; j++) {
      const oy = -height * 0.5 + (j / rows) * height;
      batcher.add(unitBox, cedarMat, mx, y + oy, z, 0, 0, 0, depth * 0.72, barThick, width);
    }
  }

  function addBambooClusterBatched(batcher, ao, x, z, seed, geos, mats) {
    const clusterObj = new THREE.Object3D();
    clusterObj.position.set(x, 0.08, z);
    clusterObj.updateMatrix();

    const stalkObj = new THREE.Object3D();
    const childObj = new THREE.Object3D();
    const stalkMat4 = new THREE.Matrix4();
    const worldMat4 = new THREE.Matrix4();

    const stalks = [
      { ox: -0.22, oz: -0.06, h: 3.35, leanX: 0.05, leanZ: 0.03 },
      { ox: 0.02, oz: 0.08, h: 3.75, leanX: -0.04, leanZ: 0.02 },
      { ox: 0.22, oz: -0.04, h: 3.1, leanX: 0.06, leanZ: -0.04 },
      { ox: -0.08, oz: 0.18, h: 2.65, leanX: -0.05, leanZ: 0.05 }
    ];

    ao.add(x, 0.012, z, 1.05, 1.05, 0, 'round');

    stalks.forEach((st, idx) => {
      stalkObj.position.set(st.ox, 0, st.oz);
      stalkObj.rotation.set(st.leanZ, seededHash(seed + idx) * Math.PI, st.leanX);
      stalkObj.scale.set(1, 1, 1);
      stalkObj.updateMatrix();
      stalkMat4.multiplyMatrices(clusterObj.matrix, stalkObj.matrix);

      const segs = 6;
      const segH = st.h / segs;
      for (let s = 0; s < segs; s++) {
        const radius = 0.038 * (1 - (s + 0.5) * 0.08);
        childObj.position.set(0, s * segH + segH * 0.5, 0);
        childObj.rotation.set(0, 0, 0);
        childObj.scale.set(radius, segH - 0.015, radius);
        childObj.updateMatrix();
        worldMat4.multiplyMatrices(stalkMat4, childObj.matrix);
        batcher.addMatrix(geos.stalk, mats.stalk, worldMat4);

        if (s > 0) {
          const rBot = 0.038 * (1 - s * 0.08) + 0.004;
          childObj.position.set(0, s * segH, 0);
          childObj.rotation.set(Math.PI / 2, 0, 0);
          childObj.scale.set(rBot / 0.04, rBot / 0.04, 1);
          childObj.updateMatrix();
          worldMat4.multiplyMatrices(stalkMat4, childObj.matrix);
          batcher.addMatrix(geos.node, mats.node, worldMat4);
        }

        if (s >= 2) {
          const branches = 3;
          for (let b = 0; b < branches; b++) {
            const ang = (b / branches) * Math.PI * 2 + s * 1.4 + idx;
            childObj.position.set(Math.cos(ang) * 0.15, s * segH + 0.08, Math.sin(ang) * 0.15);
            childObj.rotation.set(0.85, ang, 0.35);
            childObj.scale.set(1, 1, 1);
            childObj.updateMatrix();
            worldMat4.multiplyMatrices(stalkMat4, childObj.matrix);
            batcher.addMatrix(geos.leaf, mats.leaf, worldMat4);
          }
        }
      }
    });
  }

  function addWashiLanternBatched(group, batcher, ctrl, x, y, z, geos, mats) {
    batcher.add(geos.cord, mats.cedar, x, y + (WALL_H - y) * 0.5, z, 0, 0, 0, 1, WALL_H - y, 1);
    batcher.add(geos.topCap, mats.bronze, x, y + 0.32, z, 0, 0, 0, 1, 1, 1);
    batcher.add(geos.botCap, mats.bronze, x, y - 0.32, z, 0, 0, 0, 1, 1, 1);
    batcher.add(geos.shade, mats.shade, x, y, z, 0, 0, 0, 1, 1, 1, { castShadow: true, receiveShadow: false });

    for (let i = -2; i <= 2; i++) {
      batcher.add(geos.rib, mats.cedar, x, y + i * 0.11, z, Math.PI / 2, 0, 0, 1, 1, 1);
    }

    const halo = new THREE.Mesh(geos.haloPlane, mats.halo);
    halo.position.set(x, y, z + 0.24);
    ctrl.registerVolumetric(halo, 0.22);
    group.add(halo);
  }

  function createAtelierArchitecture(G, ctrl) {
    const group = new THREE.Group();
    const batcher = G.createInstanceBatcher();
    const ao = G.createContactShadowBatch({ opacity: 0.44, color: '#140c06' });
    const unitBox = new THREE.BoxGeometry(1, 1, 1);

    const hinoki = createHinokiTextures(G);
    const yakisugi = createYakisugiTextures(G);
    const plaster = createPlasterTextures(G);
    const shoji = createShojiTextures();
    const gravel = createRakedGravelTextures(G);
    const tatamiTex = createTatamiTextures(G);

    const floorMat = ctrl.createMaterial({
      map: hinoki.map,
      normalMap: hinoki.normalMap,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: hinoki.roughnessMap,
      roughness: 0.42,
      metalness: 0.05,
      clearcoat: 0.52,
      clearcoatRoughness: 0.26,
      parallax: {
        heightMap: hinoki.bumpMap,
        scale: 0.026,
        maxDist: 14,
        selfShadow: 0.32,
        lightDir: SUN_DIR
      }
    });

    const cedarMat = ctrl.createMaterial({
      map: yakisugi.map,
      normalMap: yakisugi.normalMap,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughness: 0.54,
      metalness: 0.08,
      clearcoat: 0.22,
      clearcoatRoughness: 0.42
    });

    const warmWoodMat = ctrl.createMaterial({
      color: '#613e26',
      normalMap: yakisugi.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.48,
      metalness: 0.06,
      clearcoat: 0.22,
      clearcoatRoughness: 0.38
    });

    const bronzeMat = ctrl.createMaterial({
      color: '#8a6842',
      roughness: 0.28,
      metalness: 0.86,
      anisotropy: 0.35,
      clearcoat: 0.25,
      clearcoatRoughness: 0.25
    });

    const plasterMat = ctrl.createMaterial({
      map: plaster.map,
      normalMap: plaster.normalMap,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.86,
      metalness: 0.02
    });

    const shojiMat = ctrl.createMaterial({
      map: shoji.map,
      emissiveMap: shoji.emissiveMap,
      emissive: new THREE.Color('#ffb862'),
      emissiveIntensity: 0.85,
      roughness: 0.78
    });

    const gravelMat = ctrl.createMaterial({
      map: gravel.map,
      normalMap: gravel.normalMap,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughness: 0.9,
      metalness: 0.02,
      parallax: {
        heightMap: gravel.bumpMap,
        scale: 0.038,
        maxDist: 12,
        selfShadow: 0.42,
        lightDir: SUN_DIR
      }
    });

    const tatamiMat = ctrl.createMaterial({
      map: tatamiTex.map,
      normalMap: tatamiTex.normalMap,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 0.88,
      metalness: 0.0,
      sheen: 0.65,
      sheenColor: '#d9d3a3',
      sheenRoughness: 0.72
    });

    const rockMat = ctrl.createMaterial({
      color: '#3f3d3b',
      roughness: 0.74,
      metalness: 0.04,
      flatShading: true
    });
    const pebbleMat = ctrl.createMaterial({
      color: '#6b655c',
      roughness: 0.68,
      metalness: 0.03,
      flatShading: true
    });
    const mossMat = ctrl.createMaterial({
      color: '#466434',
      roughness: 0.9,
      sheen: 0.5,
      sheenColor: '#7da656',
      sheenRoughness: 0.75
    });

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W - 1.4, ROOM_D), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, Z_CENTER);
    floor.castShadow = false;
    floor.receiveShadow = true;
    group.add(floor);

    const gravelW = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, 1.1), gravelMat);
    gravelW.rotation.order = 'YXZ';
    gravelW.rotation.x = -Math.PI / 2;
    gravelW.rotation.y = Math.PI / 2;
    gravelW.position.set(-ROOM_W * 0.5 + 0.55, 0.008, Z_CENTER);
    gravelW.castShadow = false;
    gravelW.receiveShadow = true;
    group.add(gravelW);

    const gravelE = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, 1.1), gravelMat);
    gravelE.rotation.order = 'YXZ';
    gravelE.rotation.x = -Math.PI / 2;
    gravelE.rotation.y = Math.PI / 2;
    gravelE.position.set(ROOM_W * 0.5 - 0.55, 0.008, Z_CENTER);
    gravelE.castShadow = false;
    gravelE.receiveShadow = true;
    group.add(gravelE);

    const gravelN = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, 1.15), gravelMat);
    gravelN.rotation.x = -Math.PI / 2;
    gravelN.position.set(0, 0.009, Z_MIN + 0.58);
    gravelN.castShadow = false;
    gravelN.receiveShadow = true;
    group.add(gravelN);

    batcher.add(unitBox, cedarMat, -ROOM_W * 0.5 + 1.08, 0.05, Z_CENTER, 0, 0, 0, 0.14, 0.1, ROOM_D - 0.8);
    batcher.add(unitBox, cedarMat, ROOM_W * 0.5 - 1.08, 0.05, Z_CENTER, 0, 0, 0, 0.14, 0.1, ROOM_D - 0.8);

    const rockGeo = new THREE.DodecahedronGeometry(0.55, 1);
    const pebbleGeo = new THREE.DodecahedronGeometry(0.08, 0);
    const mossGeo = new THREE.SphereGeometry(0.32, 12, 8);
    const stoneSpecs = [
      { x: 5.85, z: -2.2, sx: 0.42, sy: 0.18, sz: 0.34, ry: 0.4 },
      { x: 5.75, z: 0.8, sx: 0.36, sy: 0.14, sz: 0.44, ry: 1.1 },
      { x: 5.9, z: 3.5, sx: 0.48, sy: 0.2, sz: 0.36, ry: 0.7 },
      { x: -5.85, z: 2.1, sx: 0.44, sy: 0.16, sz: 0.34, ry: 0.9 },
      { x: -5.8, z: 4.4, sx: 0.36, sy: 0.14, sz: 0.38, ry: 0.2 }
    ];
    stoneSpecs.forEach((st, idx) => {
      batcher.add(rockGeo, rockMat, st.x, st.sy * 0.45, st.z, 0, st.ry, 0, st.sx, st.sy, st.sz);
      batcher.add(mossGeo, mossMat, st.x + 0.14, 0.04, st.z + 0.16, 0, st.ry, 0, st.sx * 1.6, 0.22, st.sz * 1.4);
      ao.add(st.x, 0.012, st.z, st.sx * 2.0, st.sz * 2.0, st.ry, 'round');

      for (let p = 0; p < 5; p++) {
        const ang = seededHash(idx * 13 + p * 7.1) * Math.PI * 2;
        const rad = 0.28 + seededHash(idx * 5 + p * 3.7) * 0.32;
        const px = st.x + Math.cos(ang) * rad * 0.65;
        const pz = st.z + Math.sin(ang) * rad;
        const sc = 0.7 + seededHash(idx * 19 + p * 11.3) * 0.8;
        batcher.add(pebbleGeo, pebbleMat, px, 0.032, pz, 0, ang, 0, sc * 1.15, sc * 0.48, sc * 0.9);
      }
    });

    const northWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, WALL_H), plasterMat);
    northWall.position.set(0, WALL_H * 0.5, Z_MIN);
    northWall.castShadow = false;
    northWall.receiveShadow = true;
    group.add(northWall);

    const southWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, WALL_H), plasterMat);
    southWall.rotation.y = Math.PI;
    southWall.position.set(0, WALL_H * 0.5, Z_MAX);
    southWall.castShadow = false;
    southWall.receiveShadow = true;
    group.add(southWall);

    const westWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, WALL_H), plasterMat);
    westWall.rotation.y = Math.PI / 2;
    westWall.position.set(-ROOM_W * 0.5, WALL_H * 0.5, Z_CENTER);
    westWall.castShadow = false;
    westWall.receiveShadow = true;
    group.add(westWall);

    const eastWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, WALL_H), plasterMat);
    eastWall.rotation.y = -Math.PI / 2;
    eastWall.position.set(ROOM_W * 0.5, WALL_H * 0.5, Z_CENTER);
    eastWall.castShadow = false;
    eastWall.receiveShadow = true;
    group.add(eastWall);

    const dadoH = 1.02;
    const dadoSpecs = [
      { w: ROOM_W, d: 0.08, x: 0, z: Z_MIN + 0.04 },
      { w: ROOM_W, d: 0.08, x: 0, z: Z_MAX - 0.04 },
      { w: 0.08, d: ROOM_D, x: -ROOM_W * 0.5 + 0.04, z: Z_CENTER },
      { w: 0.08, d: ROOM_D, x: ROOM_W * 0.5 - 0.04, z: Z_CENTER }
    ];
    dadoSpecs.forEach((sp) => {
      batcher.add(unitBox, cedarMat, sp.x, dadoH * 0.5, sp.z, 0, 0, 0, sp.w, dadoH, sp.d);
    });

    batcher.add(unitBox, cedarMat, ROOM_W * 0.5 - 0.06, 4.58, Z_CENTER, 0, 0, 0, 0.12, 0.84, ROOM_D);
    batcher.add(unitBox, cedarMat, -ROOM_W * 0.5 + 0.06, 4.58, Z_CENTER, 0, 0, 0, 0.12, 0.84, ROOM_D);

    const unitPlane = new THREE.PlaneGeometry(1, 1);
    const eastShojiZs = [-3.6, -0.5, 2.6, 5.4];
    eastShojiZs.forEach((z) => {
      batcher.add(unitPlane, shojiMat, ROOM_W * 0.5 - 0.07, 2.62, z, 0, -Math.PI / 2, 0, 2.65, 3.1, 1, {
        castShadow: false,
        receiveShadow: true
      });
      addShojiMullions(batcher, unitBox, cedarMat, ROOM_W * 0.5 - 0.07, 2.62, z, 2.65, 3.1, -1);
    });

    const westShojiZs = [-4.6, 1.5, 4.7];
    westShojiZs.forEach((z) => {
      batcher.add(unitPlane, shojiMat, -ROOM_W * 0.5 + 0.07, 2.62, z, 0, Math.PI / 2, 0, 2.55, 3.1, 1, {
        castShadow: false,
        receiveShadow: true
      });
      addShojiMullions(batcher, unitBox, cedarMat, -ROOM_W * 0.5 + 0.07, 2.62, z, 2.55, 3.1, 1);
    });

    const pillarXs = [-ROOM_W * 0.5 + 0.14, ROOM_W * 0.5 - 0.14];
    const pillarZs = [Z_MIN + 0.18, -3.5, -0.3, 2.9, 5.6, Z_MAX - 0.18];
    pillarZs.forEach((z) => {
      pillarXs.forEach((x) => {
        batcher.add(unitBox, cedarMat, x, WALL_H * 0.5, z, 0, 0, 0, 0.28, WALL_H, 0.28);
        batcher.add(unitBox, bronzeMat, x, WALL_H - 0.28, z, 0, 0, 0, 0.34, 0.08, 0.34);
        ao.add(x, 0.012, z, 0.62, 0.62, 0, 'rect');
      });
    });

    batcher.add(unitBox, cedarMat, 0, 0.045, -5.05, 0, 0, 0, 7.2, 0.09, 2.2);
    batcher.add(unitBox, bronzeMat, 0, 0.095, -5.05, 0, 0, 0, 7.28, 0.025, 2.28);
    ao.add(0, 0.006, -5.05, 7.65, 2.65, 0, 'rect');
    ao.add(-2.15, 0.112, -4.85, 1.85, 1.05, 0.175, 'rect');
    ao.add(2.15, 0.112, -4.85, 1.85, 1.05, -0.175, 'rect');

    const slatCount = 34;
    for (let i = 0; i < slatCount; i++) {
      const sx = -3.45 + (i / (slatCount - 1)) * 6.9;
      batcher.add(unitBox, warmWoodMat, sx, 1.62, -6.58, 0, 0, 0, 0.08, 3.05, 0.09);
    }

    batcher.add(unitBox, cedarMat, 0, 3.16, -6.54, 0, 0, 0, 7.35, 0.16, 0.22);

    const plaqueW = 5.4;
    const plaqueH = 1.32;
    batcher.add(unitBox, cedarMat, 0, 4.02, Z_MIN + 0.12, 0, 0, 0, plaqueW + 0.18, plaqueH + 0.18, 0.12);

    const plaqueTex = createAttributionPlaqueTexture();
    ctrl.registerTexture(plaqueTex);
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(plaqueW, plaqueH),
      new THREE.MeshBasicMaterial({ map: plaqueTex, toneMapped: false })
    );
    plaque.position.set(0, 4.02, Z_MIN + 0.19);
    group.add(plaque);

    const tatami = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.055, 3.0), tatamiMat);
    tatami.position.set(-4.35, 0.028, -1.725);
    tatami.castShadow = true;
    tatami.receiveShadow = true;
    group.add(tatami);
    ao.add(-4.35, 0.006, -1.725, 2.75, 3.4, 0, 'rect');

    batcher.add(unitBox, cedarMat, -6.06, 1.525, -1.725, 0, 0, 0, 0.24, 3.05, 2.55);
    ao.add(-5.9, 0.012, -1.725, 0.65, 2.85, 0, 'rect');

    const skyW = 6.2;
    const skyD = 7.4;
    const bandX = (ROOM_W - skyW) * 0.5;
    const bandN = (ROOM_D - skyD) * 0.5;

    batcher.add(unitBox, cedarMat, -(skyW + bandX) * 0.5, WALL_H, Z_CENTER, 0, 0, 0, bandX, 0.24, ROOM_D);
    batcher.add(unitBox, cedarMat, (skyW + bandX) * 0.5, WALL_H, Z_CENTER, 0, 0, 0, bandX, 0.24, ROOM_D);
    batcher.add(unitBox, cedarMat, 0, WALL_H, Z_CENTER - (skyD + bandN) * 0.5, 0, 0, 0, skyW, 0.24, bandN);
    batcher.add(unitBox, cedarMat, 0, WALL_H, Z_CENTER + (skyD + bandN) * 0.5, 0, 0, 0, skyW, 0.24, bandN);

    for (let z = Z_MIN + 0.9; z <= Z_MAX - 0.9; z += 1.75) {
      batcher.add(unitBox, warmWoodMat, 0, WALL_H - 0.18, z, 0, 0, 0, ROOM_W - 0.4, 0.18, 0.2);
    }

    for (let x = -skyW * 0.5; x <= skyW * 0.5 + 0.01; x += 0.88) {
      batcher.add(unitBox, warmWoodMat, x, WALL_H + 0.04, Z_CENTER, 0, 0, 0, 0.09, 0.14, skyD + 0.4);
    }

    const lanternShadeMat = ctrl.createMaterial({
      color: '#fff1d4',
      emissive: '#ffaa44',
      emissiveIntensity: 1.05,
      roughness: 0.72
    });
    const haloMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uScale: { value: 1.0 }
      },
      vertexShader: [
        'varying vec2 vUv;',
        'void main() {',
        '  vUv = uv;',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform float uScale;',
        'varying vec2 vUv;',
        'void main() {',
        '  float d = length(vUv - 0.5) * 2.0;',
        '  float a = exp(-d * d * 3.4) * 0.22 * uScale;',
        '  gl_FragColor = vec4(1.0, 0.72, 0.36, a);',
        '}'
      ].join('\n')
    });
    const lanternGeos = {
      cord: new THREE.CylinderGeometry(0.012, 0.012, 1, 8),
      topCap: new THREE.CylinderGeometry(0.18, 0.22, 0.06, 18),
      botCap: new THREE.CylinderGeometry(0.22, 0.16, 0.06, 18),
      shade: new THREE.CylinderGeometry(0.21, 0.21, 0.6, 20, 1, false),
      rib: new THREE.TorusGeometry(0.214, 0.006, 6, 20),
      haloPlane: new THREE.PlaneGeometry(1.5, 1.5)
    };
    const lanternMats = {
      cedar: cedarMat,
      bronze: bronzeMat,
      shade: lanternShadeMat,
      halo: haloMat
    };

    addWashiLanternBatched(group, batcher, ctrl, -3.2, 3.65, -3.5, lanternGeos, lanternMats);
    addWashiLanternBatched(group, batcher, ctrl, 3.2, 3.65, -3.5, lanternGeos, lanternMats);
    addWashiLanternBatched(group, batcher, ctrl, -3.4, 3.7, 2.2, lanternGeos, lanternMats);
    addWashiLanternBatched(group, batcher, ctrl, 3.4, 3.7, 2.2, lanternGeos, lanternMats);

    const leafGeo = new THREE.ConeGeometry(0.065, 0.36, 4);
    leafGeo.scale(1.0, 1.0, 0.25);
    const bambooGeos = {
      stalk: new THREE.CylinderGeometry(0.92, 1.0, 1, 10),
      node: new THREE.TorusGeometry(0.04, 0.006, 6, 12),
      leaf: leafGeo
    };
    const bambooMats = {
      stalk: ctrl.createMaterial({
        color: '#456838',
        roughness: 0.44,
        metalness: 0.04,
        clearcoat: 0.2,
        clearcoatRoughness: 0.35
      }),
      node: ctrl.createMaterial({ color: '#6b8c4e', roughness: 0.55 }),
      leaf: ctrl.createMaterial({
        color: '#4c7a3d',
        roughness: 0.52,
        metalness: 0.02,
        sheen: 0.45,
        sheenColor: '#8dc46e',
        sheenRoughness: 0.6,
        side: THREE.DoubleSide
      })
    };

    addBambooClusterBatched(batcher, ao, -5.55, -5.85, 11, bambooGeos, bambooMats);
    addBambooClusterBatched(batcher, ao, 5.55, -5.85, 29, bambooGeos, bambooMats);
    addBambooClusterBatched(batcher, ao, 5.75, 4.9, 47, bambooGeos, bambooMats);

    const sunbeamMat = G.createVolumetricBeamMaterial('#ffc578', 0.085);
    const beamGeo = new THREE.CylinderGeometry(0.85, 1.45, 6.2, 20, 1, true);
    const beamSpecs = [
      { x: 3.3, y: 2.2, z: -2.9, sx: 0.85, sz: 1.15, rz: 0.72, ry: 0.25 },
      { x: 3.2, y: 2.2, z: 0.2, sx: 0.85, sz: 1.2, rz: 0.72, ry: 0.25 },
      { x: 3.2, y: 2.2, z: 3.3, sx: 0.85, sz: 1.1, rz: 0.72, ry: 0.25 },
      { x: -1.1, y: 2.55, z: -1.1, sx: 1.35, sz: 1.55, rz: 0.62, ry: 0.25 }
    ];
    beamSpecs.forEach((b) => {
      const shaft = new THREE.Mesh(beamGeo, sunbeamMat);
      shaft.position.set(b.x, b.y, b.z);
      shaft.rotation.set(0, b.ry, b.rz);
      shaft.scale.set(b.sx, 1, b.sz);
      ctrl.registerVolumetric(shaft);
      group.add(shaft);
    });

    batcher.build(group);
    ao.build(group);

    return group;
  }

  function createGoldenMotesAndPetals() {
    const moteCount = 140;
    const pos = new Float32Array(moteCount * 3);
    const cols = new Float32Array(moteCount * 3);
    const gold = new THREE.Color('#ffdca2');
    const sakura = new THREE.Color('#ffc4cf');

    for (let i = 0; i < moteCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * (ROOM_W - 2.2);
      pos[i * 3 + 1] = 0.4 + Math.random() * (WALL_H - 0.9);
      pos[i * 3 + 2] = Z_MIN + 1.0 + Math.random() * (ROOM_D - 2.0);
      const c = i % 4 === 0 ? sakura : gold;
      cols[i * 3] = c.r;
      cols[i * 3 + 1] = c.g;
      cols[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));

    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,232,200,0.65)');
    g.addColorStop(1, 'rgba(255,220,180,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);

    return new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 0.056,
        map: new THREE.CanvasTexture(c),
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
  }

  AFRAME.registerComponent('vrmc-atelier-world', {
    init() {
      const root = this.el.object3D;
      const sceneEl = this.el.sceneEl;
      const G = window.AWorldsGraphics;
      let built = false;

      const setup = () => {
        if (built) return;
        built = true;
        const ctrl =
          G.getController(sceneEl) ||
          G.attach(sceneEl, {
            quality: 'auto',
            toneMapping: 'agx',
            exposure: 1.05,
            envIntensity: 1.1
          });

        ctrl.setEnvironment({
          zenith: '#2b2448',
          horizon: '#c97848',
          nadir: '#332114',
          sunColor: '#ffc878',
          sunDir: SUN_DIR,
          sunPower: 34,
          sunIntensity: 2.8,
          intensity: 1.1,
          probeIntensity: 0.56,
          lights: [
            { color: '#ffb866', intensity: 4.5, position: [9, 2.6, -1.5], scale: [1.0, 3.2, 10.5] },
            { color: '#ff9c48', intensity: 3.6, position: [9, 2.4, 3.5], scale: [1.0, 3.0, 5.5] },
            { color: '#ffad5e', intensity: 2.6, position: [-9, 2.6, 0.5], scale: [1.0, 3.0, 10.0] },
            { color: '#ffd088', intensity: 2.8, position: [-3.2, 3.8, -3.5], scale: [1.4, 1.4, 1.4] },
            { color: '#ffd088', intensity: 2.8, position: [3.2, 3.8, -3.5], scale: [1.4, 1.4, 1.4] },
            { color: '#9a84cc', intensity: 1.8, position: [0, 9.0, 0], scale: [6.0, 0.8, 7.2] }
          ]
        });

        ctrl.createShadowRig({
          direction: SUN_DIR,
          distance: 22,
          color: '#ffd094',
          intensity: 2.1,
          halfSize: 9.5,
          near: 1,
          far: 44,
          bias: -0.0003,
          normalBias: 0.022,
          radius: 2.8,
          anchor: [0, 0, 0.3]
        });

        this.motes = createGoldenMotesAndPetals();
        ctrl.registerParticles(this.motes, 140);

        root.add(createGoldenHourSkyDome());
        root.add(createAtelierArchitecture(G, ctrl));
        root.add(this.motes);

        const portals = sceneEl.components && sceneEl.components['aw-portals'];
        if (portals) {
          portals.validate = ({ x, y, z }) =>
            Math.abs(y) < 0.5 && Math.abs(x) <= 4.0 && z >= -3.6 && z <= 4.6 && Math.hypot(x, z - 3.6) >= 2.0;
        }
        const stands = sceneEl.querySelectorAll('[aw-avatar-stand]');
        for (const stand of stands) {
          if (stand.object3D) G.applyShadowFlags(stand.object3D);
        }
        ctrl.applyAll();
        ctrl.refreshMirrors();
      };

      if (sceneEl.hasLoaded) setup();
      else sceneEl.addEventListener('loaded', setup, { once: true });
    },
    tick(t, dt) {
      if (!this.motes) return;
      const attr = this.motes.geometry.attributes.position;
      const step = Math.min(dt, 100) / 1000;
      const sec = t / 1000;
      for (let i = 0; i < attr.count; i++) {
        let x = attr.getX(i) - step * (0.06 + (i % 4) * 0.02);
        let y = attr.getY(i) - step * (i % 4 === 0 ? 0.12 : -0.05);
        x += Math.sin(sec * 0.8 + i) * step * 0.04;
        if (y < 0.3) y = WALL_H - 0.6;
        if (y > WALL_H - 0.5) y = 0.4;
        if (x < -ROOM_W * 0.5 + 1.1) x = ROOM_W * 0.5 - 1.1;
        attr.setXYZ(i, x, y, attr.getZ(i));
      }
      attr.needsUpdate = true;
    }
  });
})();
