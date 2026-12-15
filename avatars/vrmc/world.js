(function () {
  const THREE = AFRAME.THREE;
  const ROOM_W = 12.2;
  const ROOM_D = 13.8;
  const WALL_H = 4.6;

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

  function createHinokiFloorTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#c89e6d';
    ctx.fillRect(0, 0, 1024, 1024);

    const planks = 12;
    const plankW = 1024 / planks;
    for (let i = 0; i < planks; i++) {
      const x = i * plankW;
      const shade = ((i * 37) % 19) - 9;
      const r = Math.min(255, Math.max(0, 204 + shade));
      const g = Math.min(255, Math.max(0, 161 + shade));
      const b = Math.min(255, Math.max(0, 112 + Math.round(shade * 0.7)));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, 0, plankW - 2, 1024);

      for (let s = 0; s < 16; s++) {
        const gx = x + 4 + ((s * 17 + i * 11) % (plankW - 10));
        ctx.fillStyle = s % 2 === 0 ? 'rgba(130, 86, 46, 0.12)' : 'rgba(246, 224, 190, 0.10)';
        ctx.fillRect(gx, 0, 2 + (s % 3), 1024);
      }

      ctx.fillStyle = 'rgba(84, 54, 28, 0.42)';
      ctx.fillRect(x + plankW - 2, 0, 2, 1024);

      const joinY = ((i * 257) % 760) + 120;
      ctx.fillRect(x, joinY, plankW, 2);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3.2, 3.6);
    tex.anisotropy = 8;
    return tex;
  }

  function createShojiTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#fff9eb');
    grad.addColorStop(0.65, '#f9ecd3');
    grad.addColorStop(1, '#f0dec0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    for (let i = 0; i < 64; i++) {
      ctx.fillRect((i * 73) % 512, (i * 41) % 512, 26, 2);
    }

    ctx.fillStyle = '#6f4e32';
    const cols = 4;
    const rows = 6;
    for (let i = 0; i <= cols; i++) {
      ctx.fillRect(i * (512 / cols) - 5, 0, 10, 512);
    }
    for (let j = 0; j <= rows; j++) {
      ctx.fillRect(0, j * (512 / rows) - 4, 512, 8);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  function createAttributionPlaqueTexture() {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 560;
    const ctx = c.getContext('2d');

    drawRoundedRect(ctx, 14, 14, 2020, 532, 24);
    ctx.fillStyle = '#faf3e4';
    ctx.fill();

    ctx.lineWidth = 10;
    ctx.strokeStyle = '#5a3d28';
    ctx.stroke();

    drawRoundedRect(ctx, 32, 32, 1984, 496, 16);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#d99a45';
    ctx.stroke();

    ctx.fillStyle = '#b46918';
    ctx.font = '700 28px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OFFICIAL VRM 1.0 REFERENCE SAMPLES · ATTRIBUTION', 1024, 82);

    ctx.fillStyle = '#2d1e13';
    ctx.font = '800 84px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('VRM Consortium Showcase', 1024, 174);

    ctx.fillStyle = '#d99a45';
    ctx.fillRect(360, 238, 1328, 4);

    ctx.fillStyle = '#3b291b';
    ctx.font = '700 44px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('Seed-san — VirtualCast, Inc. · VRM Public License 1.0 (credit required)', 1024, 310);
    ctx.fillText('Twist Sample — pixiv Inc. · VRM Public License 1.0', 1024, 386);

    ctx.fillStyle = '#735337';
    ctx.font = '500 30px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('Step up to a wooden mirror stand to preview & wear an official VRM 1.0 avatar', 1024, 468);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function createDaylightSkyDome() {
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
          float h = clamp(vDir.y, -1.0, 1.0);
          vec3 zenith = vec3(0.45, 0.72, 0.96);
          vec3 mid = vec3(0.76, 0.89, 0.98);
          vec3 horizon = vec3(1.0, 0.93, 0.80);
          vec3 col = mix(horizon, mid, smoothstep(0.0, 0.28, max(h, 0.0)));
          col = mix(col, zenith, smoothstep(0.25, 0.85, max(h, 0.0)));
          float sun = max(dot(normalize(vDir), normalize(vec3(0.42, 0.68, 0.35))), 0.0);
          col += vec3(1.0, 0.96, 0.84) * pow(sun, 18.0) * 0.45;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    return new THREE.Mesh(new THREE.SphereGeometry(80, 36, 24), mat);
  }

  function createBambooPlanter(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const timberMat = new THREE.MeshStandardMaterial({ color: '#4a3423', roughness: 0.65 });
    const gravelMat = new THREE.MeshStandardMaterial({ color: '#d7d1c6', roughness: 0.92 });
    const stalkMat = new THREE.MeshStandardMaterial({ color: '#5d8a47', roughness: 0.52 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#6ca14e', roughness: 0.58, side: THREE.DoubleSide });

    const box = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.28, 1.45), timberMat);
    box.position.y = 0.14;
    g.add(box);

    const gravel = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.06, 1.26), gravelMat);
    gravel.position.y = 0.27;
    g.add(gravel);

    const stalks = [
      { ox: -0.25, oz: -0.18, h: 3.1, lean: 0.04 },
      { ox: 0.18, oz: -0.22, h: 3.45, lean: -0.03 },
      { ox: -0.02, oz: 0.16, h: 2.85, lean: 0.02 },
      { ox: 0.3, oz: 0.18, h: 2.55, lean: -0.05 }
    ];
    stalks.forEach((s, idx) => {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, s.h, 8), stalkMat);
      stalk.position.set(s.ox, 0.26 + s.h * 0.5, s.oz);
      stalk.rotation.z = s.lean;
      g.add(stalk);

      for (let k = 0; k < 5; k++) {
        const ly = 1.45 + k * 0.34;
        if (ly > s.h + 0.15) continue;
        const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.14), leafMat);
        const angle = idx * 1.4 + k * 1.25;
        leaf.position.set(s.ox + Math.cos(angle) * 0.22, ly, s.oz + Math.sin(angle) * 0.22);
        leaf.rotation.set(0.35, angle, 0.2);
        g.add(leaf);
      }
    });

    return g;
  }

  function createPaperLantern(x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const cordMat = new THREE.MeshStandardMaterial({ color: '#3b2819', roughness: 0.8 });
    const paperMat = new THREE.MeshStandardMaterial({
      color: '#fff4dc',
      emissive: '#ffbd66',
      emissiveIntensity: 0.65,
      roughness: 0.85
    });

    const cordH = Math.max(0.2, WALL_H - y);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, cordH, 8), cordMat);
    cord.position.y = cordH * 0.5 + 0.28;
    g.add(cord);

    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 16), cordMat);
    capTop.position.y = 0.27;
    g.add(capTop);

    const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 16), cordMat);
    capBot.position.y = -0.27;
    g.add(capBot);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.29, 20, 14), paperMat);
    body.scale.set(1, 0.94, 1);
    g.add(body);

    return g;
  }

  function createAtelierArchitecture() {
    const group = new THREE.Group();

    const hinokiMat = new THREE.MeshStandardMaterial({ map: createHinokiFloorTexture(), roughness: 0.48, metalness: 0.04 });
    const darkCedar = new THREE.MeshStandardMaterial({ color: '#4c3422', roughness: 0.62, metalness: 0.05 });
    const warmCedar = new THREE.MeshStandardMaterial({ color: '#7d5636', roughness: 0.56, metalness: 0.04 });
    const plasterMat = new THREE.MeshStandardMaterial({ color: '#f4ecdc', roughness: 0.88 });
    const shojiTex = createShojiTexture();
    const shojiMat = new THREE.MeshStandardMaterial({
      map: shojiTex,
      emissive: '#ffe9c4',
      emissiveIntensity: 0.42,
      roughness: 0.85
    });
    const tatamiMat = new THREE.MeshStandardMaterial({ color: '#c8bc8a', roughness: 0.9 });
    const tatamiBorder = new THREE.MeshStandardMaterial({ color: '#394638', roughness: 0.85 });

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), hinokiMat);
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);

    const dais = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.06, 2.3), darkCedar);
    dais.position.set(0, 0.03, -5.0);
    group.add(dais);

    const tatami = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.03, 2.9), tatamiMat);
    tatami.position.set(-4.65, 0.015, -1.725);
    group.add(tatami);

    const tatamiTrim = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.025, 3.02), tatamiBorder);
    tatamiTrim.position.set(-4.65, 0.01, -1.725);
    group.add(tatamiTrim);

    const northWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, WALL_H), plasterMat);
    northWall.position.set(0, WALL_H * 0.5, -ROOM_D * 0.5);
    group.add(northWall);

    for (let i = -18; i <= 18; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.55, 0.08), warmCedar);
      slat.position.set(i * 0.24, 1.28, -ROOM_D * 0.5 + 0.05);
      group.add(slat);
    }

    const northLintel = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 0.18, 0.24), darkCedar);
    northLintel.position.set(0, 2.58, -ROOM_D * 0.5 + 0.1);
    group.add(northLintel);

    const southWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, WALL_H), plasterMat);
    southWall.rotation.y = Math.PI;
    southWall.position.set(0, WALL_H * 0.5, ROOM_D * 0.5);
    group.add(southWall);

    for (const side of [-1, 1]) {
      const wx = side * (ROOM_W * 0.5);
      const wainscot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.85, ROOM_D), warmCedar);
      wainscot.position.set(wx - side * 0.08, 0.425, 0);
      group.add(wainscot);

      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, ROOM_D), plasterMat);
      topRail.position.set(wx - side * 0.09, WALL_H - 0.275, 0);
      group.add(topRail);

      const shojiH = WALL_H - 1.38;
      const bayLen = ROOM_D / 4;
      for (let b = 0; b < 4; b++) {
        const bz = -ROOM_D * 0.5 + bayLen * (b + 0.5);
        if (side < 0 && b === 1) {
          const mirrorBackdrop = new THREE.Mesh(new THREE.BoxGeometry(0.16, shojiH - 0.02, bayLen), warmCedar);
          mirrorBackdrop.position.set(wx - side * 0.09, 0.85 + shojiH * 0.5, bz);
          group.add(mirrorBackdrop);
          continue;
        }
        const shoji = new THREE.Mesh(new THREE.PlaneGeometry(bayLen + 0.04, shojiH + 0.04), shojiMat);
        shoji.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
        shoji.position.set(wx - side * 0.04, 0.85 + shojiH * 0.5, bz);
        group.add(shoji);
      }

      for (let p = 0; p < 5; p++) {
        const pz = -ROOM_D * 0.5 + p * (ROOM_D / 4);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, WALL_H, 0.24), darkCedar);
        post.position.set(wx - side * 0.12, WALL_H * 0.5, pz);
        group.add(post);
      }
    }

    const skyW = 5.2;
    const skyD = 5.4;
    const ceilLeft = new THREE.Mesh(new THREE.BoxGeometry((ROOM_W - skyW) * 0.5, 0.18, ROOM_D), warmCedar);
    ceilLeft.position.set(-(ROOM_W + skyW) * 0.25, WALL_H, 0);
    group.add(ceilLeft);

    const ceilRight = new THREE.Mesh(new THREE.BoxGeometry((ROOM_W - skyW) * 0.5, 0.18, ROOM_D), warmCedar);
    ceilRight.position.set((ROOM_W + skyW) * 0.25, WALL_H, 0);
    group.add(ceilRight);

    const ceilNorth = new THREE.Mesh(new THREE.BoxGeometry(skyW, 0.18, (ROOM_D - skyD) * 0.5), warmCedar);
    ceilNorth.position.set(0, WALL_H, -(ROOM_D + skyD) * 0.25);
    group.add(ceilNorth);

    const ceilSouth = new THREE.Mesh(new THREE.BoxGeometry(skyW, 0.18, (ROOM_D - skyD) * 0.5), warmCedar);
    ceilSouth.position.set(0, WALL_H, (ROOM_D + skyD) * 0.25);
    group.add(ceilSouth);

    for (let z = -5.6; z <= 5.61; z += 1.6) {
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W - 0.3, 0.22, 0.16), darkCedar);
      rafter.position.set(0, WALL_H - 0.14, z);
      group.add(rafter);
    }

    for (const bx of [-skyW * 0.5, 0, skyW * 0.5]) {
      const purlin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, ROOM_D - 0.3), darkCedar);
      purlin.position.set(bx, WALL_H - 0.04, 0);
      group.add(purlin);
    }

    const plaqueW = 5.6;
    const plaqueH = 1.54;
    const plaqueBack = new THREE.Mesh(new THREE.BoxGeometry(plaqueW + 0.16, plaqueH + 0.16, 0.1), darkCedar);
    plaqueBack.position.set(0, 3.55, -ROOM_D * 0.5 + 0.08);
    group.add(plaqueBack);

    const plaqueFace = new THREE.Mesh(
      new THREE.PlaneGeometry(plaqueW, plaqueH),
      new THREE.MeshBasicMaterial({ map: createAttributionPlaqueTexture() })
    );
    plaqueFace.position.set(0, 3.55, -ROOM_D * 0.5 + 0.14);
    group.add(plaqueFace);

    group.add(createBambooPlanter(-5.05, -5.85));
    group.add(createBambooPlanter(5.05, -5.85));

    group.add(createPaperLantern(-3.2, 3.45, -3.4));
    group.add(createPaperLantern(3.2, 3.45, -3.4));
    group.add(createPaperLantern(-3.2, 3.45, 2.4));
    group.add(createPaperLantern(3.2, 3.45, 2.4));

    return group;
  }

  AFRAME.registerComponent('vrmc-atelier-world', {
    init() {
      const root = this.el.object3D;
      root.add(createDaylightSkyDome());
      root.add(createAtelierArchitecture());

      const sceneEl = this.el.sceneEl;
      const attachValidation = () => {
        const portals = sceneEl.components && sceneEl.components['aw-portals'];
        if (!portals) return;
        portals.validate = ({ x, y, z }) =>
          Math.abs(y) < 0.5 &&
          Math.abs(x) <= 3.9 &&
          z >= -3.1 &&
          z <= 4.1 &&
          Math.hypot(x, z - 3.8) >= 2.0;
      };
      if (sceneEl.hasLoaded) attachValidation();
      else sceneEl.addEventListener('loaded', attachValidation, { once: true });
    }
  });
})();
