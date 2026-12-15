(function () {
  const THREE = AFRAME.THREE;
  const PLAZA_RADIUS = 13.2;

  const PORTAL_STATIONS = [
    { x: 0, z: -10.6, color: '#00e5ff' },
    { x: -7.09, z: -7.88, color: '#ffb86c' },
    { x: 7.09, z: -7.88, color: '#6ee7b7' },
    { x: -10.54, z: 1.11, color: '#ff4fd8' },
    { x: 10.54, z: 1.11, color: '#3dffa8' },
    { x: 7.09, z: 7.88, color: '#cbd5e1' }
  ];

  function hexToVec3(hex) {
    const n = parseInt(hex.slice(1), 16);
    return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
  }

  function makeRoundedRect(ctx, x, y, w, h, r) {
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

  function createHeaderSignTexture() {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 512;
    const ctx = c.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 2048, 512);
    bg.addColorStop(0, '#101b36');
    bg.addColorStop(0.5, '#17254a');
    bg.addColorStop(1, '#101b36');
    makeRoundedRect(ctx, 18, 18, 2012, 476, 36);
    ctx.fillStyle = bg;
    ctx.fill();

    const border = ctx.createLinearGradient(0, 0, 2048, 0);
    border.addColorStop(0, '#ffb86c');
    border.addColorStop(0.5, '#00e5ff');
    border.addColorStop(1, '#6ee7b7');
    ctx.lineWidth = 8;
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.fillStyle = 'rgba(0, 229, 255, 0.14)';
    makeRoundedRect(ctx, 764, 54, 520, 46, 23);
    ctx.fill();
    ctx.fillStyle = '#9beeff';
    ctx.font = '600 24px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OPEN AVATAR DIRECTORY · WEB VR', 1024, 78);

    ctx.fillStyle = '#f8fbff';
    ctx.font = '800 132px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('OPEN AVATAR HUB', 1024, 232);

    ctx.fillStyle = '#c8daf5';
    ctx.font = '500 40px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('Curated open-license avatars for Web VR · Walk through a portal to browse', 1024, 366);

    const rule = ctx.createLinearGradient(320, 0, 1728, 0);
    rule.addColorStop(0, 'rgba(255,184,108,0)');
    rule.addColorStop(0.25, 'rgba(255,184,108,0.8)');
    rule.addColorStop(0.5, 'rgba(0,229,255,0.95)');
    rule.addColorStop(0.75, 'rgba(110,231,183,0.8)');
    rule.addColorStop(1, 'rgba(110,231,183,0)');
    ctx.fillStyle = rule;
    ctx.fillRect(320, 424, 1408, 4);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function createMirrorLabelTexture() {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 192;
    const ctx = c.getContext('2d');
    makeRoundedRect(ctx, 8, 8, 752, 176, 24);
    ctx.fillStyle = '#121d38';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#6ec8ff';
    ctx.stroke();

    ctx.fillStyle = '#f4f8ff';
    ctx.font = '700 46px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MIRROR', 384, 72);

    ctx.fillStyle = '#a7c6ea';
    ctx.font = '500 30px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('Check your current avatar look', 384, 132);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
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
        void main() {
          float h = clamp(vDir.y, -1.0, 1.0);
          vec3 zenith = vec3(0.05, 0.10, 0.24);
          vec3 mid = vec3(0.14, 0.23, 0.44);
          vec3 horizon = vec3(0.36, 0.39, 0.56);
          vec3 warmBand = vec3(0.86, 0.60, 0.46);
          vec3 abyss = vec3(0.04, 0.06, 0.14);

          vec3 col = mix(horizon, mid, smoothstep(0.0, 0.32, max(h, 0.0)));
          col = mix(col, zenith, smoothstep(0.28, 0.88, max(h, 0.0)));
          col = mix(col, abyss, smoothstep(0.0, -0.35, h));

          float sunDir = max(dot(normalize(vDir), normalize(vec3(0.55, 0.16, 0.82))), 0.0);
          float horizonGlow = exp(-abs(h - 0.04) * 9.5);
          col += warmBand * horizonGlow * (0.28 + 0.36 * pow(sunDir, 3.0));
          col += vec3(0.16, 0.45, 0.65) * exp(-abs(h - 0.08) * 7.5) * 0.16;

          if (h > 0.10) {
            vec3 sp = vDir * 72.0;
            vec3 cell = floor(sp);
            vec3 local = fract(sp) - 0.5;
            float s = hash(cell);
            if (s > 0.982) {
              float d = length(local);
              float dotGlow = smoothstep(0.16, 0.02, d);
              float twinkle = 0.7 + 0.3 * sin(time * 2.2 + s * 62.0);
              col += vec3(0.88, 0.95, 1.0) * dotGlow * smoothstep(0.10, 0.45, h) * twinkle * 0.95;
            }
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(95, 48, 32), mat);
    return { mesh, mat };
  }

  function createPlazaFloor() {
    const channelDirs = PORTAL_STATIONS.map((p) => {
      const len = Math.hypot(p.x, p.z);
      return new THREE.Vector2(p.x / len, p.z / len);
    });
    const channelCols = PORTAL_STATIONS.map((p) => hexToVec3(p.color));
    const poolPos = PORTAL_STATIONS.map((p) => new THREE.Vector2(p.x, p.z));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        channelDir: { value: channelDirs },
        channelCol: { value: channelCols },
        poolPos: { value: poolPos }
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
        uniform vec2 channelDir[${PORTAL_STATIONS.length}];
        uniform vec3 channelCol[${PORTAL_STATIONS.length}];
        uniform vec2 poolPos[${PORTAL_STATIONS.length}];
        varying vec2 vPos;
        const float R = ${PLAZA_RADIUS.toFixed(1)};

        void main() {
          float r = length(vPos);
          float a = atan(vPos.y, vPos.x);

          vec3 innerStone = vec3(0.24, 0.28, 0.38);
          vec3 outerStone = vec3(0.16, 0.19, 0.28);
          vec3 col = mix(innerStone, outerStone, smoothstep(1.2, R, r));

          float stoneGrain = sin(vPos.x * 5.2 + sin(vPos.y * 3.7)) * 0.5 + 0.5;
          col += vec3(0.015, 0.018, 0.025) * stoneGrain;

          float ringStep = abs(fract(r / 2.2 + 0.5) - 0.5) * 2.2;
          float seamRing = 1.0 - smoothstep(0.008, 0.028, ringStep);
          float sectorCount = 24.0;
          float angleStep = 6.2831853 / sectorCount;
          float spokeDist = abs(fract(a / angleStep + 0.5) - 0.5) * angleStep * max(r, 0.5);
          float seamSpoke = (1.0 - smoothstep(0.008, 0.026, spokeDist)) * smoothstep(1.8, 2.4, r);
          col = mix(col, vec3(0.11, 0.14, 0.21), max(seamRing, seamSpoke) * 0.55);

          float compassRing1 = 1.0 - smoothstep(0.02, 0.06, abs(r - 2.1));
          float compassRing2 = 1.0 - smoothstep(0.015, 0.045, abs(r - 6.6));
          float outerBrass = 1.0 - smoothstep(0.03, 0.09, abs(r - (R - 0.45)));
          vec3 brass = vec3(0.76, 0.86, 0.98);
          col += brass * (compassRing1 * 0.42 + compassRing2 * 0.22 + outerBrass * 0.5);

          float pulse = 0.72 + 0.28 * sin(r * 0.85 - time * 1.6);
          for (int i = 0; i < ${PORTAL_STATIONS.length}; i++) {
            float proj = dot(vPos, channelDir[i]);
            vec2 perpVec = vPos - channelDir[i] * proj;
            float perp = length(perpVec);
            float inSpan = smoothstep(2.05, 2.45, proj) * (1.0 - smoothstep(9.9, 10.6, proj));
            float strip = (1.0 - smoothstep(0.045, 0.13, perp)) * inSpan;
            float halo = exp(-perp * perp / 0.18) * inSpan * 0.22;
            col += channelCol[i] * (strip * 0.78 * pulse + halo);

            vec2 dp = vPos - poolPos[i];
            float pool = exp(-dot(dp, dp) / 2.6);
            col += channelCol[i] * pool * 0.28;
          }

          float centerGlow = exp(-r * r / 3.4);
          col += vec3(0.28, 0.62, 0.85) * centerGlow * 0.24;

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(PLAZA_RADIUS, 160), mat);
    mesh.rotation.x = -Math.PI / 2;
    return { mesh, mat };
  }

  function createArchColonnade() {
    const group = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#c6d1e3', roughness: 0.55, metalness: 0.12 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#4c5f82', roughness: 0.35, metalness: 0.55 });
    const glowCyan = new THREE.MeshBasicMaterial({ color: '#8ae8ff' });
    const glowWarm = new THREE.MeshBasicMaterial({ color: '#ffd4a3' });

    const count = 12;
    const colR = PLAZA_RADIUS + 0.25;
    for (let i = 0; i < count; i++) {
      const deg = i * (360 / count) + 15;
      const rad = THREE.MathUtils.degToRad(deg);
      const x = Math.sin(rad) * colR;
      const z = -Math.cos(rad) * colR;

      const pillar = new THREE.Group();
      pillar.position.set(x, 0, z);
      pillar.rotation.y = -rad;

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.45, 8), trimMat);
      base.position.y = 0.225;
      pillar.add(base);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 5.1, 12), stoneMat);
      shaft.position.y = 2.95;
      pillar.add(shaft);

      const fluteGlow = new THREE.Mesh(new THREE.BoxGeometry(0.07, 4.4, 0.08), i % 2 === 0 ? glowCyan : glowWarm);
      fluteGlow.position.set(0, 2.95, 0.26);
      pillar.add(fluteGlow);

      const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.26, 0.36, 8), trimMat);
      capital.position.y = 5.65;
      pillar.add(capital);

      const floatCrown = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 10, 24), i % 2 === 0 ? glowCyan : glowWarm);
      floatCrown.rotation.x = Math.PI / 2;
      floatCrown.position.y = 6.25;
      pillar.add(floatCrown);

      group.add(pillar);
    }

    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(colR, 0.14, 12, 144), stoneMat);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = 6.95;
    group.add(haloRing);

    const innerLightRing = new THREE.Mesh(new THREE.TorusGeometry(colR - 0.16, 0.035, 8, 144), glowCyan);
    innerLightRing.rotation.x = Math.PI / 2;
    innerLightRing.position.y = 6.92;
    group.add(innerLightRing);

    return group;
  }

  function createSteppedBase() {
    const group = new THREE.Group();
    const slateMat = new THREE.MeshStandardMaterial({ color: '#2b3550', roughness: 0.65, metalness: 0.2 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#5b6f96', roughness: 0.35, metalness: 0.5 });
    const accentGlow = new THREE.MeshBasicMaterial({ color: '#6ee7ff' });

    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(PLAZA_RADIUS + 0.15, PLAZA_RADIUS + 0.45, 0.42, 128), slateMat);
    tier1.position.y = -0.22;
    group.add(tier1);

    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(PLAZA_RADIUS + 0.55, PLAZA_RADIUS + 0.9, 0.5, 128), trimMat);
    tier2.position.y = -0.68;
    group.add(tier2);

    const underBowl = new THREE.Mesh(new THREE.ConeGeometry(PLAZA_RADIUS + 0.7, 5.2, 48), slateMat);
    underBowl.rotation.x = Math.PI;
    underBowl.position.y = -3.53;
    group.add(underBowl);

    const rimLight = new THREE.Mesh(new THREE.TorusGeometry(PLAZA_RADIUS + 0.08, 0.035, 8, 160), accentGlow);
    rimLight.rotation.x = Math.PI / 2;
    rimLight.position.y = 0.02;
    group.add(rimLight);

    const centerMedallion = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.85, 0.04, 48), trimMat);
    centerMedallion.position.y = 0.02;
    group.add(centerMedallion);

    const centerRing = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.03, 8, 64), accentGlow);
    centerRing.rotation.x = Math.PI / 2;
    centerRing.position.y = 0.045;
    group.add(centerRing);

    return group;
  }

  function createHeaderMonument() {
    const group = new THREE.Group();
    group.position.set(0, 0, -10.5);

    const frameMat = new THREE.MeshStandardMaterial({ color: '#243456', roughness: 0.35, metalness: 0.65 });
    const signW = 7.4;
    const signH = 1.85;

    const backing = new THREE.Mesh(new THREE.BoxGeometry(signW + 0.2, signH + 0.2, 0.14), frameMat);
    backing.position.set(0, 4.95, -0.09);
    group.add(backing);

    const signMat = new THREE.MeshBasicMaterial({ map: createHeaderSignTexture() });
    const signFace = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), signMat);
    signFace.position.set(0, 4.95, 0.0);
    group.add(signFace);

    const backFace = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), signMat);
    backFace.position.set(0, 4.95, -0.18);
    backFace.rotation.y = Math.PI;
    group.add(backFace);

    return group;
  }

  function createMirrorPlinth() {
    const group = new THREE.Group();
    group.position.set(-5.2, 0, 4.8);
    group.rotation.y = THREE.MathUtils.degToRad(52);

    const stoneMat = new THREE.MeshStandardMaterial({ color: '#394869', roughness: 0.45, metalness: 0.35 });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.1, 0.55), stoneMat);
    plinth.position.set(0, 0.05, 0.02);
    group.add(plinth);

    const labelMat = new THREE.MeshBasicMaterial({ map: createMirrorLabelTexture() });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.35), labelMat);
    label.position.set(0, 2.74, 0.02);
    group.add(label);

    return group;
  }

  function createFloatingMotes() {
    const count = 180;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 2.5 + Math.random() * (PLAZA_RADIUS + 4.5);
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 0.6 + Math.random() * 8.0;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(190,235,255,0.65)');
    g.addColorStop(1, 'rgba(180,210,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);

    const points = new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.11,
      map: new THREE.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: '#dff4ff'
    }));
    return points;
  }

  AFRAME.registerComponent('avatar-hub-world', {
    init() {
      const root = this.el.object3D;
      this.sky = createSkyDome();
      this.floor = createPlazaFloor();
      this.motes = createFloatingMotes();

      root.add(this.sky.mesh);
      root.add(this.floor.mesh);
      root.add(createSteppedBase());
      root.add(createArchColonnade());
      root.add(createHeaderMonument());
      root.add(createMirrorPlinth());
      root.add(this.motes);

      const sceneEl = this.el.sceneEl;
      const attachValidation = () => {
        const portals = sceneEl.components && sceneEl.components['aw-portals'];
        if (!portals) return;
        portals.validate = ({ x, y, z }) =>
          Math.abs(y) < 0.5 &&
          Math.hypot(x, z) <= 11.4 &&
          Math.hypot(x, z - 8.5) >= 2.4 &&
          Math.hypot(x + 5.2, z - 4.8) >= 2.2 &&
          PORTAL_STATIONS.every((p) => Math.hypot(p.x - x, p.z - z) >= 2.0);
      };
      if (sceneEl.hasLoaded) attachValidation();
      else sceneEl.addEventListener('loaded', attachValidation, { once: true });
    },
    tick(t, dt) {
      const sec = t / 1000;
      if (this.sky) this.sky.mat.uniforms.time.value = sec;
      if (this.floor) this.floor.mat.uniforms.time.value = sec;
      if (this.motes) {
        const attr = this.motes.geometry.attributes.position;
        const step = Math.min(dt, 100) / 1000;
        for (let i = 0; i < attr.count; i++) {
          let y = attr.getY(i) + step * (0.14 + (i % 5) * 0.03);
          if (y > 8.6) y = 0.5;
          attr.setY(i, y);
        }
        attr.needsUpdate = true;
      }
    }
  });
})();
