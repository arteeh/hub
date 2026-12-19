(function () {
  const THREE = AFRAME.THREE;
  const ROOM_W = 16.4;
  const Z_MIN = -8.4;
  const Z_MAX = 9.4;
  const ROOM_D = Z_MAX - Z_MIN;
  const Z_CENTER = (Z_MIN + Z_MAX) * 0.5;
  const WALL_H = 5.6;
  const SUN_DIR = [7, 15, 5];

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

  function createTravertineTextures(G) {
    const size = 1024;
    const albedoC = document.createElement('canvas');
    const bumpC = document.createElement('canvas');
    const roughC = document.createElement('canvas');
    albedoC.width = bumpC.width = roughC.width = size;
    albedoC.height = bumpC.height = roughC.height = size;

    const aCtx = albedoC.getContext('2d');
    const bCtx = bumpC.getContext('2d');
    const rCtx = roughC.getContext('2d');

    aCtx.fillStyle = '#dfd0b8';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#929292';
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
        aCtx.fillStyle = `rgb(${224 + d},${208 + d},${182 + d})`;
        aCtx.fillRect(x + 2, y + 2, cell - 4, cell - 4);

        const rv = 94 + Math.round((v - 0.5) * 38);
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fillRect(x + 2, y + 2, cell - 4, cell - 4);

        const bv = 148 + Math.round((v - 0.5) * 16);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(x + 3, y + 3, cell - 6, cell - 6);

        for (let k = 0; k < 14; k++) {
          const vy = y + 10 + seededHash(gx * 7 + gy * 11 + k * 5.3) * (cell - 20);
          aCtx.strokeStyle = k % 2 === 0 ? 'rgba(154, 136, 110, 0.16)' : 'rgba(248, 240, 226, 0.16)';
          aCtx.lineWidth = 2 + (k % 4);
          aCtx.beginPath();
          aCtx.moveTo(x + 4, vy);
          aCtx.bezierCurveTo(
            x + cell * 0.35,
            vy + (seededHash(k * 9.1) - 0.5) * 16,
            x + cell * 0.65,
            vy + (seededHash(k * 13.7) - 0.5) * 16,
            x + cell - 4,
            vy + (seededHash(k * 4.3) - 0.5) * 10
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
      if (pick > 0.66) aCtx.fillStyle = 'rgba(250, 244, 234, 0.22)';
      else if (pick > 0.33) aCtx.fillStyle = 'rgba(150, 132, 108, 0.20)';
      else aCtx.fillStyle = 'rgba(102, 90, 74, 0.15)';
      aCtx.fillRect(fx, fy, fSize, fSize);
      bCtx.fillStyle = pick > 0.5 ? 'rgba(182,182,182,0.18)' : 'rgba(82,82,82,0.20)';
      bCtx.fillRect(fx, fy, fSize, fSize);
    }

    aCtx.strokeStyle = 'rgba(122, 108, 88, 0.62)';
    aCtx.lineWidth = 3;
    bCtx.strokeStyle = '#1e1e1e';
    bCtx.lineWidth = 5;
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

    const repeat = [4.5, 4.8];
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

    const normalMap = G.createNormalMapFromCanvas(bumpC, 2.5, repeat);

    return { map, bumpMap, roughnessMap, normalMap };
  }

  function createLimestoneTextures(G) {
    const size = 512;
    const albedoC = document.createElement('canvas');
    const bumpC = document.createElement('canvas');
    albedoC.width = bumpC.width = size;
    albedoC.height = bumpC.height = size;
    const aCtx = albedoC.getContext('2d');
    const bCtx = bumpC.getContext('2d');

    aCtx.fillStyle = '#e6dac6';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#888888';
    bCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 42; i++) {
      const y = (i / 42) * size;
      aCtx.fillStyle = i % 2 === 0 ? 'rgba(250, 244, 232, 0.14)' : 'rgba(176, 160, 136, 0.12)';
      aCtx.fillRect(0, y, size, 6 + (i % 5) * 2);
    }

    for (let i = 0; i < 2800; i++) {
      const x = seededHash(i * 4.1) * size;
      const y = seededHash(i * 8.7) * size;
      const bright = seededHash(i * 2.9) > 0.5;
      aCtx.fillStyle = bright ? 'rgba(252,248,240,0.1)' : 'rgba(134,120,100,0.09)';
      aCtx.fillRect(x, y, 2.2, 1.5);
      bCtx.fillStyle = bright ? 'rgba(182,182,182,0.24)' : 'rgba(82,82,82,0.24)';
      bCtx.fillRect(x, y, 2.2, 1.5);
    }

    aCtx.strokeStyle = 'rgba(154, 140, 118, 0.42)';
    aCtx.lineWidth = 2;
    bCtx.strokeStyle = '#2c2c2c';
    bCtx.lineWidth = 4;
    for (let row = 1; row < 4; row++) {
      const y = (row / 4) * size;
      for (const ctx of [aCtx, bCtx]) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      }
    }

    const repeat = [4, 1.8];
    const map = new THREE.CanvasTexture(albedoC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repeat[0], repeat[1]);

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(repeat[0], repeat[1]);

    const normalMap = G.createNormalMapFromCanvas(bumpC, 2.0, repeat);

    return { map, bumpMap, normalMap };
  }

  function createAlcovePlaqueTexture(eyebrow, title, details, accent) {
    const c = document.createElement('canvas');
    c.width = 1600;
    c.height = 360;
    const ctx = c.getContext('2d');

    drawRoundedRect(ctx, 10, 10, 1580, 340, 20);
    const bg = ctx.createLinearGradient(0, 0, 0, 360);
    bg.addColorStop(0, '#ebe2d0');
    bg.addColorStop(1, '#ddd1bc');
    ctx.fillStyle = bg;
    ctx.fill();

    ctx.lineWidth = 6;
    ctx.strokeStyle = '#9c8b70';
    ctx.stroke();

    ctx.fillStyle = accent;
    drawRoundedRect(ctx, 34, 44, 14, 272, 7);
    ctx.fill();

    ctx.fillStyle = accent;
    ctx.font = '700 28px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(eyebrow, 76, 94);

    ctx.fillStyle = '#18202a';
    ctx.font = '800 66px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(title, 76, 184);

    ctx.fillStyle = '#475361';
    ctx.font = '600 32px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(details, 76, 268);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createPavilionHeaderTexture() {
    const c = document.createElement('canvas');
    c.width = 1800;
    c.height = 290;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 1800, 290);
    grad.addColorStop(0, '#1a222b');
    grad.addColorStop(1, '#242f3b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1800, 290);

    const bar = ctx.createLinearGradient(0, 0, 1800, 0);
    bar.addColorStop(0, '#10b981');
    bar.addColorStop(0.5, '#c9a66b');
    bar.addColorStop(1, '#8b5cf6');
    ctx.fillStyle = bar;
    ctx.fillRect(0, 274, 1800, 16);

    ctx.fillStyle = '#f6f2ea';
    ctx.font = '800 84px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('O P E N   C O M M O N S', 900, 118);

    ctx.fillStyle = '#c8d2dc';
    ctx.font = '500 32px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('CC0 1.0 Public Domain Avatar Conservatory', 900, 206);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createInfoPanelTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1100;
    const ctx = c.getContext('2d');

    drawRoundedRect(ctx, 14, 14, 996, 1072, 24);
    const bg = ctx.createLinearGradient(0, 0, 0, 1100);
    bg.addColorStop(0, '#ebe2d0');
    bg.addColorStop(1, '#ddd1bc');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#9c8b70';
    ctx.stroke();

    ctx.fillStyle = '#18202a';
    ctx.font = '800 48px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('COLLECTION INDEX', 68, 96);

    ctx.fillStyle = '#b48a4a';
    ctx.fillRect(68, 138, 888, 5);

    ctx.fillStyle = '#3f4b58';
    ctx.font = '600 28px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('All five avatars in this conservatory are', 68, 198);
    ctx.fillText('released under CC0 1.0 Public Domain.', 68, 238);

    const sections = [
      {
        y: 342,
        color: '#0d9668',
        tag: 'WEST ALCOVE',
        name: 'ToxSam · Polygonal Mind',
        desc: 'Orion & Aurora · VRM 0.x · CC0'
      },
      {
        y: 562,
        color: '#2563eb',
        tag: 'NORTH ALCOVE',
        name: 'Tom\u00e1s Laulh\u00e9 · Quaternius',
        desc: 'RobotExpressive · Open GLB · CC0'
      },
      {
        y: 782,
        color: '#7c3aed',
        tag: 'EAST ALCOVE',
        name: 'Polygonal Mind · 100Avatars R2',
        desc: 'MoonGirl & SharkPerson · CC0'
      }
    ];

    sections.forEach((sec) => {
      ctx.fillStyle = sec.color;
      ctx.fillRect(68, sec.y - 34, 10, 140);

      ctx.font = '700 24px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillText(sec.tag, 98, sec.y - 16);

      ctx.fillStyle = '#18202a';
      ctx.font = '700 38px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillText(sec.name, 98, sec.y + 34);

      ctx.fillStyle = '#475361';
      ctx.font = '600 28px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillText(sec.desc, 98, sec.y + 84);
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createConservatorySkyDome() {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        time: { value: 0 }
      },
      vertexShader: [
        'varying vec3 vDir;',
        'void main() {',
        '  vDir = normalize(position);',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform float time;',
        'varying vec3 vDir;',
        'void main() {',
        '  vec3 d = normalize(vDir);',
        '  float h = clamp(d.y, 0.0, 1.0);',
        '  vec3 horizon = vec3(0.95, 0.89, 0.78);',
        '  vec3 mid = vec3(0.42, 0.71, 0.92);',
        '  vec3 zenith = vec3(0.15, 0.42, 0.76);',
        '  vec3 col = mix(horizon, mid, smoothstep(0.0, 0.34, h));',
        '  col = mix(col, zenith, smoothstep(0.32, 0.92, h));',
        '  float sun = max(dot(d, normalize(vec3(0.41, 0.87, 0.29))), 0.0);',
        '  col += vec3(1.0, 0.93, 0.76) * pow(sun, 12.0) * 0.55;',
        '  float c1 = sin(d.x * 5.0 + time * 0.05) * cos(d.z * 4.5 - time * 0.03);',
        '  float c2 = sin(d.x * 11.0 - d.z * 8.0 + time * 0.04);',
        '  float cloud = smoothstep(0.28, 0.78, c1 * 0.6 + c2 * 0.4) * smoothstep(0.12, 0.45, h);',
        '  col = mix(col, vec3(0.98, 0.96, 0.92), cloud * 0.32);',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(85, 36, 24), mat);
    return { mesh, mat };
  }

  function addBotanicalPlanterBatched(batcher, ao, x, z, seed, geos, mats) {
    batcher.add(geos.unitBox, mats.stone, x, 0.27, z, 0, 0, 0, 1.72, 0.54, 1.72);
    batcher.add(geos.unitBox, mats.brass, x, 0.55, z, 0, 0, 0, 1.8, 0.06, 1.8);
    batcher.add(geos.unitBox, mats.soil, x, 0.52, z, 0, 0, 0, 1.54, 0.08, 1.54);
    ao.add(x, 0.008, z, 2.25, 2.25, 0, 'rect');

    for (let p = 0; p < 8; p++) {
      const px = x + (seededHash(seed + p * 3.1) - 0.5) * 1.15;
      const pz = z + (seededHash(seed + p * 7.3) - 0.5) * 1.15;
      batcher.add(geos.pebble, mats.pebble, px, 0.57, pz, 0, seededHash(seed + p) * Math.PI, 0, 1.2, 0.5, 0.9);
    }

    const leafColors = ['#2d6b47', '#3d8255', '#4f915d', '#25563a'];
    const rings = [
      { count: 10, tilt: 0.95, scale: 0.95, y: 0.56 },
      { count: 8, tilt: 0.58, scale: 1.25, y: 0.58 },
      { count: 5, tilt: 0.26, scale: 1.48, y: 0.6 }
    ];

    const dummy = new THREE.Object3D();
    dummy.rotation.order = 'YXZ';
    rings.forEach((ring, ri) => {
      for (let i = 0; i < ring.count; i++) {
        const a = (i / ring.count) * Math.PI * 2 + ri * 0.55 + seed * 0.2;
        const j = 0.85 + seededHash(seed + ri * 17 + i * 5) * 0.3;
        dummy.position.set(x + Math.cos(a) * 0.14, ring.y, z + Math.sin(a) * 0.14);
        dummy.rotation.set(ring.tilt * j, -a + Math.PI / 2, 0);
        dummy.scale.setScalar(ring.scale * j);
        dummy.updateMatrix();
        batcher.addMatrix(geos.frond, mats.leaf, dummy.matrix, {
          color: leafColors[(i + ri) % leafColors.length]
        });
      }
    });
  }

  function addAlcoveArchFrameBatched(
    group,
    batcher,
    ao,
    ctrl,
    x,
    z,
    rotY,
    spanW,
    archH,
    unitBox,
    stoneMat,
    bronzeMat,
    accentHex,
    washMat
  ) {
    const parentObj = new THREE.Object3D();
    parentObj.position.set(x, 0, z);
    parentObj.rotation.y = rotY;
    parentObj.updateMatrix();

    const childObj = new THREE.Object3D();
    const worldMat4 = new THREE.Matrix4();
    const half = spanW * 0.5;
    const pilasterH = archH;
    const worldPos = new THREE.Vector3();

    function placeBox(mat, lx, ly, lz, sx, sy, sz, opts) {
      childObj.position.set(lx, ly, lz);
      childObj.rotation.set(0, 0, 0);
      childObj.scale.set(sx, sy, sz);
      childObj.updateMatrix();
      worldMat4.multiplyMatrices(parentObj.matrix, childObj.matrix);
      batcher.addMatrix(unitBox, mat, worldMat4, opts);
    }

    for (const side of [-1, 1]) {
      placeBox(stoneMat, side * half, pilasterH * 0.5, 0.18, 0.46, pilasterH, 0.44);
      placeBox(bronzeMat, side * half, 0.11, 0.18, 0.56, 0.22, 0.52);
      placeBox(bronzeMat, side * half, pilasterH, 0.18, 0.56, 0.14, 0.52);

      worldPos.set(side * half, 0.008, 0.18).applyMatrix4(parentObj.matrix);
      ao.add(worldPos.x, 0.008, worldPos.z, 0.92, 0.92, rotY, 'rect');
    }

    const accentMat = new THREE.MeshBasicMaterial({ color: accentHex, toneMapped: false });
    placeBox(accentMat, 0, pilasterH - 0.12, 0.06, spanW - 0.55, 0.045, 0.06, {
      castShadow: false,
      receiveShadow: false
    });

    const archGroup = new THREE.Group();
    archGroup.position.set(x, 0, z);
    archGroup.rotation.y = rotY;

    const archGeo = new THREE.TorusGeometry(half, 0.12, 10, 32, Math.PI);
    const arch = new THREE.Mesh(archGeo, bronzeMat);
    arch.scale.set(1, 0.38, 1);
    arch.position.set(0, pilasterH, 0.22);
    arch.castShadow = true;
    arch.receiveShadow = true;
    archGroup.add(arch);

    const wash = new THREE.Mesh(new THREE.PlaneGeometry(spanW - 0.9, 2.4), washMat);
    wash.position.set(0, 1.3, 0.42);
    ctrl.registerVolumetric(wash, 0.055);
    archGroup.add(wash);

    group.add(archGroup);
  }

  function createPavilionArchitecture(G, ctrl) {
    const group = new THREE.Group();
    const batcher = G.createInstanceBatcher();
    const ao = G.createContactShadowBatch({ opacity: 0.38, color: '#1b1610' });
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const unitPlane = new THREE.PlaneGeometry(1, 1);

    const floorTex = createTravertineTextures(G);
    const wallTex = createLimestoneTextures(G);

    const floorMat = ctrl.createMaterial({
      map: floorTex.map,
      normalMap: floorTex.normalMap,
      normalScale: new THREE.Vector2(1.0, 1.0),
      roughnessMap: floorTex.roughnessMap,
      roughness: 0.36,
      metalness: 0.04,
      clearcoat: 0.46,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.78,
      parallax: {
        heightMap: floorTex.bumpMap,
        scale: 0.024,
        maxDist: 16,
        selfShadow: 0.28,
        lightDir: SUN_DIR
      }
    });

    const wallMat = ctrl.createMaterial({
      map: wallTex.map,
      normalMap: wallTex.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.84,
      metalness: 0.02,
      parallax: {
        heightMap: wallTex.bumpMap,
        scale: 0.018,
        maxDist: 14,
        selfShadow: 0.2,
        lightDir: SUN_DIR
      }
    });

    const stoneMat = ctrl.createMaterial({
      color: '#d4c9b4',
      normalMap: wallTex.normalMap,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 0.72,
      metalness: 0.04
    });

    const bronzeMat = ctrl.createMaterial({
      color: '#564534',
      roughness: 0.3,
      metalness: 0.82,
      anisotropy: 0.35,
      clearcoat: 0.25,
      clearcoatRoughness: 0.28
    });

    const brassMat = ctrl.createMaterial({
      color: '#cfa968',
      roughness: 0.22,
      metalness: 0.9,
      anisotropy: 0.5,
      clearcoat: 0.35,
      clearcoatRoughness: 0.2
    });

    const cofferMat = ctrl.createMaterial({
      color: '#ebe1d0',
      roughness: 0.82,
      metalness: 0.02
    });

    const soilMat = ctrl.createMaterial({ color: '#3b352d', roughness: 0.95 });
    const pebbleMat = ctrl.createMaterial({ color: '#5c5850', roughness: 0.72, flatShading: true });
    const leafMat = ctrl.createMaterial({
      color: '#ffffff',
      roughness: 0.52,
      metalness: 0.02,
      sheen: 0.55,
      sheenColor: '#8ad49c',
      sheenRoughness: 0.65,
      side: THREE.DoubleSide
    });

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, Z_CENTER);
    floor.castShadow = false;
    floor.receiveShadow = true;
    group.add(floor);

    const inlayY = 0.008;
    const brassStripSpecs = [
      { w: 0.09, d: 13.4, x: 0, z: 0.0 },
      { w: 13.0, d: 0.09, x: 0, z: 0.0 },
      { w: 5.6, d: 0.08, x: 0, z: -2.8 },
      { w: 5.6, d: 0.08, x: 0, z: 2.8 },
      { w: 0.08, d: 5.6, x: -2.8, z: 0.0 },
      { w: 0.08, d: 5.6, x: 2.8, z: 0.0 }
    ];
    brassStripSpecs.forEach((sp) => {
      batcher.add(unitPlane, brassMat, sp.x, inlayY, sp.z, -Math.PI / 2, 0, 0, sp.w, sp.d, 1, {
        castShadow: false,
        receiveShadow: true
      });
    });

    const centerRing = new THREE.Mesh(new THREE.RingGeometry(1.52, 1.62, 64), brassMat);
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.set(0, inlayY + 0.002, 0);
    centerRing.castShadow = false;
    centerRing.receiveShadow = true;
    group.add(centerRing);

    const northWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, WALL_H), wallMat);
    northWall.position.set(0, WALL_H * 0.5, Z_MIN);
    northWall.castShadow = false;
    northWall.receiveShadow = true;
    group.add(northWall);

    const southWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, WALL_H), wallMat);
    southWall.rotation.y = Math.PI;
    southWall.position.set(0, WALL_H * 0.5, Z_MAX);
    southWall.castShadow = false;
    southWall.receiveShadow = true;
    group.add(southWall);

    const westWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, WALL_H), wallMat);
    westWall.rotation.y = Math.PI / 2;
    westWall.position.set(-ROOM_W * 0.5, WALL_H * 0.5, Z_CENTER);
    westWall.castShadow = false;
    westWall.receiveShadow = true;
    group.add(westWall);

    const eastWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, WALL_H), wallMat);
    eastWall.rotation.y = -Math.PI / 2;
    eastWall.position.set(ROOM_W * 0.5, WALL_H * 0.5, Z_CENTER);
    eastWall.castShadow = false;
    eastWall.receiveShadow = true;
    group.add(eastWall);

    const baseboardSpecs = [
      { w: ROOM_W, d: 0.1, x: 0, z: Z_MIN + 0.05 },
      { w: ROOM_W, d: 0.1, x: 0, z: Z_MAX - 0.05 },
      { w: 0.1, d: ROOM_D, x: -ROOM_W * 0.5 + 0.05, z: Z_CENTER },
      { w: 0.1, d: ROOM_D, x: ROOM_W * 0.5 - 0.05, z: Z_CENTER }
    ];
    baseboardSpecs.forEach((sp) => {
      batcher.add(unitBox, stoneMat, sp.x, 0.12, sp.z, 0, 0, 0, sp.w, 0.24, sp.d);
      batcher.add(unitBox, brassMat, sp.x, 0.25, sp.z, 0, 0, 0, sp.w, 0.04, sp.d + 0.02);
    });

    const alcoveWashMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color('#fff2d6') },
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
        'uniform vec3 uColor;',
        'uniform float uScale;',
        'varying vec2 vUv;',
        'void main() {',
        '  float fadeV = smoothstep(0.0, 0.85, vUv.y) * (1.0 - smoothstep(0.92, 1.0, vUv.y));',
        '  float fadeH = sin(vUv.x * 3.14159265);',
        '  gl_FragColor = vec4(uColor, fadeV * fadeH * 0.055 * uScale);',
        '}'
      ].join('\n')
    });

    addAlcoveArchFrameBatched(
      group,
      batcher,
      ao,
      ctrl,
      -ROOM_W * 0.5,
      0,
      Math.PI / 2,
      7.6,
      3.85,
      unitBox,
      stoneMat,
      bronzeMat,
      '#10b981',
      alcoveWashMat
    );
    addAlcoveArchFrameBatched(
      group,
      batcher,
      ao,
      ctrl,
      0,
      Z_MIN,
      0,
      4.7,
      3.62,
      unitBox,
      stoneMat,
      bronzeMat,
      '#3b82f6',
      alcoveWashMat
    );
    addAlcoveArchFrameBatched(
      group,
      batcher,
      ao,
      ctrl,
      0,
      Z_MAX,
      Math.PI,
      4.4,
      3.65,
      unitBox,
      stoneMat,
      bronzeMat,
      '#10b981',
      alcoveWashMat
    );
    addAlcoveArchFrameBatched(
      group,
      batcher,
      ao,
      ctrl,
      ROOM_W * 0.5,
      0,
      -Math.PI / 2,
      7.6,
      3.85,
      unitBox,
      stoneMat,
      bronzeMat,
      '#8b5cf6',
      alcoveWashMat
    );

    const skyW = 8.4;
    const skyD = 9.2;
    const bandX = (ROOM_W - skyW) * 0.5;
    const bandZ = (ROOM_D - skyD) * 0.5;

    batcher.add(unitBox, cofferMat, -(skyW + bandX) * 0.5, WALL_H, Z_CENTER, 0, 0, 0, bandX, 0.3, ROOM_D);
    batcher.add(unitBox, cofferMat, (skyW + bandX) * 0.5, WALL_H, Z_CENTER, 0, 0, 0, bandX, 0.3, ROOM_D);
    batcher.add(unitBox, cofferMat, 0, WALL_H, Z_CENTER - (skyD + bandZ) * 0.5, 0, 0, 0, skyW, 0.3, bandZ);
    batcher.add(unitBox, cofferMat, 0, WALL_H, Z_CENTER + (skyD + bandZ) * 0.5, 0, 0, 0, skyW, 0.3, bandZ);

    batcher.add(unitBox, bronzeMat, 0, WALL_H - 0.02, Z_CENTER - skyD * 0.5, 0, 0, 0, skyW + 0.36, 0.38, 0.2);
    batcher.add(unitBox, bronzeMat, 0, WALL_H - 0.02, Z_CENTER + skyD * 0.5, 0, 0, 0, skyW + 0.36, 0.38, 0.2);
    batcher.add(unitBox, bronzeMat, -skyW * 0.5, WALL_H - 0.02, Z_CENTER, 0, 0, 0, 0.2, 0.38, skyD + 0.36);
    batcher.add(unitBox, bronzeMat, skyW * 0.5, WALL_H - 0.02, Z_CENTER, 0, 0, 0, 0.2, 0.38, skyD + 0.36);

    const vaultArcGeo = new THREE.TorusGeometry(skyW * 0.5, 0.095, 10, 36, Math.PI);
    const ribCount = 5;
    for (let i = 0; i < ribCount; i++) {
      const rz = Z_CENTER - skyD * 0.5 + (i / (ribCount - 1)) * skyD;
      batcher.add(vaultArcGeo, bronzeMat, 0, WALL_H + 0.05, rz, 0, 0, 0, 1, 0.44, 1);
    }

    const purlinAngles = [0.22, 0.5, 0.78];
    purlinAngles.forEach((f) => {
      const ang = f * Math.PI;
      const px = Math.cos(ang) * (skyW * 0.5);
      const py = WALL_H + 0.05 + Math.sin(ang) * (skyW * 0.5 * 0.44);
      batcher.add(unitBox, bronzeMat, px, py, Z_CENTER, 0, 0, 0, 0.09, 0.09, skyD);
    });

    const glassMat = ctrl.createMaterial({
      color: '#cfe8ff',
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.14,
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
    vaultGlass.castShadow = false;
    vaultGlass.receiveShadow = false;
    vaultGlass.userData.awSkipShadow = true;
    group.add(vaultGlass);

    const sunbeamMat = G.createVolumetricBeamMaterial('#ffebb8', 0.075);
    const beamGeo = new THREE.CylinderGeometry(1.1, 1.8, 7.6, 24, 1, true);
    const beamOffsets = [
      { x: -1.8, z: -1.8, sx: 1.0, sz: 1.1 },
      { x: 1.2, z: 0.3, sx: 1.1, sz: 1.2 },
      { x: -0.8, z: 2.6, sx: 0.95, sz: 1.05 }
    ];
    beamOffsets.forEach((b) => {
      const shaft = new THREE.Mesh(beamGeo, sunbeamMat);
      shaft.position.set(b.x, 3.3, b.z);
      shaft.rotation.set(0.24, 0.32, 0.36);
      shaft.scale.set(b.sx, 1, b.sz);
      ctrl.registerVolumetric(shaft);
      group.add(shaft);
    });

    const westPlaqueTex = createAlcovePlaqueTexture(
      'CREATOR ALCOVE · CC0',
      'ToxSam · Polygonal Mind',
      'Orion & Aurora · CC0 1.0 Public Domain',
      '#0d9668'
    );
    const northPlaqueTex = createAlcovePlaqueTexture(
      'CREATOR ALCOVE · CC0',
      'Tom\u00e1s Laulh\u00e9 · Quaternius',
      'RobotExpressive · Open GLB · CC0 1.0',
      '#2563eb'
    );
    const eastPlaqueTex = createAlcovePlaqueTexture(
      'CREATOR ALCOVE · CC0',
      'Polygonal Mind · 100Avatars R2',
      'MoonGirl & SharkPerson · CC0 1.0 Public Domain',
      '#7c3aed'
    );
    const headerTex = createPavilionHeaderTexture();
    const infoTex = createInfoPanelTexture();
    for (const tex of [westPlaqueTex, northPlaqueTex, eastPlaqueTex, headerTex, infoTex]) {
      ctrl.registerTexture(tex);
    }

    const westPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 1.0),
      new THREE.MeshBasicMaterial({ map: westPlaqueTex, toneMapped: false })
    );
    westPlaque.rotation.y = Math.PI / 2;
    westPlaque.position.set(-ROOM_W * 0.5 + 0.08, 3.25, 0);
    group.add(westPlaque);

    const northPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(4.1, 0.93),
      new THREE.MeshBasicMaterial({ map: northPlaqueTex, toneMapped: false })
    );
    northPlaque.position.set(0, 3.02, Z_MIN + 0.08);
    group.add(northPlaque);

    const eastPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 1.0),
      new THREE.MeshBasicMaterial({ map: eastPlaqueTex, toneMapped: false })
    );
    eastPlaque.rotation.y = -Math.PI / 2;
    eastPlaque.position.set(ROOM_W * 0.5 - 0.08, 3.25, 0);
    group.add(eastPlaque);

    const headerSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 0.84),
      new THREE.MeshBasicMaterial({ map: headerTex, toneMapped: false })
    );
    headerSign.position.set(0, 5.14, Z_MIN + 0.1);
    group.add(headerSign);

    const infoPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 2.25),
      new THREE.MeshBasicMaterial({ map: infoTex, toneMapped: false })
    );
    infoPanel.position.set(4.55, 1.78, Z_MIN + 0.08);
    group.add(infoPanel);

    batcher.add(unitBox, stoneMat, -4.45, 0.05, -7.85, 0, 0, 0, 2.25, 0.1, 0.55);
    batcher.add(unitBox, brassMat, -4.45, 0.105, -7.85, 0, 0, 0, 2.3, 0.025, 0.58);
    ao.add(-4.45, 0.008, -7.85, 2.65, 0.95, 0, 'rect');

    ao.add(-7.35, 0.008, -2.0, 1.05, 1.85, 0, 'rect');
    ao.add(-7.35, 0.008, 2.0, 1.05, 1.85, 0, 'rect');
    ao.add(0, 0.008, -7.5, 1.85, 1.05, 0, 'rect');
    ao.add(7.35, 0.008, -2.0, 1.05, 1.85, 0, 'rect');
    ao.add(7.35, 0.008, 2.0, 1.05, 1.85, 0, 'rect');

    const frondGeo = new THREE.ConeGeometry(0.18, 1.15, 5);
    frondGeo.scale(1.0, 1.0, 0.16);
    frondGeo.translate(0, 0.57, 0);
    const planterGeos = {
      unitBox,
      pebble: new THREE.DodecahedronGeometry(0.11, 0),
      frond: frondGeo
    };
    const planterMats = {
      stone: stoneMat,
      brass: brassMat,
      soil: soilMat,
      pebble: pebbleMat,
      leaf: leafMat
    };

    addBotanicalPlanterBatched(batcher, ao, -6.95, -7.1, 3, planterGeos, planterMats);
    addBotanicalPlanterBatched(batcher, ao, 6.95, -7.1, 17, planterGeos, planterMats);
    addBotanicalPlanterBatched(batcher, ao, -6.95, 7.9, 31, planterGeos, planterMats);
    addBotanicalPlanterBatched(batcher, ao, 6.95, 7.9, 43, planterGeos, planterMats);

    batcher.build(group);
    ao.build(group);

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

    return new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 0.052,
        opacity: 0.62,
        map: new THREE.CanvasTexture(c),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        color: '#ffe8b8'
      })
    );
  }

  AFRAME.registerComponent('commons-pavilion-world', {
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
            exposure: 1.0,
            envIntensity: 1.05
          });

        ctrl.setEnvironment({
          zenith: '#458ee6',
          horizon: '#eee3cf',
          nadir: '#9e8868',
          sunColor: '#ffe8be',
          sunDir: SUN_DIR,
          sunPower: 48,
          sunIntensity: 3.4,
          intensity: 1.02,
          probeIntensity: 0.52,
          lights: [
            { color: '#ffefd2', intensity: 3.6, position: [4, 10, 3], scale: [6.0, 1.0, 7.0] },
            { color: '#b8dcff', intensity: 1.7, position: [-6, 9, -4], scale: [7.0, 1.0, 8.0] },
            { color: '#f5ddb8', intensity: 1.8, position: [0, -5, 0], scale: [12.0, 1.0, 12.0] }
          ]
        });

        ctrl.createShadowRig({
          direction: SUN_DIR,
          distance: 26,
          color: '#ffebd0',
          intensity: 2.2,
          halfSize: 10.5,
          near: 1,
          far: 52,
          bias: -0.0003,
          normalBias: 0.022,
          radius: 2.6,
          anchor: [0, 0, 0.2]
        });

        this.sky = createConservatorySkyDome();
        this.motes = createSunlitMotes();
        ctrl.registerParticles(this.motes, 130);

        root.add(this.sky.mesh);
        root.add(createPavilionArchitecture(G, ctrl));
        root.add(this.motes);

        const portals = sceneEl.components && sceneEl.components['aw-portals'];
        if (portals) {
          portals.validate = ({ x, y, z }) =>
            Math.abs(y) < 0.5 && Math.abs(x) <= 5.5 && z >= -5.6 && z <= 5.5 && Math.hypot(x, z - 5.1) >= 2.1;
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
