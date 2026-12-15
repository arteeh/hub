(function () {
  const THREE = AFRAME.THREE;
  const ROOM_W = 16.4;
  const ROOM_D = 16.8;
  const WALL_H = 5.4;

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

  function createTravertineTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#e4dccd';
    ctx.fillRect(0, 0, 1024, 1024);

    const tiles = 4;
    const size = 1024 / tiles;
    for (let row = 0; row < tiles; row++) {
      for (let col = 0; col < tiles; col++) {
        const x = col * size;
        const y = row * size;
        const delta = ((row * 7 + col * 13) % 15) - 7;
        const r = 230 + delta;
        const g = 222 + delta;
        const b = 207 + Math.round(delta * 0.8);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x + 2, y + 2, size - 4, size - 4);

        for (let v = 0; v < 18; v++) {
          const vy = y + 8 + ((v * 23 + row * 19 + col * 31) % (size - 16));
          ctx.fillStyle = v % 2 === 0 ? 'rgba(182, 168, 146, 0.16)' : 'rgba(255, 252, 245, 0.18)';
          ctx.fillRect(x + 6, vy, size - 12, 2 + (v % 3));
        }

        ctx.strokeStyle = 'rgba(155, 143, 126, 0.45)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 1.5, y + 1.5, size - 3, size - 3);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    tex.anisotropy = 8;
    return tex;
  }

  function createAlcovePlaqueTexture(kicker, title, subtitle, accent) {
    const c = document.createElement('canvas');
    c.width = 1600;
    c.height = 380;
    const ctx = c.getContext('2d');

    drawRoundedRect(ctx, 10, 10, 1580, 360, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    ctx.lineWidth = 6;
    ctx.strokeStyle = '#d7d1c5';
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.fillRect(46, 46, 14, 288);

    ctx.fillStyle = accent;
    ctx.font = '700 28px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(kicker, 92, 92);

    ctx.fillStyle = '#182230';
    ctx.font = '800 72px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(title, 92, 186);

    ctx.fillStyle = '#556272';
    ctx.font = '500 34px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(subtitle, 92, 284);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function createPavilionHeaderTexture() {
    const c = document.createElement('canvas');
    c.width = 1600;
    c.height = 280;
    const ctx = c.getContext('2d');

    drawRoundedRect(ctx, 8, 8, 1584, 264, 16);
    ctx.fillStyle = '#1d2736';
    ctx.fill();

    ctx.fillStyle = '#6ee7b7';
    ctx.fillRect(0, 260, 1600, 12);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 84px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OPEN COMMONS PAVILION', 800, 108);

    ctx.fillStyle = '#b9e7d6';
    ctx.font = '500 34px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('Curated CC0 1.0 Public Domain Avatars · Walk up to any stand to preview & wear', 800, 200);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function createInfoPanelTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1120;
    const ctx = c.getContext('2d');

    drawRoundedRect(ctx, 12, 12, 1000, 1096, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#d7d1c5';
    ctx.stroke();

    ctx.fillStyle = '#10b981';
    ctx.fillRect(68, 72, 120, 10);

    ctx.fillStyle = '#182230';
    ctx.font = '800 56px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('CURATOR NOTES', 68, 148);

    ctx.fillStyle = '#475569';
    ctx.font = '500 32px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText('All five avatars in this pavilion are', 68, 232);
    ctx.fillText('released under CC0 1.0 Public Domain.', 68, 280);

    const rows = [
      { label: 'WEST ALCOVE', name: 'ToxSam · Polygonal Mind', desc: 'Orion & Aurora (VRM · CC0)', col: '#10b981', y: 400 },
      { label: 'NORTH ALCOVE', name: 'Tomás Laulhé · Quaternius', desc: 'RobotExpressive (GLB · CC0)', col: '#3b82f6', y: 610 },
      { label: 'EAST ALCOVE', name: 'Polygonal Mind · 100Avatars R2', desc: 'MoonGirl & SharkPerson (CC0)', col: '#8b5cf6', y: 820 }
    ];

    rows.forEach((r) => {
      ctx.fillStyle = r.col;
      ctx.fillRect(68, r.y - 36, 10, 134);
      ctx.font = '700 24px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillText(r.label, 102, r.y - 16);
      ctx.fillStyle = '#182230';
      ctx.font = '700 40px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillText(r.name, 102, r.y + 34);
      ctx.fillStyle = '#556272';
      ctx.font = '500 30px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillText(r.desc, 102, r.y + 82);
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function createBrightSkyDome() {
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
          vec3 zenith = vec3(0.46, 0.74, 0.98);
          vec3 horizon = vec3(0.92, 0.96, 1.0);
          vec3 col = mix(horizon, zenith, smoothstep(0.0, 0.85, max(h, 0.0)));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    return new THREE.Mesh(new THREE.SphereGeometry(85, 36, 24), mat);
  }

  function createGreeneryPlanter(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const stoneMat = new THREE.MeshStandardMaterial({ color: '#d8d0c1', roughness: 0.72 });
    const soilMat = new THREE.MeshStandardMaterial({ color: '#4c3e32', roughness: 0.95 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b5340', roughness: 0.8 });
    const leafDark = new THREE.MeshStandardMaterial({ color: '#3b7a4f', roughness: 0.55 });
    const leafBright = new THREE.MeshStandardMaterial({ color: '#529b62', roughness: 0.52 });

    const pot = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.62, 1.35), stoneMat);
    pot.position.y = 0.31;
    g.add(pot);

    const soil = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 1.15), soilMat);
    soil.position.y = 0.61;
    g.add(soil);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 1.3, 8), trunkMat);
    trunk.position.y = 1.24;
    g.add(trunk);

    const foliageOffsets = [
      { x: 0, y: 2.05, z: 0, r: 0.54, m: leafBright },
      { x: -0.32, y: 1.78, z: 0.24, r: 0.38, m: leafDark },
      { x: 0.32, y: 1.82, z: -0.22, r: 0.4, m: leafBright },
      { x: 0.24, y: 1.65, z: 0.3, r: 0.34, m: leafDark },
      { x: -0.26, y: 1.68, z: -0.28, r: 0.36, m: leafBright }
    ];
    foliageOffsets.forEach((f) => {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(f.r, 1), f.m);
      puff.position.set(f.x, f.y, f.z);
      g.add(puff);
    });

    return g;
  }

  function createSpotlightRail(x, y, z, length, rotY, count) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    const blackMat = new THREE.MeshStandardMaterial({ color: '#202630', roughness: 0.38, metalness: 0.65 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: '#fff4d6' });

    const rail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.05, 0.05), blackMat);
    g.add(rail);

    for (let i = 0; i < count; i++) {
      const px = count === 1 ? 0 : -length * 0.36 + (i * (length * 0.72)) / (count - 1);
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.18, 12), blackMat);
      can.position.set(px, -0.11, 0);
      can.rotation.x = 0.32;
      g.add(can);

      const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.055, 12), bulbMat);
      bulb.position.set(px, -0.19, 0.03);
      bulb.rotation.x = Math.PI / 2 + 0.32;
      g.add(bulb);
    }

    return g;
  }

  function createPavilionArchitecture() {
    const group = new THREE.Group();

    const floorMat = new THREE.MeshStandardMaterial({ map: createTravertineTexture(), roughness: 0.42, metalness: 0.05 });
    const wallMat = new THREE.MeshStandardMaterial({ color: '#f5f3ee', roughness: 0.82 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#cbbda7', roughness: 0.62 });
    const darkTrim = new THREE.MeshStandardMaterial({ color: '#273242', roughness: 0.45, metalness: 0.35 });
    const cofferMat = new THREE.MeshStandardMaterial({ color: '#fbfaf7', roughness: 0.78 });

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), floorMat);
    floor.rotation.x = -Math.PI / 2;
    group.add(floor);

    const northWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, WALL_H), wallMat);
    northWall.position.set(0, WALL_H * 0.5, -ROOM_D * 0.5);
    group.add(northWall);

    const southWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, WALL_H), wallMat);
    southWall.rotation.y = Math.PI;
    southWall.position.set(0, WALL_H * 0.5, ROOM_D * 0.5);
    group.add(southWall);

    const westWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, WALL_H), wallMat);
    westWall.rotation.y = Math.PI / 2;
    westWall.position.set(-ROOM_W * 0.5, WALL_H * 0.5, 0);
    group.add(westWall);

    const eastWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, WALL_H), wallMat);
    eastWall.rotation.y = -Math.PI / 2;
    eastWall.position.set(ROOM_W * 0.5, WALL_H * 0.5, 0);
    group.add(eastWall);

    const baseboardN = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 0.16, 0.08), trimMat);
    baseboardN.position.set(0, 0.08, -ROOM_D * 0.5 + 0.04);
    group.add(baseboardN);

    const baseboardS = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, 0.16, 0.08), trimMat);
    baseboardS.position.set(0, 0.08, ROOM_D * 0.5 - 0.04);
    group.add(baseboardS);

    const baseboardW = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, ROOM_D), trimMat);
    baseboardW.position.set(-ROOM_W * 0.5 + 0.04, 0.08, 0);
    group.add(baseboardW);

    const baseboardE = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, ROOM_D), trimMat);
    baseboardE.position.set(ROOM_W * 0.5 - 0.04, 0.08, 0);
    group.add(baseboardE);

    for (const side of [-1, 1]) {
      for (const pz of [-4.4, 4.4]) {
        const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.45, WALL_H, 0.45), cofferMat);
        pilaster.position.set(side * (ROOM_W * 0.5 - 0.22), WALL_H * 0.5, pz);
        group.add(pilaster);
      }
    }

    for (const px of [-2.9, 2.9]) {
      const northPier = new THREE.Mesh(new THREE.BoxGeometry(0.42, WALL_H, 0.45), cofferMat);
      northPier.position.set(px, WALL_H * 0.5, -ROOM_D * 0.5 + 0.22);
      group.add(northPier);
    }

    const skyW = 8.4;
    const skyD = 8.4;
    const bandX = (ROOM_W - skyW) * 0.5;
    const bandZ = (ROOM_D - skyD) * 0.5;

    const ceilW = new THREE.Mesh(new THREE.BoxGeometry(bandX, 0.28, ROOM_D), cofferMat);
    ceilW.position.set(-(skyW + bandX) * 0.5, WALL_H, 0);
    group.add(ceilW);

    const ceilE = new THREE.Mesh(new THREE.BoxGeometry(bandX, 0.28, ROOM_D), cofferMat);
    ceilE.position.set((skyW + bandX) * 0.5, WALL_H, 0);
    group.add(ceilE);

    const ceilN = new THREE.Mesh(new THREE.BoxGeometry(skyW, 0.28, bandZ), cofferMat);
    ceilN.position.set(0, WALL_H, -(skyD + bandZ) * 0.5);
    group.add(ceilN);

    const ceilS = new THREE.Mesh(new THREE.BoxGeometry(skyW, 0.28, bandZ), cofferMat);
    ceilS.position.set(0, WALL_H, (skyD + bandZ) * 0.5);
    group.add(ceilS);

    for (let i = -1; i <= 1; i++) {
      const louverX = new THREE.Mesh(new THREE.BoxGeometry(skyW, 0.22, 0.14), cofferMat);
      louverX.position.set(0, WALL_H + 0.04, i * 2.1);
      group.add(louverX);

      const louverZ = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, skyD), cofferMat);
      louverZ.position.set(i * 2.1, WALL_H + 0.04, 0);
      group.add(louverZ);
    }

    const skyFrameN = new THREE.Mesh(new THREE.BoxGeometry(skyW + 0.24, 0.34, 0.16), darkTrim);
    skyFrameN.position.set(0, WALL_H - 0.04, -skyD * 0.5);
    group.add(skyFrameN);

    const skyFrameS = new THREE.Mesh(new THREE.BoxGeometry(skyW + 0.24, 0.34, 0.16), darkTrim);
    skyFrameS.position.set(0, WALL_H - 0.04, skyD * 0.5);
    group.add(skyFrameS);

    const skyFrameW = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, skyD + 0.24), darkTrim);
    skyFrameW.position.set(-skyW * 0.5, WALL_H - 0.04, 0);
    group.add(skyFrameW);

    const skyFrameE = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, skyD + 0.24), darkTrim);
    skyFrameE.position.set(skyW * 0.5, WALL_H - 0.04, 0);
    group.add(skyFrameE);

    const westPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 1.09),
      new THREE.MeshBasicMaterial({
        map: createAlcovePlaqueTexture('CREATOR ALCOVE · CC0', 'ToxSam · Polygonal Mind', 'Orion & Aurora · CC0 1.0 Public Domain', '#10b981')
      })
    );
    westPlaque.rotation.y = Math.PI / 2;
    westPlaque.position.set(-ROOM_W * 0.5 + 0.06, 3.4, 0);
    group.add(westPlaque);

    const northPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.0),
      new THREE.MeshBasicMaterial({
        map: createAlcovePlaqueTexture('CREATOR ALCOVE · CC0', 'Tomás Laulhé · Quaternius', 'RobotExpressive · Classic Open GLB · CC0 1.0', '#3b82f6')
      })
    );
    northPlaque.position.set(0, 3.25, -ROOM_D * 0.5 + 0.06);
    group.add(northPlaque);

    const eastPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 1.09),
      new THREE.MeshBasicMaterial({
        map: createAlcovePlaqueTexture('CREATOR ALCOVE · CC0', 'Polygonal Mind · 100Avatars R2', 'MoonGirl & SharkPerson · CC0 1.0 Public Domain', '#8b5cf6')
      })
    );
    eastPlaque.rotation.y = -Math.PI / 2;
    eastPlaque.position.set(ROOM_W * 0.5 - 0.06, 3.4, 0);
    group.add(eastPlaque);

    const headerSign = new THREE.Mesh(
      new THREE.PlaneGeometry(5.1, 0.92),
      new THREE.MeshBasicMaterial({ map: createPavilionHeaderTexture() })
    );
    headerSign.position.set(0, 4.58, -ROOM_D * 0.5 + 0.08);
    group.add(headerSign);

    const infoPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(2.15, 2.35),
      new THREE.MeshBasicMaterial({ map: createInfoPanelTexture() })
    );
    infoPanel.position.set(4.45, 1.72, -ROOM_D * 0.5 + 0.06);
    group.add(infoPanel);

    const mirrorPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.5), trimMat);
    mirrorPlinth.position.set(-4.45, 0.05, -7.85);
    group.add(mirrorPlinth);

    group.add(createGreeneryPlanter(-7.15, -7.2));
    group.add(createGreeneryPlanter(7.15, -7.2));
    group.add(createGreeneryPlanter(-7.15, 7.2));
    group.add(createGreeneryPlanter(7.15, 7.2));

    group.add(createSpotlightRail(-5.8, WALL_H - 0.18, 0, 5.2, Math.PI / 2, 4));
    group.add(createSpotlightRail(5.8, WALL_H - 0.18, 0, 5.2, -Math.PI / 2, 4));
    group.add(createSpotlightRail(0, WALL_H - 0.18, -5.8, 4.2, Math.PI, 3));

    return group;
  }

  AFRAME.registerComponent('commons-pavilion-world', {
    init() {
      const root = this.el.object3D;
      root.add(createBrightSkyDome());
      root.add(createPavilionArchitecture());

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
    }
  });
})();
