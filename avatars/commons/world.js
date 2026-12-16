(function () {
  const THREE = AFRAME.THREE;
  const ROOM_W = 16.4;
  const Z_MIN = -8.4;
  const Z_MAX = 9.4;
  const ROOM_D = Z_MAX - Z_MIN;
  const Z_CENTER = (Z_MIN + Z_MAX) * 0.5;
  const WALL_H = 5.6;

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

  function createTravertineTextures() {
    const size = 1024;
    const albedoC = document.createElement('canvas');
    const bumpC = document.createElement('canvas');
    const roughC = document.createElement('canvas');
    albedoC.width = bumpC.width = roughC.width = size;
    albedoC.height = bumpC.height = roughC.height = size;

    const aCtx = albedoC.getContext('2d');
    const bCtx = bumpC.getContext('2d');
    const rCtx = roughC.getContext('2d');

    aCtx.fillStyle = '#ddd3c1';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#8a8a8a';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#6c6c6c';
    rCtx.fillRect(0, 0, size, size);

    const grid = 4;
    const cell = size / grid;
    for (let gx = 0; gx < grid; gx++) {
      for (let gy = 0; gy < grid; gy++) {
        const x = gx * cell;
        const y = gy * cell;
        const v = seededHash(gx * 29 + gy * 13);
        const d = Math.round((v - 0.5) * 18);
        aCtx.fillStyle = `rgb(${224 + d},${213 + d},${194 + d})`;
        aCtx.fillRect(x + 2, y + 2, cell - 4, cell - 4);

        const rv = 94 + Math.round((v - 0.5) * 38);
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fillRect(x + 2, y + 2, cell - 4, cell - 4);

        for (let k = 0; k < 14; k++) {
          const vy = y + 10 + seededHash(gx * 7 + gy * 11 + k * 5.3) * (cell - 20);
          aCtx.strokeStyle = k % 2 === 0 ? 'rgba(162, 144, 118, 0.14)' : 'rgba(255, 250, 240, 0.16)';
          aCtx.lineWidth = 2 + (k % 4);
          aCtx.beginPath();
          aCtx.moveTo(x + 4, vy);
          aCtx.bezierCurveTo(
            x + cell * 0.35, vy + (seededHash(k * 9.1) - 0.5) * 16,
            x + cell * 0.65, vy + (seededHash(k * 13.7) - 0.5) * 16,
            x + cell - 4, vy + (seededHash(k * 4.3) - 0.5) * 10
          );
          aCtx.stroke();
        }
      }
    }

    for (let i = 0; i < 4200; i++) {
      const fx = seededHash(i * 3.7) * size;
      const fy = seededHash(i * 9.3) * size;
      const fSize = 1 + seededHash(i * 5.1) * 3.2;
      const pick = seededHash(i * 11.7);
      if (pick > 0.66) aCtx.fillStyle = 'rgba(255, 252, 246, 0.24)';
      else if (pick > 0.33) aCtx.fillStyle = 'rgba(155, 138, 114, 0.20)';
      else aCtx.fillStyle = 'rgba(104, 92, 76, 0.14)';
      aCtx.fillRect(fx, fy, fSize, fSize);
      bCtx.fillStyle = pick > 0.5 ? 'rgba(175,175,175,0.16)' : 'rgba(85,85,85,0.18)';
      bCtx.fillRect(fx, fy, fSize, fSize);
    }

    aCtx.strokeStyle = 'rgba(128, 114, 94, 0.58)';
    aCtx.lineWidth = 3;
    bCtx.strokeStyle = '#2c2c2c';
    bCtx.lineWidth = 4;
    rCtx.strokeStyle = '#d8d8d8';
    rCtx.lineWidth = 4;
    for (let i = 0; i <= grid; i++) {
      const p = i * cell;
      for (const ctx of [aCtx, bCtx, rCtx]) {
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, size);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(size, p);
        ctx.stroke();
      }
    }

    const map = new THREE.CanvasTexture(albedoC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(4.5, 4.8);
    map.anisotropy = 8;

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(4.5, 4.8);
    bumpMap.anisotropy = 8;

    const roughnessMap = new THREE.CanvasTexture(roughC);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(4.5, 4.8);
    roughnessMap.anisotropy = 8;

    return { map, bumpMap, roughnessMap };
  }

  function createLimestoneTextures() {
    const size = 512;
    const albedoC = document.createElement('canvas');
    const bumpC = document.createElement('canvas');
    albedoC.width = bumpC.width = size;
    albedoC.height = bumpC.height = size;
    const aCtx = albedoC.getContext('2d');
    const bCtx = bumpC.getContext('2d');

    aCtx.fillStyle = '#e7dfd0';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#828282';
    bCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 42; i++) {
      const y = (i / 42) * size;
      aCtx.fillStyle = i % 2 === 0 ? 'rgba(255, 250, 240, 0.14)' : 'rgba(182, 166, 142, 0.11)';
      aCtx.fillRect(0, y, size, 6 + (i % 5) * 2);
    }

    for (let i = 0; i < 2800; i++) {
      const x = seededHash(i * 4.1) * size;
      const y = seededHash(i * 8.7) * size;
      const bright = seededHash(i * 2.9) > 0.5;
      aCtx.fillStyle = bright ? 'rgba(255,252,246,0.1)' : 'rgba(138,124,104,0.09)';
      aCtx.fillRect(x, y, 2.2, 1.5);
      bCtx.fillStyle = bright ? 'rgba(176,176,176,0.22)' : 'rgba(84,84,84,0.22)';
      bCtx.fillRect(x, y, 2.2, 1.5);
    }

    aCtx.strokeStyle = 'rgba(164, 150, 128, 0.34)';
    aCtx.lineWidth = 2;
    bCtx.strokeStyle = '#424242';
    bCtx.lineWidth = 3;
    for (let row = 1; row < 4; row++) {
      const y = (row / 4) * size;
      for (const ctx of [aCtx, bCtx]) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      }
    }

    const map = new THREE.CanvasTexture(albedoC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(4, 1.8);

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(4, 1.8);

    return { map, bumpMap };
  }

  function createAlcovePlaqueTexture(eyebrow, title, details, accent) {
    const c = document.createElement('canvas');
    c.width = 1600;
    c.height = 360;
    const ctx = c.getContext('2d');

    drawRoundedRect(ctx, 10, 10, 1580, 340, 20);
    ctx.fillStyle = '#eee6d8';
    ctx.fill();

    ctx.lineWidth = 5;
    ctx.strokeStyle = '#c4b59c';
    ctx.stroke();

    ctx.fillStyle = accent;
    drawRoundedRect(ctx, 34, 44, 14, 272, 7);
    ctx.fill();

    ctx.fillStyle = accent;
    ctx.font = '700 28px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(eyebrow, 76, 94);

    ctx.fillStyle = '#1f2833';
    ctx.font = '800 66px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(title, 76, 184);

    ctx.fillStyle = '#5c6672';
    ctx.font = '500 32px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(details, 76, 268);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function createPavilionHeaderTexture() {
    const c = document.createElement('canvas');
    c.width = 1800;
    c.height = 290;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 1800, 290);
    grad.addColorStop(0, '#1d252e');
    grad.addColorStop(1, '#26313d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1800, 290);

    const bar = ctx.createLinearGradient(0, 0, 1800, 0);
    bar.addColorStop(0, '#10b981');
    bar.addColorStop(0.5, '#c9a66b');
    bar.addColorStop(1, '#8b5cf6');
    ctx.fillStyle = bar;
    ctx.fillRect(0, 274, 1800, 16);

    ctx.fillStyle = '#f8f5ef';
    ctx.font = '800 84px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('O P E N   C O M M O N S', 900, 118);

    ctx.fillStyle = '#c8d2dc';
    ctx.font = '500 32px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('CC0 1.0 Public Domain Avatar Conservatory', 900, 206);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function createInfoPanelTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1100;
    const ctx = c.getContext('2d');

    drawRoundedRect(ctx, 14, 14, 996, 1072, 24);
    ctx.fillStyle = '#eee6d8';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#c4b59c';
    ctx.stroke();

    ctx.fillStyle = '#1f2833';
    ctx.font = '800 48px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('COLLECTION INDEX', 68, 96);

    ctx.fillStyle = '#c9a66b';
    ctx.fillRect(68, 138, 888, 4);

    ctx.fillStyle = '#53606e';
    ctx.font = '500 28px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('All five avatars in this conservatory are', 68, 198);
    ctx.fillText('released under CC0 1.0 Public Domain.', 68, 238);

    const sections = [
      { y: 342, color: '#10b981', tag: 'WEST ALCOVE', name: 'ToxSam · Polygonal Mind', desc: 'Orion & Aurora · VRM 0.x · CC0' },
      { y: 562, color: '#3b82f6', tag: 'NORTH ALCOVE', name: 'Tom\u00e1s Laulh\u00e9 · Quaternius', desc: 'RobotExpressive · Open GLB · CC0' },
      { y: 782, color: '#8b5cf6', tag: 'EAST ALCOVE', name: 'Polygonal Mind · 100Avatars R2', desc: 'MoonGirl & SharkPerson · CC0' }
    ];

    sections.forEach((sec) => {
      ctx.fillStyle = sec.color;
      ctx.fillRect(68, sec.y - 34, 10, 140);

      ctx.font = '700 24px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillText(sec.tag, 98, sec.y - 16);

      ctx.fillStyle = '#1f2833';
      ctx.font = '700 38px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillText(sec.name, 98, sec.y + 34);

      ctx.fillStyle = '#5c6672';
      ctx.font = '500 28px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillText(sec.desc, 98, sec.y + 84);
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function createConservatorySkyDome() {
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
        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 horizon = vec3(0.99, 0.91, 0.78);
          vec3 mid = vec3(0.46, 0.74, 0.94);
          vec3 zenith = vec3(0.16, 0.44, 0.78);
          vec3 col = mix(horizon, mid, smoothstep(0.0, 0.34, h));
          col = mix(col, zenith, smoothstep(0.32, 0.92, h));

          float sun = max(dot(d, normalize(vec3(0.55, 0.62, 0.56))), 0.0);
          col += vec3(1.0, 0.94, 0.76) * pow(sun, 10.0) * 0.55;

          float c1 = sin(d.x * 5.0 + time * 0.05) * cos(d.z * 4.5 - time * 0.03);
          float c2 = sin(d.x * 11.0 - d.z * 8.0 + time * 0.04);
          float cloud = smoothstep(0.28, 0.78, c1 * 0.6 + c2 * 0.4) * smoothstep(0.12, 0.45, h);
          col = mix(col, vec3(1.0, 0.98, 0.94), cloud * 0.32);

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(85, 36, 24), mat);
    return { mesh, mat };
  }

  function createBotanicalPlanter(x, z, seed, stoneMat, brassMat) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.54, 1.72), stoneMat);
    base.position.y = 0.27;
    group.add(base);

    const lip = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 1.8), brassMat);
    lip.position.y = 0.55;
    group.add(lip);

    const soil = new THREE.Mesh(
      new THREE.BoxGeometry(1.54, 0.08, 1.54),
      new THREE.MeshStandardMaterial({ color: '#3b352d', roughness: 0.95 })
    );
    soil.position.y = 0.52;
    group.add(soil);

    const pebbleMat = new THREE.MeshStandardMaterial({ color: '#5c5850', roughness: 0.72, flatShading: true });
    for (let p = 0; p < 8; p++) {
      const px = (seededHash(seed + p * 3.1) - 0.5) * 1.15;
      const pz = (seededHash(seed + p * 7.3) - 0.5) * 1.15;
      const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), pebbleMat);
      pebble.scale.set(1.2, 0.5, 0.9);
      pebble.position.set(px, 0.57, pz);
      group.add(pebble);
    }

    const frondGeo = new THREE.ConeGeometry(0.18, 1.15, 5);
    frondGeo.scale(1.0, 1.0, 0.16);
    frondGeo.translate(0, 0.57, 0);

    const leafColors = ['#2d6b47', '#3d8255', '#4f915d', '#25563a'];
    const leafMats = leafColors.map((c) => new THREE.MeshStandardMaterial({
      color: c,
      roughness: 0.58,
      metalness: 0.04,
      side: THREE.DoubleSide
    }));

    const rings = [
      { count: 10, tilt: 0.95, scale: 0.95, y: 0.56 },
      { count: 8, tilt: 0.58, scale: 1.25, y: 0.58 },
      { count: 5, tilt: 0.26, scale: 1.48, y: 0.60 }
    ];

    rings.forEach((ring, ri) => {
      for (let i = 0; i < ring.count; i++) {
        const a = (i / ring.count) * Math.PI * 2 + ri * 0.55 + seed * 0.2;
        const frond = new THREE.Mesh(frondGeo, leafMats[(i + ri) % leafMats.length]);
        const j = 0.85 + seededHash(seed + ri * 17 + i * 5) * 0.3;
        frond.position.set(Math.cos(a) * 0.14, ring.y, Math.sin(a) * 0.14);
        frond.rotation.order = 'YXZ';
        frond.rotation.y = -a + Math.PI / 2;
        frond.rotation.x = ring.tilt * j;
        frond.scale.setScalar(ring.scale * j);
        group.add(frond);
      }
    });

    return group;
  }

  function createAlcoveArchFrame(x, z, rotY, spanW, archH, stoneMat, bronzeMat, accentHex) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotY;

    const half = spanW * 0.5;
    const pilasterH = archH;
    const accentMat = new THREE.MeshBasicMaterial({ color: accentHex });

    for (const side of [-1, 1]) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.46, pilasterH, 0.44), stoneMat);
      pilaster.position.set(side * half, pilasterH * 0.5, 0.18);
      group.add(pilaster);

      const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.52), bronzeMat);
      base.position.set(side * half, 0.11, 0.18);
      group.add(base);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.52), bronzeMat);
      cap.position.set(side * half, pilasterH, 0.18);
      group.add(cap);
    }

    const archRadius = half;
    const archGeo = new THREE.TorusGeometry(archRadius, 0.12, 10, 32, Math.PI);
    const arch = new THREE.Mesh(archGeo, bronzeMat);
    arch.scale.set(1, 0.38, 1);
    arch.position.set(0, pilasterH, 0.22);
    group.add(arch);

    const accentStrip = new THREE.Mesh(new THREE.BoxGeometry(spanW - 0.55, 0.045, 0.06), accentMat);
    accentStrip.position.set(0, pilasterH - 0.12, 0.06);
    group.add(accentStrip);

    const beamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color('#fff2d6') }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float fadeV = smoothstep(0.0, 0.85, vUv.y) * (1.0 - smoothstep(0.92, 1.0, vUv.y));
          float fadeH = sin(vUv.x * 3.14159265);
          gl_FragColor = vec4(uColor, fadeV * fadeH * 0.065);
        }
      `
    });
    const wash = new THREE.Mesh(new THREE.PlaneGeometry(spanW - 0.9, 2.4), beamMat);
    wash.position.set(0, 1.3, 0.42);
    group.add(wash);

    return group;
  }

  function createPavilionArchitecture() {
    const group = new THREE.Group();

    const floorTex = createTravertineTextures();
    const wallTex = createLimestoneTextures();

    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex.map,
      bumpMap: floorTex.bumpMap,
      bumpScale: 0.022,
      roughnessMap: floorTex.roughnessMap,
      roughness: 0.38,
      metalness: 0.08
    });

    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex.map,
      bumpMap: wallTex.bumpMap,
      bumpScale: 0.018,
      roughness: 0.84,
      metalness: 0.02
    });

    const stoneMat = new THREE.MeshStandardMaterial({
      color: '#d8cebc',
      bumpMap: wallTex.bumpMap,
      bumpScale: 0.015,
      roughness: 0.72,
      metalness: 0.05
    });

    const bronzeMat = new THREE.MeshStandardMaterial({
      color: '#5c4b39',
      roughness: 0.34,
      metalness: 0.74
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: '#c8a66a',
      roughness: 0.28,
      metalness: 0.84
    });

    const cofferMat = new THREE.MeshStandardMaterial({
      color: '#eee7da',
      roughness: 0.82
    });

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, Z_CENTER);
    group.add(floor);

    const inlayY = 0.006;
    const brassStripSpecs = [
      { w: 0.09, d: 13.4, x: 0, z: 0.0 },
      { w: 13.0, d: 0.09, x: 0, z: 0.0 },
      { w: 5.6, d: 0.08, x: 0, z: -2.8 },
      { w: 5.6, d: 0.08, x: 0, z: 2.8 },
      { w: 0.08, d: 5.6, x: -2.8, z: 0.0 },
      { w: 0.08, d: 5.6, x: 2.8, z: 0.0 }
    ];
    brassStripSpecs.forEach((sp) => {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(sp.w, sp.d), brassMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(sp.x, inlayY, sp.z);
      group.add(strip);
    });

    const centerRing = new THREE.Mesh(new THREE.RingGeometry(1.52, 1.62, 64), brassMat);
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.set(0, inlayY + 0.002, 0);
    group.add(centerRing);

    const northWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, WALL_H), wallMat);
    northWall.position.set(0, WALL_H * 0.5, Z_MIN);
    group.add(northWall);

    const southWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, WALL_H), wallMat);
    southWall.rotation.y = Math.PI;
    southWall.position.set(0, WALL_H * 0.5, Z_MAX);
    group.add(southWall);

    const westWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, WALL_H), wallMat);
    westWall.rotation.y = Math.PI / 2;
    westWall.position.set(-ROOM_W * 0.5, WALL_H * 0.5, Z_CENTER);
    group.add(westWall);

    const eastWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, WALL_H), wallMat);
    eastWall.rotation.y = -Math.PI / 2;
    eastWall.position.set(ROOM_W * 0.5, WALL_H * 0.5, Z_CENTER);
    group.add(eastWall);

    const baseboardSpecs = [
      { w: ROOM_W, d: 0.1, x: 0, z: Z_MIN + 0.05 },
      { w: ROOM_W, d: 0.1, x: 0, z: Z_MAX - 0.05 },
      { w: 0.1, d: ROOM_D, x: -ROOM_W * 0.5 + 0.05, z: Z_CENTER },
      { w: 0.1, d: ROOM_D, x: ROOM_W * 0.5 - 0.05, z: Z_CENTER }
    ];
    baseboardSpecs.forEach((sp) => {
      const board = new THREE.Mesh(new THREE.BoxGeometry(sp.w, 0.24, sp.d), stoneMat);
      board.position.set(sp.x, 0.12, sp.z);
      group.add(board);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(sp.w, 0.04, sp.d + 0.02), brassMat);
      rail.position.set(sp.x, 0.25, sp.z);
      group.add(rail);
    });

    group.add(createAlcoveArchFrame(-ROOM_W * 0.5, 0, Math.PI / 2, 7.6, 3.85, stoneMat, bronzeMat, '#10b981'));
    group.add(createAlcoveArchFrame(0, Z_MIN, 0, 4.7, 3.62, stoneMat, bronzeMat, '#3b82f6'));
    group.add(createAlcoveArchFrame(0, Z_MAX, Math.PI, 4.4, 3.65, stoneMat, bronzeMat, '#10b981'));
    group.add(createAlcoveArchFrame(ROOM_W * 0.5, 0, -Math.PI / 2, 7.6, 3.85, stoneMat, bronzeMat, '#8b5cf6'));

    const skyW = 8.4;
    const skyD = 9.2;
    const bandX = (ROOM_W - skyW) * 0.5;
    const bandZ = (ROOM_D - skyD) * 0.5;

    const ceilW = new THREE.Mesh(new THREE.BoxGeometry(bandX, 0.3, ROOM_D), cofferMat);
    ceilW.position.set(-(skyW + bandX) * 0.5, WALL_H, Z_CENTER);
    group.add(ceilW);

    const ceilE = new THREE.Mesh(new THREE.BoxGeometry(bandX, 0.3, ROOM_D), cofferMat);
    ceilE.position.set((skyW + bandX) * 0.5, WALL_H, Z_CENTER);
    group.add(ceilE);

    const ceilN = new THREE.Mesh(new THREE.BoxGeometry(skyW, 0.3, bandZ), cofferMat);
    ceilN.position.set(0, WALL_H, Z_CENTER - (skyD + bandZ) * 0.5);
    group.add(ceilN);

    const ceilS = new THREE.Mesh(new THREE.BoxGeometry(skyW, 0.3, bandZ), cofferMat);
    ceilS.position.set(0, WALL_H, Z_CENTER + (skyD + bandZ) * 0.5);
    group.add(ceilS);

    const frameN = new THREE.Mesh(new THREE.BoxGeometry(skyW + 0.36, 0.38, 0.2), bronzeMat);
    frameN.position.set(0, WALL_H - 0.02, Z_CENTER - skyD * 0.5);
    group.add(frameN);

    const frameS = new THREE.Mesh(new THREE.BoxGeometry(skyW + 0.36, 0.38, 0.2), bronzeMat);
    frameS.position.set(0, WALL_H - 0.02, Z_CENTER + skyD * 0.5);
    group.add(frameS);

    const frameW = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.38, skyD + 0.36), bronzeMat);
    frameW.position.set(-skyW * 0.5, WALL_H - 0.02, Z_CENTER);
    group.add(frameW);

    const frameE = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.38, skyD + 0.36), bronzeMat);
    frameE.position.set(skyW * 0.5, WALL_H - 0.02, Z_CENTER);
    group.add(frameE);

    const vaultArcGeo = new THREE.TorusGeometry(skyW * 0.5, 0.095, 10, 36, Math.PI);
    const ribCount = 5;
    for (let i = 0; i < ribCount; i++) {
      const rz = Z_CENTER - skyD * 0.5 + (i / (ribCount - 1)) * skyD;
      const rib = new THREE.Mesh(vaultArcGeo, bronzeMat);
      rib.scale.set(1, 0.44, 1);
      rib.position.set(0, WALL_H + 0.05, rz);
      group.add(rib);
    }

    const purlinAngles = [0.22, 0.5, 0.78];
    purlinAngles.forEach((f) => {
      const ang = f * Math.PI;
      const px = Math.cos(ang) * (skyW * 0.5);
      const py = WALL_H + 0.05 + Math.sin(ang) * (skyW * 0.5 * 0.44);
      const purlin = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, skyD), bronzeMat);
      purlin.position.set(px, py, Z_CENTER);
      group.add(purlin);
    });

    const glassMat = new THREE.MeshBasicMaterial({
      color: '#dcefff',
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const vaultGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(skyW * 0.5, skyW * 0.5, skyD, 28, 1, true, 0, Math.PI),
      glassMat
    );
    vaultGlass.rotation.x = Math.PI / 2;
    vaultGlass.rotation.z = Math.PI / 2;
    vaultGlass.scale.set(1, 1, 0.44);
    vaultGlass.position.set(0, WALL_H + 0.05, Z_CENTER);
    group.add(vaultGlass);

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
          float edgeX = pow(sin(vUv.x * 3.14159265), 1.7);
          float fadeY = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.65, 1.0, vUv.y));
          gl_FragColor = vec4(1.0, 0.92, 0.72, edgeX * fadeY * 0.11);
        }
      `
    });
    const beamOffsets = [
      { x: -1.6, z: -1.8, w: 2.8 },
      { x: 1.5, z: 0.4, w: 3.1 },
      { x: -0.6, z: 2.8, w: 2.6 }
    ];
    beamOffsets.forEach((b) => {
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(b.w, 7.6), sunbeamMat);
      shaft.position.set(b.x, 3.4, b.z);
      shaft.rotation.set(0, 0.35, 0.34);
      group.add(shaft);
    });

    const westPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 1.0),
      new THREE.MeshBasicMaterial({
        map: createAlcovePlaqueTexture('CREATOR ALCOVE · CC0', 'ToxSam · Polygonal Mind', 'Orion & Aurora · CC0 1.0 Public Domain', '#10b981')
      })
    );
    westPlaque.rotation.y = Math.PI / 2;
    westPlaque.position.set(-ROOM_W * 0.5 + 0.08, 3.25, 0);
    group.add(westPlaque);

    const northPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(4.1, 0.93),
      new THREE.MeshBasicMaterial({
        map: createAlcovePlaqueTexture('CREATOR ALCOVE · CC0', 'Tom\u00e1s Laulh\u00e9 · Quaternius', 'RobotExpressive · Open GLB · CC0 1.0', '#3b82f6')
      })
    );
    northPlaque.position.set(0, 3.02, Z_MIN + 0.08);
    group.add(northPlaque);

    const eastPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 1.0),
      new THREE.MeshBasicMaterial({
        map: createAlcovePlaqueTexture('CREATOR ALCOVE · CC0', 'Polygonal Mind · 100Avatars R2', 'MoonGirl & SharkPerson · CC0 1.0 Public Domain', '#8b5cf6')
      })
    );
    eastPlaque.rotation.y = -Math.PI / 2;
    eastPlaque.position.set(ROOM_W * 0.5 - 0.08, 3.25, 0);
    group.add(eastPlaque);

    const headerSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 0.84),
      new THREE.MeshBasicMaterial({ map: createPavilionHeaderTexture() })
    );
    headerSign.position.set(0, 5.14, Z_MIN + 0.1);
    group.add(headerSign);

    const infoPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 2.25),
      new THREE.MeshBasicMaterial({ map: createInfoPanelTexture() })
    );
    infoPanel.position.set(4.55, 1.78, Z_MIN + 0.08);
    group.add(infoPanel);

    const mirrorPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.1, 0.55), stoneMat);
    mirrorPlinth.position.set(-4.45, 0.05, -7.85);
    group.add(mirrorPlinth);

    const mirrorTrim = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.025, 0.58), brassMat);
    mirrorTrim.position.set(-4.45, 0.105, -7.85);
    group.add(mirrorTrim);

    group.add(createBotanicalPlanter(-6.95, -7.1, 3, stoneMat, brassMat));
    group.add(createBotanicalPlanter(6.95, -7.1, 17, stoneMat, brassMat));
    group.add(createBotanicalPlanter(-6.95, 7.9, 31, stoneMat, brassMat));
    group.add(createBotanicalPlanter(6.95, 7.9, 43, stoneMat, brassMat));

    return group;
  }

  function createSunlitMotes() {
    const count = 130;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 10.5;
      pos[i * 3 + 1] = 0.6 + Math.random() * 5.2;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 11.5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,250,235,1)');
    g.addColorStop(0.4, 'rgba(255,236,196,0.55)');
    g.addColorStop(1, 'rgba(255,230,180,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);

    return new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.052,
      opacity: 0.62,
      map: new THREE.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: '#ffe8b8'
    }));
  }

  AFRAME.registerComponent('commons-pavilion-world', {
    init() {
      const root = this.el.object3D;
      this.sky = createConservatorySkyDome();
      this.motes = createSunlitMotes();
      root.add(this.sky.mesh);
      root.add(createPavilionArchitecture());
      root.add(this.motes);

      const sceneEl = this.el.sceneEl;
      const attachValidation = () => {
        const portals = sceneEl.components && sceneEl.components['aw-portals'];
        if (!portals) return;
        portals.validate = ({ x, y, z }) =>
          Math.abs(y) < 0.5 &&
          Math.abs(x) <= 5.5 &&
          z >= -5.6 &&
          z <= 5.5 &&
          Math.hypot(x, z - 5.1) >= 2.1;
      };
      if (sceneEl.hasLoaded) attachValidation();
      else sceneEl.addEventListener('loaded', attachValidation, { once: true });
    },
    tick(t, dt) {
      const sec = t / 1000;
      if (this.sky) this.sky.mat.uniforms.time.value = sec;
      if (this.motes) {
        const attr = this.motes.geometry.attributes.position;
        const step = Math.min(dt, 100) / 1000;
        for (let i = 0; i < attr.count; i++) {
          let y = attr.getY(i) + step * (0.06 + (i % 4) * 0.02);
          const x = attr.getX(i) + Math.sin(sec * 0.5 + i) * step * 0.03;
          if (y > 5.8) y = 0.6;
          attr.setXYZ(i, x, y, attr.getZ(i));
        }
        attr.needsUpdate = true;
      }
    }
  });
})();
