(function () {
  const THREE = AFRAME.THREE;
  const HALL_W = 10.6;
  const HALL_H = 6.2;
  const Z_MIN = -14.8;
  const Z_MAX = 13.8;
  const HALL_L = Z_MAX - Z_MIN;
  const Z_CENTER = (Z_MIN + Z_MAX) * 0.5;
  const STAND_ZS = [6.4, 3.2, 0, -3.2, -6.4, -9.6];
  const STUDIO_LIGHT_DIR = [4, 10, 6];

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

  function createAnodizedMetalTextures(repeatX, repeatY, G) {
    const size = 512;
    const albedoC = document.createElement('canvas');
    const bumpC = document.createElement('canvas');
    const roughC = document.createElement('canvas');
    albedoC.width = bumpC.width = roughC.width = size;
    albedoC.height = bumpC.height = roughC.height = size;

    const aCtx = albedoC.getContext('2d');
    const bCtx = bumpC.getContext('2d');
    const rCtx = roughC.getContext('2d');

    aCtx.fillStyle = '#182135';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#747474';
    rCtx.fillRect(0, 0, size, size);

    const panels = 4;
    const pw = size / panels;
    const ph = size / 2;
    for (let px = 0; px < panels; px++) {
      for (let py = 0; py < 2; py++) {
        const v = seededHash(px * 31 + py * 17);
        const delta = Math.round((v - 0.5) * 14);
        aCtx.fillStyle = `rgb(${24 + delta}, ${33 + delta}, ${54 + delta})`;
        aCtx.fillRect(px * pw + 3, py * ph + 3, pw - 6, ph - 6);

        const rv = 104 + Math.round((v - 0.5) * 42);
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fillRect(px * pw + 3, py * ph + 3, pw - 6, ph - 6);

        bCtx.fillStyle = '#9a9a9a';
        bCtx.fillRect(px * pw + 4, py * ph + 4, pw - 8, ph - 8);
      }
    }

    for (let i = 0; i < 900; i++) {
      const y = Math.floor(seededHash(i * 4.3) * size);
      const x = Math.floor(seededHash(i * 9.7) * size);
      const len = 18 + Math.floor(seededHash(i * 6.1) * 72);
      const light = seededHash(i * 2.9) > 0.5;
      aCtx.fillStyle = light ? 'rgba(130, 175, 240, 0.045)' : 'rgba(6, 10, 20, 0.08)';
      aCtx.fillRect(x, y, len, 1);
      bCtx.fillStyle = light ? 'rgba(154, 154, 154, 0.04)' : 'rgba(112, 112, 112, 0.04)';
      bCtx.fillRect(x, y, len, 1);
    }

    aCtx.strokeStyle = '#090d18';
    aCtx.lineWidth = 4;
    bCtx.strokeStyle = '#141414';
    bCtx.lineWidth = 6;
    rCtx.strokeStyle = '#dcdcdc';
    rCtx.lineWidth = 5;
    for (let i = 0; i <= panels; i++) {
      const x = i * pw;
      for (const ctx of [aCtx, bCtx, rCtx]) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, size);
        ctx.stroke();
      }
    }
    for (let j = 0; j <= 2; j++) {
      const y = j * ph;
      for (const ctx of [aCtx, bCtx, rCtx]) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      }
    }

    for (let px = 0; px < panels; px++) {
      for (let py = 0; py < 2; py++) {
        const bx = px * pw + 12;
        const by = py * ph + 12;
        const rx = (px + 1) * pw - 12;
        const ry = (py + 1) * ph - 12;
        for (const [cx, cy] of [
          [bx, by],
          [rx, by],
          [bx, ry],
          [rx, ry]
        ]) {
          aCtx.fillStyle = '#33466b';
          aCtx.beginPath();
          aCtx.arc(cx, cy, 2.5, 0, Math.PI * 2);
          aCtx.fill();
          bCtx.fillStyle = '#ececec';
          bCtx.beginPath();
          bCtx.arc(cx, cy, 3, 0, Math.PI * 2);
          bCtx.fill();
        }
      }
    }

    const map = new THREE.CanvasTexture(albedoC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(repeatX, repeatY);

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(repeatX, repeatY);

    const roughnessMap = new THREE.CanvasTexture(roughC);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(repeatX, repeatY);

    const normalMap = G.createNormalMapFromCanvas(bumpC, 1.85, [repeatX, repeatY]);

    return { map, bumpMap, roughnessMap, normalMap };
  }

  function createCreditsWallTexture() {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 480;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 2048, 480);
    grad.addColorStop(0, '#070b17');
    grad.addColorStop(0.5, '#0f162b');
    grad.addColorStop(1, '#070b17');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 2048, 480);

    const border = ctx.createLinearGradient(0, 0, 2048, 0);
    border.addColorStop(0, '#00e5ff');
    border.addColorStop(0.5, '#7c5cff');
    border.addColorStop(1, '#ff4fd8');
    ctx.lineWidth = 10;
    drawRoundedRect(ctx, 18, 18, 2012, 444, 24);
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.fillStyle = '#00e5ff';
    ctx.font = '700 30px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('100AVATARS COLLECTION · CC0 1.0 PUBLIC DOMAIN', 1024, 108);

    ctx.fillStyle = '#f4f8ff';
    ctx.font = '800 108px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('POLYGONAL MIND', 1024, 232);

    ctx.fillStyle = border;
    ctx.fillRect(540, 316, 968, 4);

    ctx.fillStyle = '#9fb8df';
    ctx.font = '500 34px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('12 Curated R3 Avatars · Hosted on Arweave', 1024, 382);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createObsidianFloor(ctrl) {
    const uniforms = {
      uAwFloorTime: { value: 0 }
    };

    const mat = ctrl.createMaterial({
      color: '#050810',
      roughness: 0.22,
      metalness: 0.22,
      clearcoat: 0.72,
      clearcoatRoughness: 0.16,
      envMapIntensity: 0.55
    });

    mat.customProgramCacheKey = function () {
      return 'aw_obsidian_floor_v1';
    };

    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uAwFloorTime = uniforms.uAwFloorTime;

      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vAwFloorPos;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvec4 awFloorWp = modelMatrix * vec4(transformed, 1.0);\nvAwFloorPos = awFloorWp.xz;'
        );

      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uAwFloorTime;\nvarying vec2 vAwFloorPos;')
        .replace(
          '#include <map_fragment>',
          [
            '#include <map_fragment>',
            'float awAx = abs(vAwFloorPos.x);',
            'vec3 awBase = mix(vec3(0.012, 0.017, 0.034), vec3(0.005, 0.008, 0.018), smoothstep(0.0, 5.2, awAx));',
            'float awSheen = sin(vAwFloorPos.y * 0.45 + vAwFloorPos.x * 0.35) * 0.5 + 0.5;',
            'awBase += vec3(0.005, 0.009, 0.018) * awSheen;',
            'float awGx = abs(fract(vAwFloorPos.x * 0.625 + 0.5) - 0.5) / 0.625;',
            'float awGz = abs(fract(vAwFloorPos.y * 0.625 + 0.5) - 0.5) / 0.625;',
            'float awLineX = 1.0 - smoothstep(0.01, 0.032, awGx);',
            'float awLineZ = 1.0 - smoothstep(0.01, 0.032, awGz);',
            'float awGrid = max(awLineX, awLineZ);',
            'float awFineX = 1.0 - smoothstep(0.004, 0.014, abs(fract(vAwFloorPos.x * 2.5 + 0.5) - 0.5) / 2.5);',
            'float awFineZ = 1.0 - smoothstep(0.004, 0.014, abs(fract(vAwFloorPos.y * 2.5 + 0.5) - 0.5) / 2.5);',
            'awBase += vec3(0.02, 0.05, 0.11) * max(awFineX, awFineZ) * 0.18;',
            'diffuseColor.rgb = awBase;',
            'float awWave = 0.62 + 0.38 * sin(vAwFloorPos.y * 0.42 - uAwFloorTime * 1.9);',
            'vec3 awGridCol = mix(vec3(0.0, 0.85, 1.0), vec3(1.0, 0.28, 0.82), 0.5 + 0.5 * sin(vAwFloorPos.y * 0.2 + uAwFloorTime * 0.35));',
            'vec3 awEmit = awGridCol * awGrid * 0.24 * awWave;',
            'float awScan = exp(-pow(fract(vAwFloorPos.y * 0.065 - uAwFloorTime * 0.16) - 0.5, 2.0) * 90.0);',
            'awEmit += vec3(0.16, 0.86, 1.0) * awScan * (0.12 + awGrid * 0.32) * (1.0 - smoothstep(2.4, 4.8, awAx));',
            'float awRailInner = 1.0 - smoothstep(0.022, 0.072, abs(awAx - 1.38));',
            'float awRailOuter = 1.0 - smoothstep(0.025, 0.08, abs(awAx - 3.65));',
            'awEmit += vec3(0.0, 0.88, 1.0) * awRailInner * (0.72 + 0.22 * awWave);',
            'awEmit += vec3(1.0, 0.28, 0.84) * awRailOuter * 0.52;',
            'float awBayGlow = exp(-pow(awAx - 4.2, 2.0) / 1.75) * smoothstep(8.2, 6.2, vAwFloorPos.y) * smoothstep(-11.4, -9.2, vAwFloorPos.y);',
            'vec3 awBayTint = mix(vec3(0.0, 0.82, 1.0), vec3(1.0, 0.32, 0.84), step(0.0, sin(vAwFloorPos.y * 0.98)));',
            'awEmit += awBayTint * awBayGlow * 0.26;',
            'float awMirrorPool = exp(-(vAwFloorPos.x * vAwFloorPos.x / 4.2 + pow(vAwFloorPos.y + 13.3, 2.0) / 2.8));',
            'awEmit += vec3(0.24, 0.82, 1.0) * awMirrorPool * 0.32;',
            'float awPortalL = exp(-(pow(vAwFloorPos.x + 2.4, 2.0) + pow(vAwFloorPos.y - 12.0, 2.0)) / 2.8);',
            'float awPortalR = exp(-(pow(vAwFloorPos.x - 2.4, 2.0) + pow(vAwFloorPos.y - 12.0, 2.0)) / 2.8);',
            'awEmit += vec3(0.0, 0.88, 1.0) * awPortalL * 0.3;',
            'awEmit += vec3(1.0, 0.3, 0.84) * awPortalR * 0.3;',
            'totalEmissiveRadiance += awEmit;'
          ].join('\n')
        );
    };

    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, HALL_L), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0, 0, Z_CENTER);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    return { mesh, mat, uniforms };
  }

  function createHallArchitecture(G, ctrl) {
    const group = new THREE.Group();
    const batcher = G.createInstanceBatcher();
    const ao = G.createContactShadowBatch({ opacity: 0.48, color: '#03050a' });
    const unitBox = new THREE.BoxGeometry(1, 1, 1);

    const wallTex = createAnodizedMetalTextures(9, 2, G);
    const endTex = createAnodizedMetalTextures(3, 2, G);

    const wallMat = ctrl.createMaterial({
      map: wallTex.map,
      normalMap: wallTex.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: wallTex.roughnessMap,
      roughness: 0.42,
      metalness: 0.68,
      clearcoat: 0.18,
      clearcoatRoughness: 0.35,
      parallax: {
        heightMap: wallTex.bumpMap,
        scale: 0.024,
        maxDist: 16,
        selfShadow: 0.28,
        lightDir: STUDIO_LIGHT_DIR
      }
    });

    const endWallMat = ctrl.createMaterial({
      map: endTex.map,
      normalMap: endTex.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: endTex.roughnessMap,
      roughness: 0.42,
      metalness: 0.68,
      clearcoat: 0.18,
      clearcoatRoughness: 0.35,
      parallax: {
        heightMap: endTex.bumpMap,
        scale: 0.024,
        maxDist: 16,
        selfShadow: 0.28,
        lightDir: STUDIO_LIGHT_DIR
      }
    });

    const ribMat = ctrl.createMaterial({
      color: '#121b2e',
      roughness: 0.3,
      metalness: 0.84,
      anisotropy: 0.5,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22
    });

    const panelMat = ctrl.createMaterial({
      color: '#0e1628',
      roughness: 0.36,
      metalness: 0.74,
      clearcoat: 0.28,
      clearcoatRoughness: 0.28
    });

    const ceilMat = ctrl.createMaterial({
      color: '#080c17',
      roughness: 0.6,
      metalness: 0.48
    });

    const cyanGlow = new THREE.MeshBasicMaterial({ color: '#3bf0ff', toneMapped: false });
    const magentaGlow = new THREE.MeshBasicMaterial({ color: '#ff5ce0', toneMapped: false });
    const studioLight = new THREE.MeshBasicMaterial({ color: '#e6f7ff', toneMapped: false });
    const noShadow = { castShadow: false, receiveShadow: false };

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(HALL_L, HALL_H), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-HALL_W * 0.5, HALL_H * 0.5, Z_CENTER);
    leftWall.castShadow = false;
    leftWall.receiveShadow = true;
    group.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(HALL_L, HALL_H), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(HALL_W * 0.5, HALL_H * 0.5, Z_CENTER);
    rightWall.castShadow = false;
    rightWall.receiveShadow = true;
    group.add(rightWall);

    const northWall = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, HALL_H), endWallMat);
    northWall.position.set(0, HALL_H * 0.5, Z_MIN);
    northWall.castShadow = false;
    northWall.receiveShadow = true;
    group.add(northWall);

    const southWall = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, HALL_H), endWallMat);
    southWall.rotation.y = Math.PI;
    southWall.position.set(0, HALL_H * 0.5, Z_MAX);
    southWall.castShadow = false;
    southWall.receiveShadow = true;
    group.add(southWall);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, HALL_L), ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, HALL_H, Z_CENTER);
    ceiling.castShadow = false;
    ceiling.receiveShadow = true;
    group.add(ceiling);

    for (const sx of [-1.85, 1.85]) {
      batcher.add(unitBox, ribMat, sx, HALL_H - 0.1, Z_CENTER, 0, 0, 0, 0.12, 0.08, HALL_L - 1.2);
    }

    const ribZs = [13.2, 10.6, 8.0, 4.8, 1.6, -1.6, -4.8, -8.0, -11.2, -14.2];
    ribZs.forEach((z, idx) => {
      const neonMat = idx % 2 === 0 ? cyanGlow : magentaGlow;

      for (const side of [-1, 1]) {
        batcher.add(unitBox, ribMat, side * (HALL_W * 0.5 - 0.21), HALL_H * 0.5, z, 0, 0, 0, 0.42, HALL_H, 0.44);
        batcher.add(
          unitBox,
          neonMat,
          side * (HALL_W * 0.5 - 0.43),
          HALL_H * 0.5,
          z,
          0,
          0,
          0,
          0.055,
          HALL_H - 0.65,
          0.075,
          noShadow
        );
        batcher.add(
          unitBox,
          ribMat,
          side * (HALL_W * 0.5 - 0.8),
          HALL_H - 0.62,
          z,
          0,
          0,
          (side * -Math.PI) / 4,
          1.65,
          0.34,
          0.44
        );
        batcher.add(
          unitBox,
          neonMat,
          side * (HALL_W * 0.5 - 0.92),
          HALL_H - 0.74,
          z,
          0,
          0,
          (side * -Math.PI) / 4,
          1.45,
          0.045,
          0.075,
          noShadow
        );
        ao.add(side * (HALL_W * 0.5 - 0.25), 0.008, z, 0.85, 0.95, 0, 'rect');
      }

      batcher.add(unitBox, ribMat, 0, HALL_H - 0.19, z, 0, 0, 0, HALL_W - 1.75, 0.38, 0.44);
      batcher.add(unitBox, neonMat, 0, HALL_H - 0.4, z, 0, 0, 0, HALL_W - 2.35, 0.055, 0.08, noShadow);
    });

    const beamMatCyan = G.createVolumetricBeamMaterial('#28e8ff', 0.075);
    const beamMatMagenta = G.createVolumetricBeamMaterial('#ff4fd8', 0.075);
    const coneGeo = new THREE.ConeGeometry(1.25, 3.6, 16, 1, true);

    STAND_ZS.forEach((z, idx) => {
      for (const side of [-1, 1]) {
        const isCyan = (idx + (side > 0 ? 1 : 0)) % 2 === 0;
        const accent = isCyan ? cyanGlow : magentaGlow;

        batcher.add(unitBox, panelMat, side * (HALL_W * 0.5 - 0.08), 1.675, z, 0, 0, 0, 0.16, 3.35, 2.35);
        batcher.add(unitBox, accent, side * (HALL_W * 0.5 - 0.17), 3.3, z, 0, 0, 0, 0.12, 0.055, 2.25, noShadow);
        batcher.add(unitBox, ribMat, side * 3.82, 3.65, z, 0, 0, 0, 0.24, 0.08, 1.75);
        batcher.add(unitBox, studioLight, side * 3.82, 3.6, z, 0, 0, 0, 0.12, 0.035, 1.6, noShadow);

        ao.add(side * 4.55, 0.008, z, 1.05, 1.95, 0, 'rect');

        const wash = new THREE.Mesh(coneGeo, isCyan ? beamMatCyan : beamMatMagenta);
        wash.position.set(side * 4.15, 1.82, z);
        ctrl.registerVolumetric(wash);
        group.add(wash);
      }
    });

    batcher.add(unitBox, ribMat, 0, 0.06, -14.28, 0, 0, 0, 3.3, 0.12, 0.7);
    ao.add(0, 0.008, -14.28, 3.8, 1.15, 0, 'rect');

    for (const side of [-1, 1]) {
      batcher.add(unitBox, ribMat, side * 1.66, 1.525, -14.34, 0, 0, 0, 0.14, 3.05, 0.24);
      batcher.add(
        unitBox,
        side < 0 ? cyanGlow : magentaGlow,
        side * 1.56,
        1.52,
        -14.22,
        0,
        0,
        0,
        0.05,
        2.8,
        0.06,
        noShadow
      );
    }

    const creditsW = 7.2;
    const creditsH = 1.68;
    batcher.add(unitBox, ribMat, 0, 4.42, -14.64, 0, 0, 0, creditsW + 0.2, creditsH + 0.2, 0.14);

    const creditsTex = createCreditsWallTexture();
    ctrl.registerTexture(creditsTex);
    const creditsSign = new THREE.Mesh(
      new THREE.PlaneGeometry(creditsW, creditsH),
      new THREE.MeshBasicMaterial({ map: creditsTex, toneMapped: false })
    );
    creditsSign.position.set(0, 4.42, -14.55);
    group.add(creditsSign);

    const hazeMat = new THREE.ShaderMaterial({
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
        '  float g = exp(-pow((vUv.x - 0.5) * 2.4, 2.0)) * (1.0 - smoothstep(0.0, 1.0, vUv.y));',
        '  vec3 col = mix(vec3(0.0, 0.8, 1.0), vec3(0.95, 0.3, 0.82), vUv.x);',
        '  gl_FragColor = vec4(col, g * 0.12 * uScale);',
        '}'
      ].join('\n')
    });
    const endHaze = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W - 0.6, 2.8), hazeMat);
    endHaze.position.set(0, 1.4, -14.45);
    ctrl.registerVolumetric(endHaze, 0.12);
    group.add(endHaze);

    batcher.add(unitBox, cyanGlow, -HALL_W * 0.5 + 0.035, 0.055, Z_CENTER, 0, 0, 0, 0.055, 0.075, HALL_L, noShadow);
    batcher.add(unitBox, magentaGlow, HALL_W * 0.5 - 0.035, 0.055, Z_CENTER, 0, 0, 0, 0.055, 0.075, HALL_L, noShadow);

    batcher.build(group);
    ao.build(group);

    return group;
  }

  function createDigitalEmbers() {
    const count = 180;
    const pos = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    const cyan = new THREE.Color('#42f2ff');
    const mag = new THREE.Color('#ff5ce0');

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * (HALL_W - 1.2);
      pos[i * 3 + 1] = 0.25 + Math.random() * (HALL_H - 0.9);
      pos[i * 3 + 2] = Z_MIN + 1.0 + Math.random() * (HALL_L - 2.0);
      const pick = i % 2 === 0 ? cyan : mag;
      cols[i * 3] = pick.r;
      cols[i * 3 + 1] = pick.g;
      cols[i * 3 + 2] = pick.b;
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
    g.addColorStop(0.35, 'rgba(210,245,255,0.65)');
    g.addColorStop(1, 'rgba(180,210,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);

    return new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 0.085,
        map: new THREE.CanvasTexture(c),
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
  }

  AFRAME.registerComponent('gallery-100avatars-world', {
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
            exposure: 1.06,
            envIntensity: 1.25
          });

        ctrl.setEnvironment({
          zenith: '#040710',
          horizon: '#090f20',
          nadir: '#03050a',
          sunColor: '#cceeff',
          sunDir: [0.35, 0.85, 0.42],
          sunPower: 48,
          sunIntensity: 1.5,
          intensity: 1.05,
          probeIntensity: 0.42,
          lights: [
            { color: '#00e5ff', intensity: 2.5, position: [-8.5, 2.8, 4], scale: [0.6, 1.3, 14] },
            { color: '#00e5ff', intensity: 2.2, position: [-8.5, 2.8, -6], scale: [0.6, 1.3, 10] },
            { color: '#ff4fd8', intensity: 2.5, position: [8.5, 2.8, 2], scale: [0.6, 1.3, 14] },
            { color: '#ff4fd8', intensity: 2.2, position: [8.5, 2.8, -8], scale: [0.6, 1.3, 10] },
            { color: '#d8f3ff', intensity: 1.9, position: [0, 9.2, 0], scale: [1.6, 0.4, 14] },
            { color: '#38eeff', intensity: 1.6, position: [0, 3.2, -11], scale: [4.5, 1.2, 0.6] }
          ]
        });

        ctrl.createShadowRig({
          direction: STUDIO_LIGHT_DIR,
          distance: 26,
          color: '#e6f5ff',
          intensity: 1.85,
          halfWidth: 9,
          halfHeight: 17,
          near: 1,
          far: 54,
          bias: -0.00035,
          normalBias: 0.025,
          radius: 2.5,
          anchor: [0, 0, -0.9]
        });

        this.floor = createObsidianFloor(ctrl);
        this.embers = createDigitalEmbers();
        ctrl.registerParticles(this.embers, 180);

        root.add(this.floor.mesh);
        root.add(createHallArchitecture(G, ctrl));
        root.add(this.embers);

        const portals = sceneEl.components && sceneEl.components['aw-portals'];
        if (portals) {
          portals.validate = ({ x, y, z }) =>
            Math.abs(y) < 0.5 && Math.abs(x) <= 2.7 && z >= -12.4 && z <= 9.2 && Math.hypot(x, z - 9.6) >= 2.1;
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
      if (this.floor) this.floor.uniforms.uAwFloorTime.value = t / 1000;
      if (this.embers) {
        const attr = this.embers.geometry.attributes.position;
        const step = Math.min(dt, 100) / 1000;
        for (let i = 0; i < attr.count; i++) {
          let y = attr.getY(i) + step * (0.16 + (i % 5) * 0.035);
          if (y > HALL_H - 0.5) y = 0.25;
          attr.setY(i, y);
        }
        attr.needsUpdate = true;
      }
    }
  });
})();
