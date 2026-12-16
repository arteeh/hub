(function () {
  const THREE = AFRAME.THREE;
  const ROOM_W = 12.8;
  const Z_MIN = -6.8;
  const Z_MAX = 7.4;
  const ROOM_D = Z_MAX - Z_MIN;
  const Z_CENTER = (Z_MIN + Z_MAX) * 0.5;
  const WALL_H = 5.0;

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

  function createHinokiTextures() {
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
    bCtx.fillStyle = '#888888';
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

        bCtx.strokeStyle = dark ? 'rgba(95, 95, 95, 0.25)' : 'rgba(175, 175, 175, 0.22)';
        bCtx.lineWidth = 1.2;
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
      bCtx.fillStyle = '#222222';
      bCtx.fillRect(x + pw - 3, 0, 3, size);
      rCtx.fillStyle = '#dcdcdc';
      rCtx.fillRect(x + pw - 3, 0, 3, size);

      const joinY = Math.floor(seededHash(i * 53.9) * 760) + 120;
      aCtx.fillRect(x, joinY, pw, 2.5);
      bCtx.fillRect(x, joinY, pw, 3);
      rCtx.fillRect(x, joinY, pw, 3);
    }

    const map = new THREE.CanvasTexture(albedoC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(3.4, 3.8);
    map.anisotropy = 8;

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(3.4, 3.8);
    bumpMap.anisotropy = 8;

    const roughnessMap = new THREE.CanvasTexture(roughC);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(3.4, 3.8);
    roughnessMap.anisotropy = 8;

    return { map, bumpMap, roughnessMap };
  }

  function createYakisugiTextures() {
    const size = 512;
    const albedoC = document.createElement('canvas');
    const bumpC = document.createElement('canvas');
    albedoC.width = bumpC.width = size;
    albedoC.height = bumpC.height = size;
    const aCtx = albedoC.getContext('2d');
    const bCtx = bumpC.getContext('2d');

    aCtx.fillStyle = '#291c14';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#7c7c7c';
    bCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 160; i++) {
      const x = seededHash(i * 3.7) * size;
      const w = 1.5 + seededHash(i * 11.1) * 4.5;
      const bright = seededHash(i * 7.9) > 0.45;
      aCtx.fillStyle = bright ? 'rgba(92, 66, 48, 0.24)' : 'rgba(14, 9, 6, 0.35)';
      aCtx.fillRect(x, 0, w, size);
      bCtx.fillStyle = bright ? 'rgba(188, 188, 188, 0.28)' : 'rgba(40, 40, 40, 0.32)';
      bCtx.fillRect(x, 0, w, size);
    }

    const map = new THREE.CanvasTexture(albedoC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 4;

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.anisotropy = 4;

    return { map, bumpMap };
  }

  function createPlasterTextures() {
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
      bCtx.fillStyle = light ? 'rgba(170, 170, 170, 0.2)' : 'rgba(92, 92, 92, 0.2)';
      bCtx.fillRect(x, y, 2, 2);
    }

    const map = new THREE.CanvasTexture(albedoC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(3, 1.5);

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(3, 1.5);

    return { map, bumpMap };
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
    grad.addColorStop(0, '#ffdfb0');
    grad.addColorStop(0.55, '#ffd08f');
    grad.addColorStop(1, '#e8ac6c');
    aCtx.fillStyle = grad;
    aCtx.fillRect(0, 0, size, size);

    const eGrad = eCtx.createLinearGradient(0, 0, 0, size);
    eGrad.addColorStop(0, '#ffd498');
    eGrad.addColorStop(0.5, '#ffb764');
    eGrad.addColorStop(1, '#d8823c');
    eCtx.fillStyle = eGrad;
    eCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 240; i++) {
      const x = seededHash(i * 4.7) * size;
      const y = seededHash(i * 8.9) * size;
      aCtx.fillStyle = 'rgba(255, 250, 238, 0.22)';
      aCtx.fillRect(x, y, 16 + (i % 14), 1.5);
    }

    const cols = 4;
    const rows = 6;
    for (const [ctx, color] of [[aCtx, '#342217'], [eCtx, '#000000']]) {
      ctx.fillStyle = color;
      for (let i = 0; i <= cols; i++) {
        ctx.fillRect(i * (size / cols) - 5, 0, 10, size);
      }
      for (let j = 0; j <= rows; j++) {
        ctx.fillRect(0, j * (size / rows) - 4, size, 8);
      }
    }

    const map = new THREE.CanvasTexture(albedoC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;

    const emissiveMap = new THREE.CanvasTexture(emissiveC);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.anisotropy = 4;

    return { map, emissiveMap };
  }

  function createRakedGravelTextures() {
    const size = 512;
    const albedoC = document.createElement('canvas');
    const bumpC = document.createElement('canvas');
    albedoC.width = bumpC.width = size;
    albedoC.height = bumpC.height = size;
    const aCtx = albedoC.getContext('2d');
    const bCtx = bumpC.getContext('2d');

    aCtx.fillStyle = '#bfb4a2';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    const grooves = 32;
    const gw = size / grooves;
    for (let i = 0; i < grooves; i++) {
      const y = i * gw;
      const g = aCtx.createLinearGradient(0, y, 0, y + gw);
      g.addColorStop(0, '#a39785');
      g.addColorStop(0.5, '#d7cdbd');
      g.addColorStop(1, '#9e9280');
      aCtx.fillStyle = g;
      aCtx.fillRect(0, y, size, gw);

      const bg = bCtx.createLinearGradient(0, y, 0, y + gw);
      bg.addColorStop(0, '#363636');
      bg.addColorStop(0.5, '#dcdcdc');
      bg.addColorStop(1, '#363636');
      bCtx.fillStyle = bg;
      bCtx.fillRect(0, y, size, gw);
    }

    for (let i = 0; i < 3000; i++) {
      const x = seededHash(i * 5.3) * size;
      const y = seededHash(i * 11.9) * size;
      aCtx.fillStyle = seededHash(i * 3.1) > 0.5 ? 'rgba(255,250,242,0.16)' : 'rgba(65,58,48,0.16)';
      aCtx.fillRect(x, y, 2, 2);
    }

    const map = new THREE.CanvasTexture(albedoC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(4, 1);

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(4, 1);

    return { map, bumpMap };
  }

  function createTatamiTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#b9b478';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(130, 128, 76, 0.22)' : 'rgba(222, 218, 162, 0.16)';
      ctx.fillRect(0, y, 512, 1.5);
    }
    ctx.strokeStyle = '#243528';
    ctx.lineWidth = 22;
    ctx.strokeRect(11, 11, 490, 490);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createAttributionPlaqueTexture() {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 500;
    const ctx = c.getContext('2d');

    drawRoundedRect(ctx, 14, 14, 2020, 472, 20);
    const bg = ctx.createLinearGradient(0, 0, 0, 500);
    bg.addColorStop(0, '#f7eedc');
    bg.addColorStop(1, '#eadbc0');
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
    tex.anisotropy = 8;
    return tex;
  }

  function createGoldenHourSkyDome() {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 horizon = vec3(0.98, 0.62, 0.34);
          vec3 mid = vec3(0.55, 0.36, 0.52);
          vec3 zenith = vec3(0.11, 0.15, 0.34);

          vec3 col = mix(horizon, mid, smoothstep(0.0, 0.35, h));
          col = mix(col, zenith, smoothstep(0.28, 0.92, h));

          float sun = max(dot(d, normalize(vec3(0.75, 0.28, 0.42))), 0.0);
          col += vec3(1.0, 0.78, 0.42) * pow(sun, 5.0) * 0.65;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    return new THREE.Mesh(new THREE.SphereGeometry(72, 32, 20), mat);
  }

  function createBambooCluster(x, z, seed) {
    const group = new THREE.Group();
    group.position.set(x, 0.08, z);

    const stalkMat = new THREE.MeshStandardMaterial({ color: '#456838', roughness: 0.48, metalness: 0.06 });
    const nodeMat = new THREE.MeshStandardMaterial({ color: '#6b8c4e', roughness: 0.55 });
    const leafMat = new THREE.MeshStandardMaterial({
      color: '#4e7c3e',
      roughness: 0.58,
      side: THREE.DoubleSide
    });
    const leafGeo = new THREE.ConeGeometry(0.065, 0.36, 4);
    leafGeo.scale(1.0, 1.0, 0.25);

    const stalks = [
      { ox: -0.22, oz: -0.06, h: 3.35, leanX: 0.05, leanZ: 0.03 },
      { ox: 0.02, oz: 0.08, h: 3.75, leanX: -0.04, leanZ: 0.02 },
      { ox: 0.22, oz: -0.04, h: 3.1, leanX: 0.06, leanZ: -0.04 },
      { ox: -0.08, oz: 0.18, h: 2.65, leanX: -0.05, leanZ: 0.05 }
    ];

    stalks.forEach((st, idx) => {
      const stalkGroup = new THREE.Group();
      stalkGroup.position.set(st.ox, 0, st.oz);
      stalkGroup.rotation.set(st.leanZ, seededHash(seed + idx) * Math.PI, st.leanX);

      const segs = 6;
      const segH = st.h / segs;
      for (let s = 0; s < segs; s++) {
        const rBot = 0.038 * (1 - s * 0.08);
        const rTop = 0.038 * (1 - (s + 1) * 0.08);
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH - 0.015, 10), stalkMat);
        cyl.position.y = s * segH + segH * 0.5;
        stalkGroup.add(cyl);

        if (s > 0) {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(rBot + 0.004, 0.006, 6, 12), nodeMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.y = s * segH;
          stalkGroup.add(ring);
        }

        if (s >= 2) {
          const branches = 3;
          for (let b = 0; b < branches; b++) {
            const ang = (b / branches) * Math.PI * 2 + s * 1.4 + idx;
            const leaf = new THREE.Mesh(leafGeo, leafMat);
            leaf.position.set(Math.cos(ang) * 0.15, s * segH + 0.08, Math.sin(ang) * 0.15);
            leaf.rotation.set(0.85, ang, 0.35);
            stalkGroup.add(leaf);
          }
        }
      }
      group.add(stalkGroup);
    });

    return group;
  }

  function createWashiLantern(x, y, z, cedarMat, bronzeMat) {
    const group = new THREE.Group();
    group.position.set(x, y, z);

    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, WALL_H - y, 8), cedarMat);
    cord.position.y = (WALL_H - y) * 0.5;
    group.add(cord);

    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.06, 18), bronzeMat);
    topCap.position.y = 0.32;
    group.add(topCap);

    const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.06, 18), bronzeMat);
    botCap.position.y = -0.32;
    group.add(botCap);

    const shadeMat = new THREE.MeshStandardMaterial({
      color: '#fff2d6',
      emissive: '#ffaa44',
      emissiveIntensity: 0.92,
      roughness: 0.72
    });
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.6, 20, 1, false), shadeMat);
    group.add(shade);

    for (let i = -2; i <= 2; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.214, 0.006, 6, 20), cedarMat);
      rib.rotation.x = Math.PI / 2;
      rib.position.y = i * 0.11;
      group.add(rib);
    }

    const haloMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {},
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          float a = exp(-d * d * 3.4) * 0.24;
          gl_FragColor = vec4(1.0, 0.72, 0.36, a);
        }
      `
    });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), haloMat);
    halo.position.z = 0.24;
    group.add(halo);

    return group;
  }

  function createAtelierArchitecture() {
    const group = new THREE.Group();

    const hinoki = createHinokiTextures();
    const yakisugi = createYakisugiTextures();
    const plaster = createPlasterTextures();
    const shoji = createShojiTextures();
    const gravel = createRakedGravelTextures();

    const floorMat = new THREE.MeshStandardMaterial({
      map: hinoki.map,
      bumpMap: hinoki.bumpMap,
      bumpScale: 0.025,
      roughnessMap: hinoki.roughnessMap,
      roughness: 0.42,
      metalness: 0.08
    });

    const cedarMat = new THREE.MeshStandardMaterial({
      map: yakisugi.map,
      bumpMap: yakisugi.bumpMap,
      bumpScale: 0.032,
      roughness: 0.56,
      metalness: 0.1
    });

    const warmWoodMat = new THREE.MeshStandardMaterial({
      color: '#5a3a24',
      bumpMap: yakisugi.bumpMap,
      bumpScale: 0.02,
      roughness: 0.52,
      metalness: 0.06
    });

    const bronzeMat = new THREE.MeshStandardMaterial({
      color: '#7a5c3a',
      roughness: 0.34,
      metalness: 0.78
    });

    const plasterMat = new THREE.MeshStandardMaterial({
      map: plaster.map,
      bumpMap: plaster.bumpMap,
      bumpScale: 0.018,
      roughness: 0.86,
      metalness: 0.02
    });

    const shojiMat = new THREE.MeshStandardMaterial({
      map: shoji.map,
      emissiveMap: shoji.emissiveMap,
      emissive: new THREE.Color('#ffba66'),
      emissiveIntensity: 0.58,
      roughness: 0.78
    });

    const gravelMat = new THREE.MeshStandardMaterial({
      map: gravel.map,
      bumpMap: gravel.bumpMap,
      bumpScale: 0.03,
      roughness: 0.92
    });

    const rockMat = new THREE.MeshStandardMaterial({ color: '#3b3938', roughness: 0.76, flatShading: true });
    const mossMat = new THREE.MeshStandardMaterial({ color: '#456134', roughness: 0.92 });

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W - 1.4, ROOM_D), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, Z_CENTER);
    group.add(floor);

    const gravelW = new THREE.Mesh(new THREE.PlaneGeometry(1.1, ROOM_D), gravelMat);
    gravelW.rotation.x = -Math.PI / 2;
    gravelW.position.set(-ROOM_W * 0.5 + 0.55, 0.006, Z_CENTER);
    group.add(gravelW);

    const gravelE = new THREE.Mesh(new THREE.PlaneGeometry(1.1, ROOM_D), gravelMat);
    gravelE.rotation.x = -Math.PI / 2;
    gravelE.position.set(ROOM_W * 0.5 - 0.55, 0.006, Z_CENTER);
    group.add(gravelE);

    const gravelN = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, 1.15), gravelMat);
    gravelN.rotation.x = -Math.PI / 2;
    gravelN.position.set(0, 0.006, Z_MIN + 0.58);
    group.add(gravelN);

    const curbW = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, ROOM_D - 0.8), cedarMat);
    curbW.position.set(-ROOM_W * 0.5 + 1.08, 0.05, Z_CENTER);
    group.add(curbW);

    const curbE = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, ROOM_D - 0.8), cedarMat);
    curbE.position.set(ROOM_W * 0.5 - 1.08, 0.05, Z_CENTER);
    group.add(curbE);

    const stoneSpecs = [
      { x: 5.85, z: -2.2, sx: 0.42, sy: 0.18, sz: 0.34, ry: 0.4 },
      { x: 5.75, z: 0.8, sx: 0.36, sy: 0.14, sz: 0.44, ry: 1.1 },
      { x: 5.9, z: 3.5, sx: 0.48, sy: 0.2, sz: 0.36, ry: 0.7 },
      { x: -5.85, z: 2.1, sx: 0.44, sy: 0.16, sz: 0.34, ry: 0.9 },
      { x: -5.8, z: 4.4, sx: 0.36, sy: 0.14, sz: 0.38, ry: 0.2 }
    ];
    stoneSpecs.forEach((st) => {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 1), rockMat);
      rock.scale.set(st.sx, st.sy, st.sz);
      rock.position.set(st.x, st.sy * 0.45, st.z);
      rock.rotation.y = st.ry;
      group.add(rock);

      const moss = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), mossMat);
      moss.scale.set(st.sx * 1.6, 0.22, st.sz * 1.4);
      moss.position.set(st.x + 0.14, 0.04, st.z + 0.16);
      group.add(moss);
    });

    const northWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, WALL_H), plasterMat);
    northWall.position.set(0, WALL_H * 0.5, Z_MIN);
    group.add(northWall);

    const southWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, WALL_H), plasterMat);
    southWall.rotation.y = Math.PI;
    southWall.position.set(0, WALL_H * 0.5, Z_MAX);
    group.add(southWall);

    const westWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, WALL_H), plasterMat);
    westWall.rotation.y = Math.PI / 2;
    westWall.position.set(-ROOM_W * 0.5, WALL_H * 0.5, Z_CENTER);
    group.add(westWall);

    const eastWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, WALL_H), plasterMat);
    eastWall.rotation.y = -Math.PI / 2;
    eastWall.position.set(ROOM_W * 0.5, WALL_H * 0.5, Z_CENTER);
    group.add(eastWall);

    const dadoH = 1.02;
    const dadoSpecs = [
      { w: ROOM_W, d: 0.08, x: 0, z: Z_MIN + 0.04 },
      { w: ROOM_W, d: 0.08, x: 0, z: Z_MAX - 0.04 },
      { w: 0.08, d: ROOM_D, x: -ROOM_W * 0.5 + 0.04, z: Z_CENTER },
      { w: 0.08, d: ROOM_D, x: ROOM_W * 0.5 - 0.04, z: Z_CENTER }
    ];
    dadoSpecs.forEach((sp) => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(sp.w, dadoH, sp.d), cedarMat);
      panel.position.set(sp.x, dadoH * 0.5, sp.z);
      group.add(panel);
    });

    const eastShojiZs = [-3.6, -0.5, 2.6, 5.4];
    eastShojiZs.forEach((z) => {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 3.1), shojiMat);
      panel.rotation.y = -Math.PI / 2;
      panel.position.set(ROOM_W * 0.5 - 0.07, 2.62, z);
      group.add(panel);
    });

    const westShojiZs = [-4.6, 1.5, 4.7];
    westShojiZs.forEach((z) => {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 3.1), shojiMat);
      panel.rotation.y = Math.PI / 2;
      panel.position.set(-ROOM_W * 0.5 + 0.07, 2.62, z);
      group.add(panel);
    });

    const pillarXs = [-ROOM_W * 0.5 + 0.14, ROOM_W * 0.5 - 0.14];
    const pillarZs = [Z_MIN + 0.18, -3.5, -0.3, 2.9, 5.6, Z_MAX - 0.18];
    pillarZs.forEach((z) => {
      pillarXs.forEach((x) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, WALL_H, 0.28), cedarMat);
        col.position.set(x, WALL_H * 0.5, z);
        group.add(col);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.34), bronzeMat);
        cap.position.set(x, WALL_H - 0.28, z);
        group.add(cap);
      });
    });

    const daisFrame = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.09, 2.2), cedarMat);
    daisFrame.position.set(0, 0.045, -5.05);
    group.add(daisFrame);

    const daisTrim = new THREE.Mesh(new THREE.BoxGeometry(7.28, 0.025, 2.28), bronzeMat);
    daisTrim.position.set(0, 0.095, -5.05);
    group.add(daisTrim);

    const slatCount = 34;
    for (let i = 0; i < slatCount; i++) {
      const sx = -3.45 + (i / (slatCount - 1)) * 6.9;
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.05, 0.09), warmWoodMat);
      slat.position.set(sx, 1.62, -6.58);
      group.add(slat);
    }

    const alcoveHeader = new THREE.Mesh(new THREE.BoxGeometry(7.35, 0.16, 0.22), cedarMat);
    alcoveHeader.position.set(0, 3.16, -6.54);
    group.add(alcoveHeader);

    const plaqueW = 5.4;
    const plaqueH = 1.32;
    const plaqueBacking = new THREE.Mesh(new THREE.BoxGeometry(plaqueW + 0.18, plaqueH + 0.18, 0.12), cedarMat);
    plaqueBacking.position.set(0, 4.02, Z_MIN + 0.12);
    group.add(plaqueBacking);

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(plaqueW, plaqueH),
      new THREE.MeshBasicMaterial({ map: createAttributionPlaqueTexture() })
    );
    plaque.position.set(0, 4.02, Z_MIN + 0.19);
    group.add(plaque);

    const tatamiMat = new THREE.MeshStandardMaterial({ map: createTatamiTexture(), roughness: 0.9 });
    const tatami = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.055, 3.0), tatamiMat);
    tatami.position.set(-4.35, 0.028, -1.725);
    group.add(tatami);

    const mirrorBackdrop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.05, 2.55), cedarMat);
    mirrorBackdrop.position.set(-6.06, 1.525, -1.725);
    group.add(mirrorBackdrop);

    const skyW = 6.2;
    const skyD = 7.4;
    const bandX = (ROOM_W - skyW) * 0.5;
    const bandN = (ROOM_D - skyD) * 0.5;

    const ceilW = new THREE.Mesh(new THREE.BoxGeometry(bandX, 0.24, ROOM_D), cedarMat);
    ceilW.position.set(-(skyW + bandX) * 0.5, WALL_H, Z_CENTER);
    group.add(ceilW);

    const ceilE = new THREE.Mesh(new THREE.BoxGeometry(bandX, 0.24, ROOM_D), cedarMat);
    ceilE.position.set((skyW + bandX) * 0.5, WALL_H, Z_CENTER);
    group.add(ceilE);

    const ceilN = new THREE.Mesh(new THREE.BoxGeometry(skyW, 0.24, bandN), cedarMat);
    ceilN.position.set(0, WALL_H, Z_CENTER - (skyD + bandN) * 0.5);
    group.add(ceilN);

    const ceilS = new THREE.Mesh(new THREE.BoxGeometry(skyW, 0.24, bandN), cedarMat);
    ceilS.position.set(0, WALL_H, Z_CENTER + (skyD + bandN) * 0.5);
    group.add(ceilS);

    for (let z = Z_MIN + 0.8; z <= Z_MAX - 0.8; z += 1.6) {
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W - 0.3, 0.24, 0.16), cedarMat);
      rafter.position.set(0, WALL_H - 0.18, z);
      group.add(rafter);
    }

    for (let x = -skyW * 0.5; x <= skyW * 0.5 + 0.01; x += 0.88) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, skyD + 0.4), warmWoodMat);
      slat.position.set(x, WALL_H + 0.04, Z_CENTER);
      group.add(slat);
    }

    group.add(createWashiLantern(-3.2, 3.65, -3.5, cedarMat, bronzeMat));
    group.add(createWashiLantern(3.2, 3.65, -3.5, cedarMat, bronzeMat));
    group.add(createWashiLantern(-3.4, 3.7, 2.2, cedarMat, bronzeMat));
    group.add(createWashiLantern(3.4, 3.7, 2.2, cedarMat, bronzeMat));

    group.add(createBambooCluster(-5.55, -5.85, 11));
    group.add(createBambooCluster(5.55, -5.85, 29));
    group.add(createBambooCluster(5.75, 4.9, 47));

    const sunbeamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {},
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        void main() {
          float edgeX = pow(sin(vUv.x * 3.14159265), 1.6);
          float fadeY = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.6, 1.0, vUv.y));
          gl_FragColor = vec4(1.0, 0.78, 0.46, edgeX * fadeY * 0.095);
        }
      `
    });

    const beamSpecs = [
      { x: 3.1, y: 2.25, z: -2.6, w: 2.5, h: 6.2, rz: 0.62, ry: 0.08 },
      { x: 2.9, y: 2.25, z: 0.6, w: 2.6, h: 6.2, rz: 0.62, ry: -0.05 },
      { x: 3.0, y: 2.25, z: 3.6, w: 2.4, h: 6.0, rz: 0.62, ry: 0.04 },
      { x: -0.4, y: 2.6, z: -1.4, w: 3.4, h: 5.8, rz: 0.36, ry: 0.32 }
    ];
    beamSpecs.forEach((b) => {
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(b.w, b.h), sunbeamMat);
      plane.position.set(b.x, b.y, b.z);
      plane.rotation.set(0, b.ry, b.rz);
      group.add(plane);
    });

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

    return new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.056,
      map: new THREE.CanvasTexture(c),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }));
  }

  AFRAME.registerComponent('vrmc-atelier-world', {
    init() {
      const root = this.el.object3D;
      this.motes = createGoldenMotesAndPetals();
      root.add(createGoldenHourSkyDome());
      root.add(createAtelierArchitecture());
      root.add(this.motes);

      const sceneEl = this.el.sceneEl;
      const attachValidation = () => {
        const portals = sceneEl.components && sceneEl.components['aw-portals'];
        if (!portals) return;
        portals.validate = ({ x, y, z }) =>
          Math.abs(y) < 0.5 &&
          Math.abs(x) <= 4.0 &&
          z >= -3.6 &&
          z <= 4.6 &&
          Math.hypot(x, z - 3.6) >= 2.0;
      };
      if (sceneEl.hasLoaded) attachValidation();
      else sceneEl.addEventListener('loaded', attachValidation, { once: true });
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
