(function () {
  const THREE = AFRAME.THREE;
  const HALL_W = 10.6;
  const HALL_H = 6.2;
  const Z_MIN = -14.8;
  const Z_MAX = 13.8;
  const HALL_L = Z_MAX - Z_MIN;
  const Z_CENTER = (Z_MIN + Z_MAX) * 0.5;
  const STAND_ZS = [6.4, 3.2, 0, -3.2, -6.4, -9.6];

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

  function createAnodizedMetalTextures(repeatX, repeatY) {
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

        bCtx.fillStyle = '#929292';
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
      bCtx.fillStyle = light ? 'rgba(180, 180, 180, 0.12)' : 'rgba(70, 70, 70, 0.14)';
      bCtx.fillRect(x, y, len, 1);
    }

    aCtx.strokeStyle = '#090d18';
    aCtx.lineWidth = 4;
    bCtx.strokeStyle = '#181818';
    bCtx.lineWidth = 5;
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
        for (const [cx, cy] of [[bx, by], [rx, by], [bx, ry], [rx, ry]]) {
          aCtx.fillStyle = '#33466b';
          aCtx.beginPath();
          aCtx.arc(cx, cy, 2.5, 0, Math.PI * 2);
          aCtx.fill();
          bCtx.fillStyle = '#e0e0e0';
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
    map.anisotropy = 8;

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(repeatX, repeatY);
    bumpMap.anisotropy = 8;

    const roughnessMap = new THREE.CanvasTexture(roughC);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(repeatX, repeatY);
    roughnessMap.anisotropy = 8;

    return { map, bumpMap, roughnessMap };
  }

  function createCreditsWallTexture() {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 480;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 2048, 480);
    grad.addColorStop(0, '#070b17');
    grad.addColorStop(0.5, '#0f162b');
    grad.addColorStop(1, '#080c19');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 2048, 480);

    const border = ctx.createLinearGradient(0, 0, 2048, 0);
    border.addColorStop(0, '#00e5ff');
    border.addColorStop(0.5, '#7c5cff');
    border.addColorStop(1, '#ff4fd8');
    ctx.lineWidth = 8;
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
    tex.anisotropy = 8;
    return tex;
  }

  function createObsidianFloor() {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 }
      },
      vertexShader: `
        varying vec2 vPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vPos = wp.xz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float time;
        varying vec2 vPos;

        void main() {
          float ax = abs(vPos.x);
          vec3 col = mix(vec3(0.055, 0.068, 0.13), vec3(0.025, 0.032, 0.068), smoothstep(0.0, 5.2, ax));

          float sheen = sin(vPos.y * 0.45 + vPos.x * 0.35) * 0.5 + 0.5;
          col += vec3(0.014, 0.022, 0.042) * sheen;

          float gx = abs(fract(vPos.x * 0.625 + 0.5) - 0.5) / 0.625;
          float gz = abs(fract(vPos.y * 0.625 + 0.5) - 0.5) / 0.625;
          float lineX = 1.0 - smoothstep(0.01, 0.032, gx);
          float lineZ = 1.0 - smoothstep(0.01, 0.032, gz);
          float grid = max(lineX, lineZ);

          float fineX = 1.0 - smoothstep(0.004, 0.014, abs(fract(vPos.x * 2.5 + 0.5) - 0.5) / 2.5);
          float fineZ = 1.0 - smoothstep(0.004, 0.014, abs(fract(vPos.y * 2.5 + 0.5) - 0.5) / 2.5);
          col += vec3(0.05, 0.12, 0.22) * max(fineX, fineZ) * 0.18;

          float wave = 0.62 + 0.38 * sin(vPos.y * 0.42 - time * 1.9);
          vec3 gridCol = mix(vec3(0.0, 0.85, 1.0), vec3(1.0, 0.28, 0.82), 0.5 + 0.5 * sin(vPos.y * 0.2 + time * 0.35));
          col += gridCol * grid * 0.28 * wave;

          float scan = exp(-pow(fract(vPos.y * 0.065 - time * 0.16) - 0.5, 2.0) * 90.0);
          col += vec3(0.18, 0.88, 1.0) * scan * (0.14 + grid * 0.35) * (1.0 - smoothstep(2.4, 4.8, ax));

          float railInner = 1.0 - smoothstep(0.022, 0.072, abs(ax - 1.38));
          float railOuter = 1.0 - smoothstep(0.025, 0.08, abs(ax - 3.65));
          col += vec3(0.0, 0.92, 1.0) * railInner * (0.8 + 0.25 * wave);
          col += vec3(1.0, 0.3, 0.85) * railOuter * 0.6;

          float bayGlow = exp(-pow(ax - 4.2, 2.0) / 1.75) * smoothstep(8.2, 6.2, vPos.y) * smoothstep(-11.4, -9.2, vPos.y);
          vec3 bayTint = mix(vec3(0.0, 0.82, 1.0), vec3(1.0, 0.32, 0.84), step(0.0, sin(vPos.y * 0.98)));
          col += bayTint * bayGlow * 0.34;

          float mirrorPool = exp(-(vPos.x * vPos.x / 4.2 + pow(vPos.y + 13.3, 2.0) / 2.8));
          col += vec3(0.28, 0.86, 1.0) * mirrorPool * 0.4;

          float portalL = exp(-(pow(vPos.x + 2.4, 2.0) + pow(vPos.y - 12.0, 2.0)) / 2.8);
          float portalR = exp(-(pow(vPos.x - 2.4, 2.0) + pow(vPos.y - 12.0, 2.0)) / 2.8);
          col += vec3(0.0, 0.9, 1.0) * portalL * 0.38;
          col += vec3(1.0, 0.32, 0.84) * portalR * 0.38;

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, HALL_L), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0, 0, Z_CENTER);
    return { mesh, mat };
  }

  function createHallArchitecture() {
    const group = new THREE.Group();

    const wallTex = createAnodizedMetalTextures(9, 2);
    const endTex = createAnodizedMetalTextures(3, 2);

    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex.map,
      bumpMap: wallTex.bumpMap,
      bumpScale: 0.032,
      roughnessMap: wallTex.roughnessMap,
      roughness: 0.46,
      metalness: 0.62
    });

    const endWallMat = new THREE.MeshStandardMaterial({
      map: endTex.map,
      bumpMap: endTex.bumpMap,
      bumpScale: 0.032,
      roughnessMap: endTex.roughnessMap,
      roughness: 0.46,
      metalness: 0.62
    });

    const ribMat = new THREE.MeshStandardMaterial({ color: '#101726', roughness: 0.34, metalness: 0.78 });
    const panelMat = new THREE.MeshStandardMaterial({ color: '#0d1424', roughness: 0.4, metalness: 0.7 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: '#080c17', roughness: 0.62, metalness: 0.45 });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: '#3bf0ff' });
    const magentaGlow = new THREE.MeshBasicMaterial({ color: '#ff5ce0' });
    const studioLight = new THREE.MeshBasicMaterial({ color: '#e2f4ff' });

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(HALL_L, HALL_H), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-HALL_W * 0.5, HALL_H * 0.5, Z_CENTER);
    group.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(HALL_L, HALL_H), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(HALL_W * 0.5, HALL_H * 0.5, Z_CENTER);
    group.add(rightWall);

    const northWall = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, HALL_H), endWallMat);
    northWall.position.set(0, HALL_H * 0.5, Z_MIN);
    group.add(northWall);

    const southWall = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, HALL_H), endWallMat);
    southWall.rotation.y = Math.PI;
    southWall.position.set(0, HALL_H * 0.5, Z_MAX);
    group.add(southWall);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, HALL_L), ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, HALL_H, Z_CENTER);
    group.add(ceiling);

    const spineGeo = new THREE.BoxGeometry(0.12, 0.08, HALL_L - 1.2);
    for (const sx of [-1.85, 1.85]) {
      const spine = new THREE.Mesh(spineGeo, ribMat);
      spine.position.set(sx, HALL_H - 0.1, Z_CENTER);
      group.add(spine);
    }

    const ribZs = [13.2, 10.6, 8.0, 4.8, 1.6, -1.6, -4.8, -8.0, -11.2, -14.2];
    ribZs.forEach((z, idx) => {
      const neonMat = idx % 2 === 0 ? cyanGlow : magentaGlow;

      for (const side of [-1, 1]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, HALL_H, 0.44), ribMat);
        col.position.set(side * (HALL_W * 0.5 - 0.21), HALL_H * 0.5, z);
        group.add(col);

        const colStrip = new THREE.Mesh(new THREE.BoxGeometry(0.055, HALL_H - 0.65, 0.075), neonMat);
        colStrip.position.set(side * (HALL_W * 0.5 - 0.43), HALL_H * 0.5, z);
        group.add(colStrip);

        const chamfer = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.34, 0.44), ribMat);
        chamfer.position.set(side * (HALL_W * 0.5 - 0.8), HALL_H - 0.62, z);
        chamfer.rotation.z = side * -Math.PI / 4;
        group.add(chamfer);

        const chamferGlow = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.045, 0.075), neonMat);
        chamferGlow.position.set(side * (HALL_W * 0.5 - 0.92), HALL_H - 0.74, z);
        chamferGlow.rotation.z = side * -Math.PI / 4;
        group.add(chamferGlow);
      }

      const beam = new THREE.Mesh(new THREE.BoxGeometry(HALL_W - 1.75, 0.38, 0.44), ribMat);
      beam.position.set(0, HALL_H - 0.19, z);
      group.add(beam);

      const beamStrip = new THREE.Mesh(new THREE.BoxGeometry(HALL_W - 2.35, 0.055, 0.08), neonMat);
      beamStrip.position.set(0, HALL_H - 0.4, z);
      group.add(beamStrip);
    });

    const beamShaderCyan = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color('#28e8ff') },
        uOpacity: { value: 0.07 }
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
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float v = smoothstep(0.0, 0.85, vUv.y) * (1.0 - smoothstep(0.92, 1.0, vUv.y));
          float h = sin(vUv.x * 3.14159265);
          gl_FragColor = vec4(uColor, v * h * uOpacity);
        }
      `
    });
    const beamShaderMagenta = beamShaderCyan.clone();
    beamShaderMagenta.uniforms = {
      uColor: { value: new THREE.Color('#ff4fd8') },
      uOpacity: { value: 0.07 }
    };

    const coneGeo = new THREE.ConeGeometry(1.25, 3.6, 16, 1, true);
    STAND_ZS.forEach((z, idx) => {
      for (const side of [-1, 1]) {
        const isCyan = (idx + (side > 0 ? 1 : 0)) % 2 === 0;
        const accent = isCyan ? cyanGlow : magentaGlow;

        const backPanel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.35, 2.35), panelMat);
        backPanel.position.set(side * (HALL_W * 0.5 - 0.08), 1.675, z);
        group.add(backPanel);

        const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.055, 2.25), accent);
        topBar.position.set(side * (HALL_W * 0.5 - 0.17), 3.3, z);
        group.add(topBar);

        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 1.75), ribMat);
        housing.position.set(side * 3.82, 3.65, z);
        group.add(housing);

        const studioBar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 1.6), studioLight);
        studioBar.position.set(side * 3.82, 3.6, z);
        group.add(studioBar);

        const wash = new THREE.Mesh(coneGeo, isCyan ? beamShaderCyan : beamShaderMagenta);
        wash.position.set(side * 4.15, 1.82, z);
        group.add(wash);
      }
    });

    const mirrorPlinth = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.12, 0.7), ribMat);
    mirrorPlinth.position.set(0, 0.06, -14.28);
    group.add(mirrorPlinth);

    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.05, 0.24), ribMat);
      fin.position.set(side * 1.66, 1.525, -14.34);
      group.add(fin);
      const finGlow = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.8, 0.06), side < 0 ? cyanGlow : magentaGlow);
      finGlow.position.set(side * 1.56, 1.52, -14.22);
      group.add(finGlow);
    }

    const creditsW = 7.2;
    const creditsH = 1.68;
    const creditsBacking = new THREE.Mesh(new THREE.BoxGeometry(creditsW + 0.2, creditsH + 0.2, 0.14), ribMat);
    creditsBacking.position.set(0, 4.42, -14.64);
    group.add(creditsBacking);

    const creditsSign = new THREE.Mesh(
      new THREE.PlaneGeometry(creditsW, creditsH),
      new THREE.MeshBasicMaterial({ map: createCreditsWallTexture() })
    );
    creditsSign.position.set(0, 4.42, -14.55);
    group.add(creditsSign);

    const hazeMat = new THREE.ShaderMaterial({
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
          float g = exp(-pow((vUv.x - 0.5) * 2.4, 2.0)) * (1.0 - smoothstep(0.0, 1.0, vUv.y));
          vec3 col = mix(vec3(0.0, 0.8, 1.0), vec3(0.95, 0.3, 0.82), vUv.x);
          gl_FragColor = vec4(col, g * 0.12);
        }
      `
    });
    const endHaze = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W - 0.6, 2.8), hazeMat);
    endHaze.position.set(0, 1.4, -14.45);
    group.add(endHaze);

    const baseboardL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.075, HALL_L), cyanGlow);
    baseboardL.position.set(-HALL_W * 0.5 + 0.035, 0.055, Z_CENTER);
    group.add(baseboardL);

    const baseboardR = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.075, HALL_L), magentaGlow);
    baseboardR.position.set(HALL_W * 0.5 - 0.035, 0.055, Z_CENTER);
    group.add(baseboardR);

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

    return new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.085,
      map: new THREE.CanvasTexture(c),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }));
  }

  AFRAME.registerComponent('gallery-100avatars-world', {
    init() {
      const root = this.el.object3D;
      this.floor = createObsidianFloor();
      this.embers = createDigitalEmbers();
      root.add(this.floor.mesh);
      root.add(createHallArchitecture());
      root.add(this.embers);

      const sceneEl = this.el.sceneEl;
      const attachValidation = () => {
        const portals = sceneEl.components && sceneEl.components['aw-portals'];
        if (!portals) return;
        portals.validate = ({ x, y, z }) =>
          Math.abs(y) < 0.5 &&
          Math.abs(x) <= 2.7 &&
          z >= -12.4 &&
          z <= 9.2 &&
          Math.hypot(x, z - 9.6) >= 2.1;
      };
      if (sceneEl.hasLoaded) attachValidation();
      else sceneEl.addEventListener('loaded', attachValidation, { once: true });
    },
    tick(t, dt) {
      if (this.floor) this.floor.mat.uniforms.time.value = t / 1000;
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
