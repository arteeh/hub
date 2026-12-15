(function () {
  const THREE = AFRAME.THREE;
  const HALL_W = 10.6;
  const HALL_H = 5.9;
  const Z_MIN = -14.8;
  const Z_MAX = 13.0;
  const HALL_L = Z_MAX - Z_MIN;
  const Z_CENTER = (Z_MIN + Z_MAX) * 0.5;
  const STAND_ZS = [6.4, 3.2, 0, -3.2, -6.4, -9.6];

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

  function createCreditsWallTexture() {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 512;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 2048, 512);
    grad.addColorStop(0, '#0d1428');
    grad.addColorStop(0.5, '#141e3a');
    grad.addColorStop(1, '#1a1230');
    drawRoundedRect(ctx, 16, 16, 2016, 480, 30);
    ctx.fillStyle = grad;
    ctx.fill();

    const border = ctx.createLinearGradient(0, 0, 2048, 0);
    border.addColorStop(0, '#00e5ff');
    border.addColorStop(0.5, '#9d7dff');
    border.addColorStop(1, '#ff4fd8');
    ctx.lineWidth = 8;
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.fillStyle = '#73f0ff';
    ctx.font = '700 28px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ATTRIBUTION & CREDITS', 1024, 78);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 104px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('100Avatars Collection', 1024, 198);

    ctx.fillStyle = '#d8e7ff';
    ctx.font = '500 38px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('Created by Polygonal Mind & M3 · Licensed CC0 1.0 Public Domain · Hosted on Arweave', 1024, 326);

    ctx.fillStyle = '#ff9be8';
    ctx.font = '600 30px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('Walk up to any mirror stand to preview & wear an avatar · Full mirror below', 1024, 412);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function createEntryBannerTexture() {
    const c = document.createElement('canvas');
    c.width = 1600;
    c.height = 320;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 1600, 0);
    grad.addColorStop(0, '#0c152b');
    grad.addColorStop(0.5, '#131d3a');
    grad.addColorStop(1, '#1a112d');
    drawRoundedRect(ctx, 12, 12, 1576, 296, 26);
    ctx.fillStyle = grad;
    ctx.fill();

    const stroke = ctx.createLinearGradient(0, 0, 1600, 0);
    stroke.addColorStop(0, '#00e5ff');
    stroke.addColorStop(1, '#ff4fd8');
    ctx.lineWidth = 7;
    ctx.strokeStyle = stroke;
    ctx.stroke();

    ctx.fillStyle = '#f8fbff';
    ctx.font = '800 84px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('100AVATARS GALLERY', 800, 118);

    ctx.fillStyle = '#9fe9ff';
    ctx.font = '600 34px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('Polygonal Mind & M3 · CC0 1.0 Public Domain · 12 Open Avatars', 800, 224);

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
          vec3 col = vec3(0.06, 0.08, 0.14);

          vec2 g = abs(fract(vPos / 0.8 + 0.5) - 0.5) * 0.8;
          float gridLine = 1.0 - smoothstep(0.008, 0.024, min(g.x, g.y));
          float subX = 1.0 - smoothstep(0.014, 0.04, abs(abs(vPos.x) - 1.6));
          float aisleEdge = 1.0 - smoothstep(0.015, 0.05, abs(abs(vPos.x) - 3.65));

          float zWave = 0.5 + 0.5 * sin(vPos.y * 0.45 + time * 1.1);
          vec3 neon = mix(vec3(0.0, 0.90, 1.0), vec3(1.0, 0.31, 0.85), zWave);

          col += neon * gridLine * 0.16;
          col += vec3(0.0, 0.85, 1.0) * subX * 0.28;
          col += vec3(1.0, 0.34, 0.84) * aisleEdge * 0.32;

          float centerReflect = exp(-vPos.x * vPos.x / 3.8);
          col += mix(vec3(0.08, 0.16, 0.28), vec3(0.18, 0.10, 0.26), zWave) * centerReflect * 0.55;

          float padZ = mod(vPos.y + 1.6, 3.2) - 1.6;
          float inBayZone = step(-11.2, vPos.y) * step(vPos.y, 8.0);
          float sideDist = abs(abs(vPos.x) - 4.1);
          float bayGlow = exp(-(sideDist * sideDist * 1.4 + padZ * padZ * 0.85)) * inBayZone;
          float bayIndex = floor((vPos.y + 11.2) / 3.2);
          float sideParity = step(0.0, vPos.x);
          float alt = mod(bayIndex + sideParity, 2.0);
          vec3 bayCol = mix(vec3(0.0, 0.90, 1.0), vec3(1.0, 0.32, 0.85), alt);
          col += bayCol * bayGlow * 0.34;

          float mirrorGlow = exp(-((vPos.x * vPos.x) / 3.6 + (vPos.y + 13.6) * (vPos.y + 13.6) / 2.2));
          col += vec3(0.32, 0.82, 1.0) * mirrorGlow * 0.36;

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

    const wallMat = new THREE.MeshStandardMaterial({ color: '#1b233a', roughness: 0.58, metalness: 0.25 });
    const panelMat = new THREE.MeshStandardMaterial({ color: '#242f4d', roughness: 0.45, metalness: 0.38 });
    const ribMat = new THREE.MeshStandardMaterial({ color: '#13192b', roughness: 0.35, metalness: 0.65 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: '#141b30', roughness: 0.65, metalness: 0.2 });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: '#00e5ff' });
    const magentaGlow = new THREE.MeshBasicMaterial({ color: '#ff4fd8' });
    const studioLight = new THREE.MeshBasicMaterial({ color: '#f3f8ff' });

    const westWall = new THREE.Mesh(new THREE.PlaneGeometry(HALL_L, HALL_H), wallMat);
    westWall.rotation.y = Math.PI / 2;
    westWall.position.set(-HALL_W * 0.5, HALL_H * 0.5, Z_CENTER);
    group.add(westWall);

    const eastWall = new THREE.Mesh(new THREE.PlaneGeometry(HALL_L, HALL_H), wallMat);
    eastWall.rotation.y = -Math.PI / 2;
    eastWall.position.set(HALL_W * 0.5, HALL_H * 0.5, Z_CENTER);
    group.add(eastWall);

    const northWall = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, HALL_H), wallMat);
    northWall.position.set(0, HALL_H * 0.5, Z_MIN);
    group.add(northWall);

    const southWall = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, HALL_H), wallMat);
    southWall.rotation.y = Math.PI;
    southWall.position.set(0, HALL_H * 0.5, Z_MAX);
    group.add(southWall);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, HALL_L), ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, HALL_H, Z_CENTER);
    group.add(ceiling);

    for (const sx of [-2.4, 2.4]) {
      const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, HALL_L - 2.0), studioLight);
      diffuser.position.set(sx, HALL_H - 0.05, Z_CENTER);
      group.add(diffuser);
    }

    const ribZs = [11.2, 8.0, 4.8, 1.6, -1.6, -4.8, -8.0, -11.2, -14.2];
    ribZs.forEach((z, idx) => {
      const neonMat = idx % 2 === 0 ? cyanGlow : magentaGlow;

      for (const side of [-1, 1]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.38, HALL_H, 0.42), ribMat);
        col.position.set(side * (HALL_W * 0.5 - 0.19), HALL_H * 0.5, z);
        group.add(col);

        const colStrip = new THREE.Mesh(new THREE.BoxGeometry(0.06, HALL_H - 0.5, 0.08), neonMat);
        colStrip.position.set(side * (HALL_W * 0.5 - 0.39), HALL_H * 0.5, z);
        group.add(colStrip);

        const chamfer = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.32, 0.42), ribMat);
        chamfer.position.set(side * (HALL_W * 0.5 - 0.72), HALL_H - 0.55, z);
        chamfer.rotation.z = side * -Math.PI / 4;
        group.add(chamfer);
      }

      const beam = new THREE.Mesh(new THREE.BoxGeometry(HALL_W - 1.6, 0.36, 0.42), ribMat);
      beam.position.set(0, HALL_H - 0.18, z);
      group.add(beam);

      const beamStrip = new THREE.Mesh(new THREE.BoxGeometry(HALL_W - 2.2, 0.06, 0.09), neonMat);
      beamStrip.position.set(0, HALL_H - 0.37, z);
      group.add(beamStrip);
    });

    STAND_ZS.forEach((z, idx) => {
      for (const side of [-1, 1]) {
        const isCyan = (idx + (side > 0 ? 1 : 0)) % 2 === 0;
        const accent = isCyan ? cyanGlow : magentaGlow;

        const backPanel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.2, 2.25), panelMat);
        backPanel.position.set(side * (HALL_W * 0.5 - 0.08), 1.6, z);
        group.add(backPanel);

        const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 2.15), accent);
        topBar.position.set(side * (HALL_W * 0.5 - 0.16), 3.16, z);
        group.add(topBar);

        const studioBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 1.8), studioLight);
        studioBar.position.set(side * 3.7, 3.45, z);
        group.add(studioBar);
      }
    });

    const mirrorPlinth = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 0.65), ribMat);
    mirrorPlinth.position.set(0, 0.06, -14.28);
    group.add(mirrorPlinth);

    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.0, 0.22), ribMat);
      fin.position.set(side * 1.62, 1.5, -14.35);
      group.add(fin);
      const finGlow = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.75, 0.06), side < 0 ? cyanGlow : magentaGlow);
      finGlow.position.set(side * 1.54, 1.5, -14.25);
      group.add(finGlow);
    }

    const creditsW = 7.4;
    const creditsH = 1.85;
    const creditsBacking = new THREE.Mesh(new THREE.BoxGeometry(creditsW + 0.18, creditsH + 0.18, 0.12), ribMat);
    creditsBacking.position.set(0, 4.28, -14.64);
    group.add(creditsBacking);

    const creditsSign = new THREE.Mesh(
      new THREE.PlaneGeometry(creditsW, creditsH),
      new THREE.MeshBasicMaterial({ map: createCreditsWallTexture() })
    );
    creditsSign.position.set(0, 4.28, -14.56);
    group.add(creditsSign);

    const bannerW = 5.5;
    const bannerH = 1.06;
    const bannerBacking = new THREE.Mesh(new THREE.BoxGeometry(bannerW + 0.14, bannerH + 0.14, 0.12), ribMat);
    bannerBacking.position.set(0, 4.48, 3.6);
    group.add(bannerBacking);

    const bannerMat = new THREE.MeshBasicMaterial({ map: createEntryBannerTexture() });
    const bannerFront = new THREE.Mesh(new THREE.PlaneGeometry(bannerW, bannerH), bannerMat);
    bannerFront.position.set(0, 4.48, 3.68);
    group.add(bannerFront);

    const bannerBack = new THREE.Mesh(new THREE.PlaneGeometry(bannerW, bannerH), bannerMat);
    bannerBack.position.set(0, 4.48, 3.52);
    bannerBack.rotation.y = Math.PI;
    group.add(bannerBack);

    const baseboardL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, HALL_L), cyanGlow);
    baseboardL.position.set(-HALL_W * 0.5 + 0.04, 0.06, Z_CENTER);
    group.add(baseboardL);

    const baseboardR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, HALL_L), magentaGlow);
    baseboardR.position.set(HALL_W * 0.5 - 0.04, 0.06, Z_CENTER);
    group.add(baseboardR);

    return group;
  }

  AFRAME.registerComponent('gallery-100avatars-world', {
    init() {
      const root = this.el.object3D;
      this.floor = createObsidianFloor();
      root.add(this.floor.mesh);
      root.add(createHallArchitecture());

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
    tick(t) {
      if (this.floor) this.floor.mat.uniforms.time.value = t / 1000;
    }
  });
})();
