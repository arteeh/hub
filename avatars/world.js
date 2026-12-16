(function () {
  const THREE = AFRAME.THREE;
  const PLAZA_RADIUS = 13.0;
  const PORTAL_STATIONS = [
    { x: 0, z: -10.6, color: '#00e5ff' },
    { x: -7.5, z: -7.5, color: '#ffb86c' },
    { x: 7.5, z: -7.5, color: '#6ee7b7' },
    { x: 10.54, z: 1.11, color: '#3dffa8' },
    { x: -10.54, z: 1.11, color: '#cbd5e1' }
  ];

  function hexToVec3(hex) {
    const n = parseInt(hex.slice(1), 16);
    return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
  }

  function seededHash(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function createBasaltTextures() {
    const size = 1024;
    const albedoC = document.createElement('canvas');
    const bumpC = document.createElement('canvas');
    const roughC = document.createElement('canvas');
    albedoC.width = bumpC.width = roughC.width = size;
    albedoC.height = bumpC.height = roughC.height = size;

    const aCtx = albedoC.getContext('2d');
    const bCtx = bumpC.getContext('2d');
    const rCtx = roughC.getContext('2d');
    const half = size * 0.5;

    const baseGrad = aCtx.createRadialGradient(half, half, 40, half, half, half);
    baseGrad.addColorStop(0, '#323c54');
    baseGrad.addColorStop(0.55, '#252e44');
    baseGrad.addColorStop(1, '#1a2133');
    aCtx.fillStyle = baseGrad;
    aCtx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#868686';
    bCtx.fillRect(0, 0, size, size);

    rCtx.fillStyle = '#8c8c8c';
    rCtx.fillRect(0, 0, size, size);

    const rings = [86, 168, 250, 332, 414, 488];
    for (let ri = 0; ri < rings.length - 1; ri++) {
      const r0 = rings[ri];
      const r1 = rings[ri + 1];
      const segs = ri < 2 ? 16 : 24;
      for (let s = 0; s < segs; s++) {
        const a0 = (s / segs) * Math.PI * 2;
        const a1 = ((s + 1) / segs) * Math.PI * 2;
        const v = seededHash(ri * 71 + s * 19);
        const delta = Math.round((v - 0.5) * 18);

        aCtx.beginPath();
        aCtx.arc(half, half, r1 - 2, a0 + 0.004, a1 - 0.004);
        aCtx.arc(half, half, r0 + 2, a1 - 0.004, a0 + 0.004, true);
        aCtx.closePath();
        aCtx.fillStyle = `rgb(${38 + delta}, ${47 + delta}, ${68 + delta})`;
        aCtx.fill();

        const rv = 115 + Math.round((v - 0.5) * 46);
        rCtx.beginPath();
        rCtx.arc(half, half, r1 - 2, a0 + 0.004, a1 - 0.004);
        rCtx.arc(half, half, r0 + 2, a1 - 0.004, a0 + 0.004, true);
        rCtx.closePath();
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fill();

        const bv = 136 + Math.round((v - 0.5) * 20);
        bCtx.beginPath();
        bCtx.arc(half, half, r1 - 3, a0 + 0.006, a1 - 0.006);
        bCtx.arc(half, half, r0 + 3, a1 - 0.006, a0 + 0.006, true);
        bCtx.closePath();
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fill();
      }
    }

    for (let i = 0; i < 4200; i++) {
      const x = seededHash(i * 3.1) * size;
      const y = seededHash(i * 7.7) * size;
      const w = 1 + seededHash(i * 11.3) * 4;
      const h = 1 + seededHash(i * 5.9) * 4;
      const bright = seededHash(i * 13.7) > 0.5;
      aCtx.fillStyle = bright ? 'rgba(130, 155, 200, 0.06)' : 'rgba(10, 14, 24, 0.12)';
      aCtx.fillRect(x, y, w, h);
      bCtx.fillStyle = bright ? 'rgba(200, 200, 200, 0.14)' : 'rgba(60, 60, 60, 0.16)';
      bCtx.fillRect(x, y, w, h);
    }

    aCtx.strokeStyle = 'rgba(14, 18, 30, 0.72)';
    aCtx.lineWidth = 3;
    bCtx.strokeStyle = '#242424';
    bCtx.lineWidth = 4;
    rCtx.strokeStyle = '#dcdcdc';
    rCtx.lineWidth = 4;

    rings.forEach((rad) => {
      for (const ctx of [aCtx, bCtx, rCtx]) {
        ctx.beginPath();
        ctx.arc(half, half, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
    });

    for (let s = 0; s < 24; s++) {
      const a = (s / 24) * Math.PI * 2;
      const inner = s % 3 === 0 ? 86 : 168;
      for (const ctx of [aCtx, bCtx, rCtx]) {
        ctx.beginPath();
        ctx.moveTo(half + Math.cos(a) * inner, half + Math.sin(a) * inner);
        ctx.lineTo(half + Math.cos(a) * 488, half + Math.sin(a) * 488);
        ctx.stroke();
      }
    }

    const brassRings = [86, 250, 488];
    brassRings.forEach((rad) => {
      aCtx.beginPath();
      aCtx.arc(half, half, rad, 0, Math.PI * 2);
      aCtx.strokeStyle = 'rgba(202, 174, 122, 0.55)';
      aCtx.lineWidth = 2.5;
      aCtx.stroke();

      rCtx.beginPath();
      rCtx.arc(half, half, rad, 0, Math.PI * 2);
      rCtx.strokeStyle = '#383838';
      rCtx.lineWidth = 4;
      rCtx.stroke();
    });

    const map = new THREE.CanvasTexture(albedoC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.anisotropy = 8;

    const roughnessMap = new THREE.CanvasTexture(roughC);
    roughnessMap.anisotropy = 8;

    return { map, bumpMap, roughnessMap };
  }

  function createStoneColumnTextures() {
    const size = 512;
    const albedoC = document.createElement('canvas');
    const bumpC = document.createElement('canvas');
    albedoC.width = bumpC.width = size;
    albedoC.height = bumpC.height = size;
    const aCtx = albedoC.getContext('2d');
    const bCtx = bumpC.getContext('2d');

    aCtx.fillStyle = '#242e45';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    const flutes = 16;
    const fw = size / flutes;
    for (let i = 0; i < flutes; i++) {
      const x = i * fw;
      const g = aCtx.createLinearGradient(x, 0, x + fw, 0);
      g.addColorStop(0, '#182033');
      g.addColorStop(0.5, '#344260');
      g.addColorStop(1, '#182033');
      aCtx.fillStyle = g;
      aCtx.fillRect(x, 0, fw, size);

      const bg = bCtx.createLinearGradient(x, 0, x + fw, 0);
      bg.addColorStop(0, '#444444');
      bg.addColorStop(0.5, '#d2d2d2');
      bg.addColorStop(1, '#444444');
      bCtx.fillStyle = bg;
      bCtx.fillRect(x, 0, fw, size);
    }

    for (let i = 0; i < 6; i++) {
      const y = (i / 6) * size;
      aCtx.fillStyle = 'rgba(12, 16, 28, 0.55)';
      aCtx.fillRect(0, y, size, 3);
      bCtx.fillStyle = '#202020';
      bCtx.fillRect(0, y, size, 4);
    }

    const map = new THREE.CanvasTexture(albedoC);
    map.colorSpace = THREE.SRGBColorSpace;
    const bumpMap = new THREE.CanvasTexture(bumpC);
    return { map, bumpMap };
  }

  function createHeaderSignTexture() {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 420;
    const ctx = c.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 2048, 420);
    bg.addColorStop(0, '#0a1226');
    bg.addColorStop(0.5, '#121f3d');
    bg.addColorStop(1, '#0b142a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 2048, 420);

    const glow = ctx.createRadialGradient(1024, 210, 40, 1024, 210, 860);
    glow.addColorStop(0, 'rgba(94, 242, 255, 0.14)');
    glow.addColorStop(0.6, 'rgba(255, 198, 130, 0.05)');
    glow.addColorStop(1, 'rgba(10, 18, 38, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 2048, 420);

    const accentGrad = ctx.createLinearGradient(280, 0, 1768, 0);
    accentGrad.addColorStop(0, 'rgba(0, 229, 255, 0)');
    accentGrad.addColorStop(0.25, '#5ef2ff');
    accentGrad.addColorStop(0.5, '#e8f6ff');
    accentGrad.addColorStop(0.75, '#ffd08a');
    accentGrad.addColorStop(1, 'rgba(255, 208, 138, 0)');
    ctx.fillStyle = accentGrad;
    ctx.fillRect(280, 322, 1488, 6);

    ctx.strokeStyle = 'rgba(130, 215, 255, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 2008, 380);

    ctx.fillStyle = '#f4f9ff';
    ctx.font = '800 144px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(94, 242, 255, 0.35)';
    ctx.shadowBlur = 24;
    ctx.fillText('A V A T A R   H U B', 1024, 194);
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

    ctx.fillStyle = '#0c1528';
    ctx.fillRect(0, 0, 768, 176);
    ctx.strokeStyle = 'rgba(126, 244, 255, 0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 752, 160);

    ctx.fillStyle = '#edf6ff';
    ctx.font = '700 48px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MIRROR', 384, 88);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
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
          vec3 d = normalize(vDir);
          float h = clamp(d.y, -1.0, 1.0);

          vec3 zenith = vec3(0.025, 0.055, 0.155);
          vec3 mid = vec3(0.085, 0.155, 0.325);
          vec3 horizon = vec3(0.24, 0.28, 0.46);
          vec3 warmGlow = vec3(0.92, 0.56, 0.38);
          vec3 abyss = vec3(0.02, 0.035, 0.085);

          vec3 col = mix(horizon, mid, smoothstep(0.0, 0.28, max(h, 0.0)));
          col = mix(col, zenith, smoothstep(0.24, 0.85, max(h, 0.0)));
          col = mix(col, abyss, smoothstep(0.0, -0.32, h));

          float sunDot = max(dot(d, normalize(vec3(0.62, 0.14, 0.77))), 0.0);
          float horizonBand = exp(-abs(h - 0.03) * 9.0);
          col += warmGlow * horizonBand * (0.32 + 0.48 * pow(sunDot, 2.8));
          col += vec3(0.10, 0.42, 0.62) * exp(-abs(h - 0.10) * 6.5) * 0.22;

          float az = atan(d.z, d.x);
          float wave1 = sin(az * 3.0 + time * 0.18 + sin(az * 2.0 - time * 0.11) * 1.4);
          float wave2 = sin(az * 5.0 - time * 0.14 + cos(az * 3.0 + time * 0.09));
          float band1 = exp(-pow((h - 0.36 - wave1 * 0.09) * 8.5, 2.0));
          float band2 = exp(-pow((h - 0.48 - wave2 * 0.08) * 10.0, 2.0));
          float curtain = 0.55 + 0.45 * sin(az * 14.0 + time * 0.35 + h * 18.0);
          vec3 auroraA = vec3(0.08, 0.78, 0.72) * band1 * curtain * 0.32;
          vec3 auroraB = vec3(0.45, 0.32, 0.88) * band2 * (0.6 + 0.4 * sin(az * 9.0 - time * 0.25)) * 0.26;
          col += (auroraA + auroraB) * smoothstep(0.08, 0.25, h) * (1.0 - smoothstep(0.68, 0.92, h));

          if (h > 0.06) {
            vec3 sp = d * 84.0;
            vec3 cell = floor(sp);
            vec3 local = fract(sp) - 0.5;
            float s = hash(cell);
            if (s > 0.978) {
              float dist = length(local);
              float star = smoothstep(0.18, 0.015, dist);
              float twinkle = 0.65 + 0.35 * sin(time * 2.4 + s * 73.0);
              vec3 tint = mix(vec3(0.78, 0.92, 1.0), vec3(1.0, 0.88, 0.74), fract(s * 31.7));
              col += tint * star * smoothstep(0.06, 0.40, h) * twinkle * 1.05;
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
    const group = new THREE.Group();
    const textures = createBasaltTextures();

    const stoneMat = new THREE.MeshStandardMaterial({
      map: textures.map,
      bumpMap: textures.bumpMap,
      bumpScale: 0.045,
      roughnessMap: textures.roughnessMap,
      roughness: 0.62,
      metalness: 0.18
    });
    const stoneDisc = new THREE.Mesh(new THREE.CircleGeometry(PLAZA_RADIUS, 128), stoneMat);
    stoneDisc.rotation.x = -Math.PI / 2;
    group.add(stoneDisc);

    const channelDirs = PORTAL_STATIONS.map((p) => {
      const len = Math.hypot(p.x, p.z);
      return new THREE.Vector2(p.x / len, p.z / len);
    });
    const channelCols = PORTAL_STATIONS.map((p) => hexToVec3(p.color));
    const poolPos = PORTAL_STATIONS.map((p) => new THREE.Vector2(p.x, p.z));

    const overlayMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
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
          vec3 col = vec3(0.0);

          float compass1 = 1.0 - smoothstep(0.015, 0.055, abs(r - 2.15));
          float compass2 = 1.0 - smoothstep(0.012, 0.04, abs(r - 6.35));
          float outerGlow = 1.0 - smoothstep(0.02, 0.08, abs(r - (R - 0.55)));
          float ringWave = 0.65 + 0.35 * sin(r * 0.7 - time * 1.4);

          col += vec3(0.32, 0.86, 1.0) * (compass1 * 0.45 + outerGlow * 0.35) * ringWave;
          col += vec3(0.95, 0.76, 0.46) * compass2 * 0.25;

          float pulse = 0.72 + 0.28 * sin(r * 0.9 - time * 1.8);
          for (int i = 0; i < ${PORTAL_STATIONS.length}; i++) {
            float proj = dot(vPos, channelDir[i]);
            vec2 perpVec = vPos - channelDir[i] * proj;
            float perp = length(perpVec);
            float inSpan = smoothstep(2.05, 2.5, proj) * (1.0 - smoothstep(9.8, 10.55, proj));
            float core = (1.0 - smoothstep(0.035, 0.11, perp)) * inSpan;
            float halo = exp(-perp * perp / 0.16) * inSpan * 0.24;
            col += channelCol[i] * (core * 0.85 * pulse + halo);

            vec2 dp = vPos - poolPos[i];
            float d2 = dot(dp, dp);
            col += channelCol[i] * exp(-d2 / 3.4) * 0.42;
            float padRing = 1.0 - smoothstep(0.025, 0.075, abs(sqrt(d2) - 1.38));
            col += channelCol[i] * padRing * 0.55;
          }

          float a = clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0);
          gl_FragColor = vec4(col, a);
        }
      `
    });
    const overlay = new THREE.Mesh(new THREE.CircleGeometry(PLAZA_RADIUS - 0.05, 128), overlayMat);
    overlay.rotation.x = -Math.PI / 2;
    overlay.position.y = 0.008;
    group.add(overlay);

    return { group, mat: overlayMat };
  }

  function createSteppedBase() {
    const group = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#1b2338', roughness: 0.7, metalness: 0.28 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: '#8f7550', roughness: 0.34, metalness: 0.76 });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: '#6eefff' });
    const goldGlow = new THREE.MeshBasicMaterial({ color: '#ffd08a' });

    const apron = new THREE.Mesh(new THREE.CylinderGeometry(PLAZA_RADIUS + 0.18, PLAZA_RADIUS - 0.55, 0.75, 96), stoneMat);
    apron.position.y = -0.38;
    group.add(apron);

    const underRim = new THREE.Mesh(new THREE.CylinderGeometry(PLAZA_RADIUS - 0.85, PLAZA_RADIUS - 4.2, 2.2, 48), stoneMat);
    underRim.position.y = -1.85;
    group.add(underRim);

    const brassBand = new THREE.Mesh(new THREE.TorusGeometry(PLAZA_RADIUS + 0.06, 0.055, 10, 128), bronzeMat);
    brassBand.rotation.x = Math.PI / 2;
    brassBand.position.y = 0.02;
    group.add(brassBand);

    const rimLight = new THREE.Mesh(new THREE.TorusGeometry(PLAZA_RADIUS - 0.08, 0.032, 8, 128), cyanGlow);
    rimLight.rotation.x = Math.PI / 2;
    rimLight.position.y = 0.04;
    group.add(rimLight);

    const daisOuter = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.25, 0.05, 64), stoneMat);
    daisOuter.position.y = 0.025;
    group.add(daisOuter);

    const daisInner = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.72, 0.07, 64), bronzeMat);
    daisInner.position.y = 0.038;
    group.add(daisInner);

    const daisCap = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.48, 0.075, 64), stoneMat);
    daisCap.position.y = 0.042;
    group.add(daisCap);

    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(1.98, 0.026, 8, 72), cyanGlow);
    ringOuter.rotation.x = Math.PI / 2;
    ringOuter.position.y = 0.06;
    group.add(ringOuter);

    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.022, 8, 72), goldGlow);
    ringInner.rotation.x = Math.PI / 2;
    ringInner.position.y = 0.082;
    group.add(ringInner);

    return group;
  }

  function createColonnadeAndDome() {
    const group = new THREE.Group();
    const colTex = createStoneColumnTextures();
    const pillarMat = new THREE.MeshStandardMaterial({
      map: colTex.map,
      bumpMap: colTex.bumpMap,
      bumpScale: 0.03,
      roughness: 0.54,
      metalness: 0.25
    });
    const darkMetal = new THREE.MeshStandardMaterial({ color: '#1b243b', roughness: 0.36, metalness: 0.72 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: '#9c7e54', roughness: 0.32, metalness: 0.8 });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: '#6eeeff' });
    const warmGlow = new THREE.MeshBasicMaterial({ color: '#ffcf86' });

    const count = 12;
    const radius = 12.55;
    const pillarH = 6.3;
    const oculusR = 4.6;
    const oculusY = 11.4;

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.PI / 12;
      const x = Math.sin(a) * radius;
      const z = -Math.cos(a) * radius;
      const isWarm = i % 2 === 1;
      const slitMat = isWarm ? warmGlow : cyanGlow;

      const colGroup = new THREE.Group();
      colGroup.position.set(x, 0, z);
      colGroup.rotation.y = -a;

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.52, 12), darkMetal);
      base.position.y = 0.26;
      colGroup.add(base);

      const baseCollar = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.03, 8, 24), bronzeMat);
      baseCollar.rotation.x = Math.PI / 2;
      baseCollar.position.y = 0.53;
      colGroup.add(baseCollar);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, pillarH - 0.9, 16), pillarMat);
      shaft.position.y = 0.52 + (pillarH - 0.9) * 0.5;
      colGroup.add(shaft);

      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.065, pillarH - 1.4, 0.06), slitMat);
      slit.position.set(0, 0.55 + (pillarH - 0.9) * 0.5, 0.30);
      colGroup.add(slit);

      const capCollar = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 8, 24), bronzeMat);
      capCollar.rotation.x = Math.PI / 2;
      capCollar.position.y = pillarH - 0.36;
      colGroup.add(capCollar);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.31, 0.38, 12), darkMetal);
      cap.position.y = pillarH - 0.19;
      colGroup.add(cap);

      group.add(colGroup);

      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(Math.sin(a) * radius, pillarH, -Math.cos(a) * radius),
        new THREE.Vector3(Math.sin(a) * (radius * 0.84), oculusY - 0.5, -Math.cos(a) * (radius * 0.84)),
        new THREE.Vector3(Math.sin(a) * oculusR, oculusY, -Math.cos(a) * oculusR)
      );
      const ribGeo = new THREE.TubeGeometry(curve, 18, 0.095, 8, false);
      const rib = new THREE.Mesh(ribGeo, darkMetal);
      group.add(rib);

      const ribAccentGeo = new THREE.TubeGeometry(curve, 18, 0.028, 6, false);
      const ribAccent = new THREE.Mesh(ribAccentGeo, isWarm ? warmGlow : cyanGlow);
      ribAccent.position.y = -0.09;
      group.add(ribAccent);
    }

    const cornice = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.14, 12, 120), darkMetal);
    cornice.rotation.x = Math.PI / 2;
    cornice.position.y = pillarH;
    group.add(cornice);

    const corniceTrim = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.11, 0.035, 8, 120), bronzeMat);
    corniceTrim.rotation.x = Math.PI / 2;
    corniceTrim.position.y = pillarH - 0.1;
    group.add(corniceTrim);

    const corniceLight = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.14, 0.025, 8, 120), cyanGlow);
    corniceLight.rotation.x = Math.PI / 2;
    corniceLight.position.y = pillarH - 0.16;
    group.add(corniceLight);

    const oculus = new THREE.Mesh(new THREE.TorusGeometry(oculusR, 0.14, 12, 72), darkMetal);
    oculus.rotation.x = Math.PI / 2;
    oculus.position.y = oculusY;
    group.add(oculus);

    const oculusBrass = new THREE.Mesh(new THREE.TorusGeometry(oculusR - 0.09, 0.04, 8, 72), bronzeMat);
    oculusBrass.rotation.x = Math.PI / 2;
    oculusBrass.position.y = oculusY - 0.06;
    group.add(oculusBrass);

    const oculusGlow = new THREE.Mesh(new THREE.TorusGeometry(oculusR - 0.14, 0.024, 8, 72), warmGlow);
    oculusGlow.rotation.x = Math.PI / 2;
    oculusGlow.position.y = oculusY - 0.1;
    group.add(oculusGlow);

    return group;
  }

  function createHeaderMonument() {
    const group = new THREE.Group();
    group.position.set(0, 0, -10.55);

    const frameMat = new THREE.MeshStandardMaterial({ color: '#1a2540', roughness: 0.34, metalness: 0.72 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: '#a88758', roughness: 0.3, metalness: 0.8 });
    const signW = 6.8;
    const signH = 1.38;
    const signY = 5.42;

    const backing = new THREE.Mesh(new THREE.BoxGeometry(signW + 0.24, signH + 0.22, 0.16), frameMat);
    backing.position.set(0, signY, -0.09);
    group.add(backing);

    const topBar = new THREE.Mesh(new THREE.BoxGeometry(signW + 0.32, 0.06, 0.2), bronzeMat);
    topBar.position.set(0, signY + signH * 0.5 + 0.12, -0.09);
    group.add(topBar);

    const botBar = new THREE.Mesh(new THREE.BoxGeometry(signW + 0.32, 0.06, 0.2), bronzeMat);
    botBar.position.set(0, signY - signH * 0.5 - 0.12, -0.09);
    group.add(botBar);

    const signMat = new THREE.MeshBasicMaterial({ map: createHeaderSignTexture() });
    const signFace = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), signMat);
    signFace.position.set(0, signY, 0.0);
    group.add(signFace);

    const backFace = new THREE.Mesh(new THREE.PlaneGeometry(signW, signH), signMat);
    backFace.position.set(0, signY, -0.18);
    backFace.rotation.y = Math.PI;
    group.add(backFace);

    return group;
  }

  function createVolumetricBeams() {
    const group = new THREE.Group();
    const beamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color('#7ae8ff') },
        uOpacity: { value: 0.085 }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalDir;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormalDir = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormalDir;
        varying vec3 vViewDir;
        void main() {
          float fadeV = smoothstep(0.0, 0.32, vUv.y) * (1.0 - smoothstep(0.58, 1.0, vUv.y));
          float softEdge = pow(abs(dot(normalize(vNormalDir), normalize(vViewDir))), 2.6);
          float alpha = fadeV * softEdge * uOpacity;
          gl_FragColor = vec4(uColor, alpha);
        }
      `
    });

    const centerCone = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 2.0, 11.2, 32, 1, true), beamMat);
    centerCone.position.set(0, 5.65, 0);
    group.add(centerCone);

    return group;
  }

  function createMirrorPlinth() {
    const group = new THREE.Group();
    group.position.set(-5.2, 0, 4.8);
    group.rotation.y = THREE.MathUtils.degToRad(52);

    const stoneMat = new THREE.MeshStandardMaterial({ color: '#24304c', roughness: 0.45, metalness: 0.42 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: '#9c7e54', roughness: 0.32, metalness: 0.78 });

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.11, 0.62), stoneMat);
    plinth.position.set(0, 0.055, 0.02);
    group.add(plinth);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.025, 0.66), bronzeMat);
    trim.position.set(0, 0.115, 0.02);
    group.add(trim);

    const labelMat = new THREE.MeshBasicMaterial({ map: createMirrorLabelTexture() });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.27), labelMat);
    label.position.set(0, 2.66, 0.02);
    group.add(label);

    return group;
  }

  function createFloatingMotes() {
    const count = 220;
    const pos = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    const c1 = new THREE.Color('#7ef4ff');
    const c2 = new THREE.Color('#ffd699');

    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.6 + Math.random() * (PLAZA_RADIUS + 2.5);
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 0.5 + Math.random() * 9.5;
      pos[i * 3 + 2] = Math.sin(a) * r;

      const pick = i % 3 === 0 ? c2 : c1;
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
    g.addColorStop(0.35, 'rgba(220,242,255,0.65)');
    g.addColorStop(1, 'rgba(180,210,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);

    return new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.11,
      map: new THREE.CanvasTexture(c),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }));
  }

  AFRAME.registerComponent('avatar-hub-world', {
    init() {
      const root = this.el.object3D;
      this.sky = createSkyDome();
      this.floor = createPlazaFloor();
      this.motes = createFloatingMotes();

      root.add(this.sky.mesh);
      root.add(this.floor.group);
      root.add(createSteppedBase());
      root.add(createColonnadeAndDome());
      root.add(createHeaderMonument());
      root.add(createVolumetricBeams());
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
          if (y > 10.2) y = 0.5;
          attr.setY(i, y);
        }
        attr.needsUpdate = true;
      }
    }
  });
})();
