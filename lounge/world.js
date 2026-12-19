(function () {
  'use strict';
  const T = AFRAME.THREE;
  const pi = Math.PI;
  const amber = '#ffcb81';
  const sea = '#78f6df';
  const white = '#fff6e5';
  const ink = '#10212a';
  const green = '#54ffd0';

  function paint(w, h, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext('2d');
    c.lineCap = c.lineJoin = 'round';
    draw(c, w, h);
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }

  function box(c, x, y, w, h, r, color, stroke = 0) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    if (stroke) {
      c.strokeStyle = color;
      c.lineWidth = stroke;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }

  function oval(c, x, y, w, h, color, stroke = 0) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, pi * 2);
    if (stroke) {
      c.strokeStyle = color;
      c.lineWidth = stroke;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }

  function path(c, color, width, ...coords) {
    c.beginPath();
    for (let i = 0; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1]);
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }

  function text(c, str, x, y, size, color = white, max = 1800) {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.font = 'bold ' + size + 'px Arial, sans-serif';
    c.fillText(str, x, y, max);
  }

  function glow(c, x, y, radius, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    box(c, x - radius, y - radius, radius * 2, radius * 2, 0, g);
  }

  function panel(c, w, h) {
    const g = c.createLinearGradient(0, 0, w * 0.6, h);
    g.addColorStop(0, '#284049');
    g.addColorStop(1, '#101725');
    box(c, 0, 0, w, h, 0, g);
    box(c, 14, 14, w - 28, h - 28, 12, '#a78c67', 4);
  }

  function steps(c, x, y, size, color) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    for (const sign of [-1, 1]) {
      c.save();
      c.translate(sign * 28, sign * 18);
      c.rotate(sign * 0.155);
      oval(c, 0, -13, 19, 34, color);
      oval(c, 0, 39, 15, 13, color);
      c.restore();
    }
    c.restore();
  }

  function walk(c, w, h) {
    panel(c, w, h);
    glow(c, 312, 243, 235, '#bd6a35');
    oval(c, 312, 243, 99, 185, amber, 18);
    path(c, ink, 58, 212, 171, 177, 270, 240, 324, 275, 404);
    oval(c, 227, 108, 40, 40, white);
    path(c, white, 34, 96, 238, 130, 185, 212, 171, 272, 228, 330, 228);
    path(c, white, 44, 212, 171, 177, 270, 240, 324, 275, 404);
    path(c, white, 39, 177, 270, 137, 369, 64, 403);
    path(c, white, 14, 360, 194, 395, 228, 360, 262);
    text(c, 'WALK IN', 256, 515, 87, amber);
  }

  function key(c, x, y, label, width = 122, color = amber) {
    box(c, x - width / 2, y - 53, width, 124, 21, ink);
    box(c, x - width / 2, y - 60, width, 110, 21, color);
    text(c, label, x, y, 65, ink, width - 25);
  }

  function controls(c, w, h) {
    panel(c, w, h);
    text(c, 'CONTROLS', 1090, 108, 94);
    path(c, amber, 11, 666, 103, 751, 103);
    path(c, amber, 11, 709, 60, 709, 145);
    const labels = [
      ['WASD', 'Move'],
      ['Mouse', 'Look'],
      ['SPACE', 'Jump'],
      ['M', 'Menu'],
      ['V', 'Mic']
    ];
    const xAt = (i) => 492 + i * 334;
    for (let row = 0; row < 3; row++) {
      const y = 321 + row * 340;
      box(c, 48, y - 124, 1952, 312, 36, '#09212a99');
      box(c, xAt(3) - 145, y - 118, 290, 300, 34, '#214647');
      box(c, xAt(3) - 145, y - 118, 290, 300, 34, sea, 6);
      path(c, '#758384', 4, 310, y - 78, 310, y + 139);
      text(c, ['Desktop', 'VR', 'Phone'][row], 177, y + 126, 54, amber);
      labels.forEach(([label, action], i) => {
        if (row === 2 && i === 4) return;
        const x = xAt(i);
        const color = i === 3 ? sea : amber;
        text(c, i === 1 && row === 1 ? 'Turn' : action, x, y + 125, 64, i === 3 ? sea : white);
        if (!row) {
          if (!i) {
            for (let k = 0; k < 4; k++) {
              c.save();
              c.translate(x + (k === 0 ? 0 : (k - 2) * 92), y + (k === 0 ? -49 : 39));
              c.scale(0.65, 0.65);
              key(c, 0, 0, label[k]);
              c.restore();
            }
          } else if (i === 1) {
            box(c, x - 47, y - 85, 94, 153, 44, amber, 10);
            path(c, amber, 10, x, y - 56, x, y - 25);
            for (const s of [-1, 1]) path(c, amber, 11, x + s * 83, y - 31, x + s * 112, y, x + s * 83, y + 31);
          } else key(c, x, y, label, i === 2 ? 257 : 122, color);
        } else if (row === 1) {
          const left = i !== 1 && i !== 2;
          const sign = left ? 1 : -1;
          const body = x - sign * 53;
          box(c, body - 30, y - 45, 60, 115, 28, '#47626b', 9);
          oval(c, body, y - 37, 59, 61, color, 8);
          oval(c, body - sign * 21, y - 38, 17, 17, i < 2 ? color : '#68808a');
          for (const side of [-1, 1]) {
            oval(
              c,
              body + sign * 21,
              y - 38 + side * 19,
              12,
              12,
              i >= 2 && (i === 3 ? -1 : 1) === side ? color : '#68808a'
            );
          }
          path(
            c,
            color,
            6,
            i < 2 ? body - sign * 21 : body + sign * 21,
            y - (i < 2 ? 38 : i === 3 ? 57 : 19),
            x + sign * 30,
            y - 2
          );
          oval(c, x + sign * 73, y - 2, 52, 52, color);
          text(c, ['L', 'R', 'A', 'Y', 'X'][i], x + sign * 73, y, 68, ink);
        } else if (i === 0) {
          oval(c, x, y, 74, 74, color, 10);
          oval(c, x + 24, y - 27, 38, 38, color);
        } else if (i === 1) {
          path(c, color, 12, x - 96, y - 40, x + 105, y - 40, x + 65, y - 79);
          path(c, color, 12, x + 105, y - 40, x + 65, y - 1);
          box(c, x - 52, y - 18, 35, 91, 17, color);
          box(c, x - 56, y + 22, 104, 57, 22, color);
        } else if (i === 2) {
          for (const r of [45, 72]) oval(c, x - 43, y, r, r, color, 8);
          oval(c, x - 43, y, 19, 19, color);
          text(c, '×2', x + 88, y, 64, color);
        } else key(c, x, y, 'Menu', 215, color);
      });
    }
    box(c, 95, 250, 164, 112, 11, amber, 11);
    path(c, amber, 10, 177, 363, 177, 390);
    path(c, amber, 10, 139, 391, 215, 391);
    box(c, 85, 608, 184, 105, 37, amber, 12);
    oval(c, 135, 661, 23, 23, amber);
    oval(c, 219, 661, 23, 23, amber);
    box(c, 127, 924, 100, 154, 19, amber, 10);
    path(c, amber, 9, 165, 1054, 189, 1054);
  }

  function extension(c, w, h) {
    panel(c, w, h);
    text(c, 'BROWSER EXTENSION', 790, 131, 98);
    box(c, 1480, 76, 412, 110, 55, amber);
    text(c, 'OPTIONAL', 1686, 135, 58, ink);
    for (const s of [-1, 1]) {
      const x = 1024 + s * 616;
      const color = s === 1 ? sea : '#ffae73';
      glow(c, x, 485, 330, color + '88');
      oval(c, x, 485, 167, 224, color, 18);
      oval(c, x, 485, 142, 197, color, 4);
      c.save();
      c.clip();
      oval(c, x + 44, 421, 57, 57, color);
      oval(c, x + 112, 657, 235, 138, '#3a6262');
      oval(c, x - 108, 688, 217, 134, ink);
      c.restore();
      c.beginPath();
      c.moveTo(x, 584);
      c.quadraticCurveTo(1024 + s * 350, 620, 1024, 443);
      c.strokeStyle = color;
      c.lineWidth = 17;
      c.shadowColor = color;
      c.shadowBlur = 22;
      c.stroke();
      c.shadowBlur = 0;
      for (let j = 0; j < 5; j++) oval(c, x - s * (234 + j * 57), 510 - 19 * j, 6, 6, white);
    }
    oval(c, 1024, 461, 197, 197, ink);
    oval(c, 1024, 461, 197, 197, amber, 9);
    box(c, 898, 380, 210, 210, 28, amber);
    oval(c, 1003, 380, 42, 42, amber);
    oval(c, 1108, 485, 42, 42, amber);
    oval(c, 898, 485, 42, 42, ink);
    oval(c, 1003, 590, 42, 42, ink);
    ['Avatars', 'Saved Sites', 'Friends', 'Settings'].forEach((label, i) => {
      const x = 331 + i * 462;
      box(c, x - 218, 793, 436, 322, 35, '#28404a');
      text(c, label, x, 1046, 65, white, 386);
      if (i === 1) {
        path(c, amber, 15, x - 57, 978, x - 57, 840, x + 57, 840, x + 57, 978, x, 935, x - 57, 978);
      } else if (i === 3) {
        for (const j of [-1, 0, 1]) {
          path(c, amber, 10, x - 80, 913 + 52 * j, x + 80, 913 + 52 * j);
          oval(c, j ? x - 40 : x + 40, 913 + 52 * j, 20, 20, amber);
        }
      } else {
        for (const a of i ? [x - 55, x + 55] : [x]) {
          oval(c, a, 876, 37, 37, amber);
          box(c, a - 49, 925, 98, 54, [40, 40, 9, 9], amber);
        }
      }
    });
  }

  function progress(c, state) {
    panel(c, 1536, 240);
    const values = [state.moved, state.jumped, state.menuOpened];
    values.forEach((v, i) => {
      const color = v ? green : amber;
      const x = 276 + i * 492;
      box(c, x - 224, 36, 448, 168, 84, color, 6);
      const a = x - 134;
      if (!i) steps(c, a, 119, 0.78, color);
      if (i === 1) {
        path(c, color, 13, a, 167, a, 74, a - 38, 115);
        path(c, color, 13, a, 74, a + 38, 115);
      }
      if (i === 2) {
        for (let j = 0; j < 4; j++) box(c, a - 41 + (j % 2) * 47, 79 + Math.floor(j / 2) * 47, 35, 35, 6, color);
      }
      text(c, ['Move', 'Jump', 'M / Y'][i], x + 19, 124, 64, color);
      if (v) path(c, color, 17, x + 123, 122, x + 144, 145, x + 184, 92);
    });
  }

  function loft(root, ctrl) {
    const G = window.AWorldsGraphics || null;
    let seed = 164;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const registerTex = (tex) => {
      if (ctrl && tex) ctrl.registerTexture(tex);
      return tex;
    };
    const makeMat = (spec) => (ctrl ? ctrl.createMaterial(spec) : new T.MeshStandardMaterial(spec));
    const lit = (color, options = {}) => new T.MeshBasicMaterial({ color, ...options });

    function grain(color, kind, repeatX, repeatY, opts = {}) {
      const w = 512;
      const h = 512;
      const albedoCanvas = document.createElement('canvas');
      albedoCanvas.width = w;
      albedoCanvas.height = h;
      const aCtx = albedoCanvas.getContext('2d');
      const aImg = aCtx.createImageData(w, h);

      const heightCanvas = document.createElement('canvas');
      heightCanvas.width = w;
      heightCanvas.height = h;
      const hCtx = heightCanvas.getContext('2d');
      const hImg = hCtx.createImageData(w, h);

      const roughCanvas = document.createElement('canvas');
      roughCanvas.width = w;
      roughCanvas.height = h;
      const rCtx = roughCanvas.getContext('2d');
      const rImg = rCtx.createImageData(w, h);

      const aData = aImg.data;
      const hData = hImg.data;
      const rData = rImg.data;
      const tau = pi * 2;

      for (let i = 0; i < w * h; i++) {
        const x = i % w;
        const y = Math.floor(i / w);
        const n = random();
        let val = 224 + n * 24;
        let hv = 178 + n * 16;
        let rv = 212 + n * 22;

        if (kind === 'wood') {
          const plankX = Math.floor(x / 64);
          const staggerY = (y + plankX * 187) % 512;
          const plankY = Math.floor((y + plankX * 187) / 512);
          const boardHash = Math.sin((plankX * 19.37 + plankY * 73.13) * 1.7) * 0.5 + 0.5;
          const wave = x + Math.cos((y * pi) / 128) * 2 + 5 * Math.sin(x / 8 + Math.cos((y * pi) / 256));
          const rings = Math.sin((wave * pi) / 4) * 0.58 + Math.cos((wave * pi) / 16) * 0.42;

          const dx = Math.min(x % 64, 64 - (x % 64));
          const dy = Math.min(staggerY, 512 - staggerY);
          const bx = clamp(dx / 5.4, 0, 1);
          const by = clamp(dy / 5.4, 0, 1);
          const bevel = bx * bx * (3 - 2 * bx) * (by * by * (3 - 2 * by));

          const faceAlbedo = 218 + (boardHash - 0.5) * 26 - rings * 16 + n * 10;
          val = 66 + (faceAlbedo - 66) * bevel;

          const faceHeight = 202 + (boardHash - 0.5) * 18 - rings * 14 + n * 8;
          hv = 28 + (faceHeight - 28) * bevel;

          const faceRough = 158 + rings * 20 + (0.5 - boardHash) * 18 + n * 12;
          rv = 248 + (faceRough - 248) * bevel;
        } else if (kind === 'plaster') {
          const sx = (x * tau) / w;
          const sy = (y * tau) / h;
          const trowel =
            Math.sin(sx * 2 + Math.cos(sy * 2) * 1.3) * 0.48 +
            Math.cos(sy * 3 - sx + Math.sin(sx * 4) * 0.5) * 0.34 +
            Math.sin((sx + sy) * 6) * 0.18;
          val = 232 + trowel * 14 + n * 10;
          hv = 156 + trowel * 52 + n * 14;
          rv = 216 - trowel * 18 + n * 16;
        } else if (kind === 'wool') {
          const sx = (x * tau) / 16;
          const sy = (y * tau) / 16;
          const weave = Math.sin(sx) * Math.cos(sy) * 0.65 + (((x + y) % 5) - 2) * 0.12;
          val = 226 - ((x + y) % 5) * 6 + weave * 10 + n * 10;
          hv = 158 + weave * 56 + n * 14;
          rv = 230 - weave * 12 + n * 14;
        }

        const idx4 = i * 4;
        const av = clamp(Math.round(val), 0, 255);
        const hvv = clamp(Math.round(hv), 0, 255);
        const rvv = clamp(Math.round(rv), 0, 255);
        aData[idx4] = av;
        aData[idx4 + 1] = av;
        aData[idx4 + 2] = av;
        aData[idx4 + 3] = 255;
        hData[idx4] = hvv;
        hData[idx4 + 1] = hvv;
        hData[idx4 + 2] = hvv;
        hData[idx4 + 3] = 255;
        rData[idx4] = rvv;
        rData[idx4 + 1] = rvv;
        rData[idx4 + 2] = rvv;
        rData[idx4 + 3] = 255;
      }

      aCtx.putImageData(aImg, 0, 0);
      hCtx.putImageData(hImg, 0, 0);
      rCtx.putImageData(rImg, 0, 0);

      const map = new T.CanvasTexture(albedoCanvas);
      map.colorSpace = T.SRGBColorSpace;
      map.wrapS = map.wrapT = T.RepeatWrapping;
      map.repeat.set(repeatX, repeatY);

      const roughnessMap = new T.CanvasTexture(roughCanvas);
      roughnessMap.colorSpace = T.NoColorSpace;
      roughnessMap.wrapS = roughnessMap.wrapT = T.RepeatWrapping;
      roughnessMap.repeat.set(repeatX, repeatY);

      const normalMap = G
        ? G.createNormalMapFromCanvas(heightCanvas, opts.normalStrength || 2.0, [repeatX, repeatY])
        : null;
      const ns = opts.normalScale || 0.65;

      let parallaxSpec;
      if (opts.parallax) {
        const heightMap = new T.CanvasTexture(heightCanvas);
        heightMap.colorSpace = T.NoColorSpace;
        heightMap.wrapS = heightMap.wrapT = T.RepeatWrapping;
        heightMap.repeat.set(repeatX, repeatY);
        parallaxSpec = { ...opts.parallax, heightMap };
      }

      return makeMat({
        color,
        map,
        normalMap,
        normalScale: new T.Vector2(ns, ns),
        roughnessMap,
        roughness: opts.roughness !== undefined ? opts.roughness : 0.88,
        metalness: opts.metalness !== undefined ? opts.metalness : 0.0,
        clearcoat: opts.clearcoat !== undefined ? opts.clearcoat : 0,
        clearcoatRoughness: opts.clearcoatRoughness !== undefined ? opts.clearcoatRoughness : 0.35,
        sheen: opts.sheen !== undefined ? opts.sheen : 0,
        sheenColor: opts.sheenColor,
        sheenRoughness: opts.sheenRoughness,
        parallax: parallaxSpec
      });
    }

    const walnut = grain('#81452e', 'wood', 4, 2, {
      roughness: 0.7,
      metalness: 0.03,
      clearcoat: 0.32,
      clearcoatRoughness: 0.36,
      normalStrength: 2.1,
      normalScale: 0.65
    });
    const floor = grain('#e7a469', 'wood', 5, 6, {
      roughness: 0.64,
      metalness: 0.02,
      clearcoat: 0.48,
      clearcoatRoughness: 0.28,
      normalStrength: 2.4,
      normalScale: 0.78,
      parallax: {
        scale: 0.018,
        maxDist: 14,
        selfShadow: 0.3,
        lightDir: [-4.5, 9.5, 3.2]
      }
    });
    const plaster = grain('#f2dcbc', 'plaster', 6, 3, {
      roughness: 0.9,
      metalness: 0.0,
      normalStrength: 1.8,
      normalScale: 0.55,
      parallax: {
        scale: 0.016,
        maxDist: 12,
        selfShadow: 0.18,
        lightDir: [-4.5, 9.5, 3.2]
      }
    });
    const cream = grain('#fff1cd', 'wool', 2, 2, {
      roughness: 0.94,
      sheen: 0.65,
      sheenColor: '#f0ccb0',
      sheenRoughness: 0.72,
      normalStrength: 1.6,
      normalScale: 0.45
    });
    const brass = makeMat({
      color: '#f2b25c',
      metalness: 0.88,
      roughness: 0.24,
      anisotropy: 0.4,
      clearcoat: 0.3,
      clearcoatRoughness: 0.2
    });
    const dark = makeMat({
      color: '#45232a',
      roughness: 0.56,
      metalness: 0.14,
      clearcoat: 0.18,
      clearcoatRoughness: 0.4
    });
    const slate = makeMat({
      color: '#1e353c',
      roughness: 0.68,
      metalness: 0.08
    });
    const stone = makeMat({
      color: '#cb8963',
      roughness: 0.8,
      metalness: 0.03,
      normalMap: plaster.normalMap,
      normalScale: new T.Vector2(0.35, 0.35)
    });
    const teal = makeMat({
      color: '#307878',
      roughness: 0.86,
      sheen: 0.65,
      sheenColor: '#a8ded8',
      sheenRoughness: 0.72
    });
    const gold = lit('#ffc66c', { toneMapped: false });
    const lamps = lit('#ffebaf', { toneMapped: false });
    const glass = makeMat({
      color: '#fff3c6',
      emissive: '#ffc97a',
      emissiveIntensity: 0.42,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.46,
      depthWrite: false
    });
    const cube = new T.BoxGeometry();
    const ball = new T.SphereGeometry(1, 14, 10);
    const tube = new T.CylinderGeometry(1, 1, 1, 28);
    const arch = new T.RingGeometry(0.94, 1, 60, 1, 0, pi);
    const batches = new Map();
    const dummy = new T.Object3D();
    function stamp(shape, mat, x, y, z, w, h, d, ry = 0, rz = 0, rx = 0) {
      if (!batches.has(shape)) batches.set(shape, new Map());
      const set = batches.get(shape);
      if (!set.has(mat)) set.set(mat, []);
      dummy.position.set(x, y, z);
      dummy.rotation.set(rx, ry, rz, 'YXZ');
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      set.get(mat).push(dummy.matrix.clone());
    }
    const block = (...params) => stamp(cube, ...params);
    const orb = (...params) => stamp(ball, ...params);
    const drum = (m, x, y, z, r, h) => stamp(tube, m, x, y, z, r, h, r);
    function sheet(m, x, y, z, w, h, yaw = 0, pitch = 0, shadowOpts = null) {
      const mesh = new T.Mesh(new T.PlaneGeometry(w, h), m);
      mesh.position.set(x, y, z);
      mesh.rotation.set(pitch, yaw, 0, 'YXZ');
      if (shadowOpts) {
        mesh.castShadow = Boolean(shadowOpts.cast);
        mesh.receiveShadow = Boolean(shadowOpts.receive);
      } else {
        mesh.castShadow = false;
        mesh.receiveShadow = false;
      }
      root.add(mesh);
      return mesh;
    }
    const shine = registerTex(paint(256, 256, (c) => glow(c, 128, 128, 128, '#ffb444ce')));
    const halo = lit(white, {
      map: shine,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false
    });
    const contactBatch = G ? G.createContactShadowBatch({ opacity: 0.44, color: '#140707' }) : null;
    const shade = contactBatch ? null : lit('#140707', { map: shine, transparent: true, depthWrite: false });
    function contact(x, z, w, h) {
      if (contactBatch) contactBatch.add(x, 0.005, z, w, h, 0, 'round');
      else sheet(shade, x, 0.005, z, w, h, 0, -pi / 2);
    }
    function aura(x, y, z, r) {
      const sprite = new T.Sprite(
        new T.SpriteMaterial({
          map: shine,
          blending: T.AdditiveBlending,
          transparent: true,
          depthWrite: false,
          toneMapped: false
        })
      );
      sprite.position.set(x, y, z);
      sprite.scale.setScalar(r);
      root.add(sprite);
    }

    function sky(c, w, h, view) {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#10102e');
      g.addColorStop(0.4, '#323573');
      g.addColorStop(0.75, view ? '#ea9384' : '#654779');
      g.addColorStop(1, '#201936');
      box(c, 0, 0, w, h, 0, g);
      glow(c, w * 0.18, h / 2, h / 2, '#3589a973');
      for (let i = 0; i < 810; i++) {
        const x = random() * w;
        const y = random() * h;
        oval(c, x, y, random() * 2 + 0.5, 1.8, white);
        if (i % 19 === 0) glow(c, x, y, 14, '#99dcffbb');
      }
      if (!view) return;
      if (view === 'moon') {
        glow(c, 327, 367, 191, '#ffe4a898');
        oval(c, 327, 367, 61, 61, '#fff3d4');
      } else {
        for (let j = 0; j < 5; j++) {
          const x = 70 + random() * 600;
          const y = 116 + random() * 381;
          path(c, '#fce4c6cc', 3, x, y, x + 36, y - 25);
          glow(c, x, y, 14, white);
        }
      }
      for (let k = 0; k < 4; k++) {
        c.fillStyle = ['#7b5880', '#504477', '#262d58', '#15213d'][k];
        c.beginPath();
        c.moveTo(0, h);
        for (let x = 0; x <= w + 10; x += 8) {
          const y = 614 + k * 72 + Math.sin(x / 105 + k * 1.5) * 72 + Math.sin(x / 42) * 24 + random() * 9;
          c.lineTo(x, y);
          if (k >= 2 && random() < 0.6) {
            const crown = y - 10 - random() * 64;
            c.lineTo(x + 4, crown);
            c.lineTo(x + 8, y);
          }
        }
        c.lineTo(w, h);
        c.fill();
      }
    }

    function windowMap(moon) {
      const map = registerTex(
        paint(512, 768, (c, w, h) => {
          c.scale(w / 768, h / 1024);
          sky(c, 768, 1024, moon ? 'moon' : 'stars');
        })
      );
      return lit(white, { map, toneMapped: false });
    }
    const night = lit(white, { map: registerTex(paint(1536, 1536, sky)), toneMapped: false });
    sheet(floor, 0, 0, -0.5, 10.1, 11.1, 0, -pi / 2, { cast: false, receive: true });
    sheet(night, 0, 4.65, -0.42, 10.1, 11.15, 0, pi / 2, { cast: false, receive: false });
    for (let j = -4; j <= 4; j++) block(walnut, j * 1.2, 4.47, -0.42, 0.115, 0.3, 11.1);
    for (let j = -3; j <= 3; j++) {
      block(dark, 0, 4.51, j * 1.62 - 0.4, 10, 0.15, 0.12);
      block(brass, 0, 4.41, j * 1.62 - 0.4, 10, 0.07, 0.04);
    }
    block(slate, 0, 2.3, -5.95, 10.2, 4.65, 0.08);
    for (const sign of [-1, 1]) {
      block(plaster, sign * 3.2, 2.31, -5.46, 3.6, 4.65, 0.1);
      block(dark, sign * 4.988, 0.62, -0.26, 0.035, 1.24, 10.48);
      block(plaster, sign * 5.05, 2.31, -0.45, 0.1, 4.65, 11);
      block(walnut, sign * 4.91, 4.17, -0.42, 0.2, 0.24, 11);
      block(gold, sign * 4.8, 4.1, -0.42, 0.022, 0.027, 11);
      for (let j = 0; j < 65; j++) {
        block(walnut, sign * 4.953, 0.62, 4.92 - j * 0.16, 0.084, 1.24, 0.136);
        if (sign === 1 || Math.abs(j * 0.16 - 5) > 1.4) {
          block(walnut, j * 0.16 - 5, 0.62, sign === 1 ? 4.96 : -5.36, 0.136, 1.24, 0.08);
        }
      }
      for (const y of [0.09, 1.22]) {
        block(dark, sign * 4.94, y, -0.26, 0.125, 0.14, 10.52);
        block(brass, sign * 4.86, y, -0.26, 0.03, 0.04, 10.52);
        if (sign === 1) block(dark, 0, y, 4.94, 10, 0.14, 0.14);
      }
      for (const x of [-3.6, 3.6]) {
        const z = sign === 1 ? 4.89 : -5.28;
        block(dark, x, 2.6, z, 2.49, 3.04, 0.05);
        sheet(windowMap(x < 0 && sign < 0), x, 2.6, z - sign * 0.032, 2.33, 2.86, sign === 1 ? pi : 0);
        for (const dx of [-0.73, 0.73]) block(dark, x + dx, 2.6, z - sign * 0.06, 0.042, 2.88, 0.05);
        for (const y of [1.32, 3.49]) block(brass, x, y, z - sign * 0.06, 2.33, 0.027, 0.045);
        block(walnut, x, 1.1, z - sign * 0.08, 2.59, 0.12, 0.35);
      }
      for (const z of [-5.1, -3.86, 2.5, 4.77]) block(walnut, sign * 4.87, 2.3, z, 0.2, 4.6, 0.19);
    }
    block(plaster, 0, 2.3, 5.05, 10, 4.65, 0.1);
    for (const z of [-5.23, 4.8]) block(walnut, 0, 4.18, z, 10, 0.21, 0.24);

    const rugMap = registerTex(
      paint(1024, 1024, (c) => {
        box(c, 0, 0, 1024, 1024, 0, '#b45339');
        for (const j of [16, 34, 110, 125]) box(c, j, j, 1024 - j * 2, 1024 - j * 2, 1, '#ffe5ae', 7);
        for (let k = 0; k < 4; k++) {
          for (let j = 1; j <= 13; j++) {
            const x = j * 68 + 36;
            path(c, white, 6, x - 27, 73, x, 50, x + 27, 73, x, 96, x - 27, 73);
          }
          path(c, '#e78a61', 12, 145, 330, 330, 145, 145, 145, 145, 330);
          c.translate(1024, 0);
          c.rotate(pi / 2);
        }
        for (let y = 0; y < 1024; y += 4) path(c, '#3319112b', 1, 0, y, 1024, y);
      })
    );
    const rugMat = makeMat({
      color: '#f2dfd2',
      map: rugMap,
      normalMap: cream.normalMap,
      normalScale: new T.Vector2(0.45, 0.45),
      roughness: 0.94,
      sheen: 0.52,
      sheenColor: '#d99a74',
      sheenRoughness: 0.76
    });
    sheet(rugMat, 0, 0.008, 1, 4.8, 4.8, 0, -pi / 2, { cast: false, receive: true });

    for (const [radius, material, z] of [
      [1.82, walnut, -4.92],
      [1.695, brass, -4.89],
      [1.58, stone, -4.84],
      [1.46, dark, -4.81],
      [1.34, gold, -4.8]
    ]) {
      stamp(arch, material, 0, 2.24, z, radius, radius, 1);
      for (const s of [-1, 1]) block(material, s * radius * 0.97, 1.12, z - 0.18, radius * 0.06, 2.24, 0.36);
    }
    for (let j = 0; j <= 18; j++) {
      const a = (pi * j) / 18;
      block(brass, Math.cos(a) * 1.93, 2.24 + Math.sin(a) * 1.93, -4.93, j % 2 ? 0.19 : 0.32, 0.044, 0.08, 0, a);
    }
    orb(lamps, 0, 3.48, -4.75, 0.081, 0.081, 0.081);
    aura(0, 3.48, -4.63, 0.81);
    for (const sign of [-1, 1]) {
      block(dark, sign * 1.95, 2.26, -5.2, 1.1, 4.5, 0.5);
      block(stone, sign * 1.55, 0.25, -4.95, 0.65, 0.5, 0.38);
      block(brass, sign * 1.55, 0.52, -4.95, 0.66, 0.044, 0.4);
      block(brass, sign * 1.55, 2.24, -4.95, 0.62, 0.11, 0.42);
      block(slate, sign * 1.36, 2.2, -5.54, 0.08, 4.4, 0.88);
    }
    block(dark, 0, 3.53, -5.23, 3, 1.9, 0.45);
    stamp(new T.CircleGeometry(1, 60, 0, pi), slate, 0, 2.24, -4.96, 1.31, 1.31, 1);

    function lamp(x, y, z, radius, hanging) {
      if (hanging) {
        drum(dark, x, (4.6 + y) / 2, z, 0.015, 4.6 - y);
        drum(brass, x, 4.32, z, 0.107, 0.09);
      }
      orb(glass, x, y, z, radius, radius * 1.31, radius);
      orb(lamps, x, y, z, radius * 0.69, radius, radius * 0.69);
      for (const s of [-1, 1]) {
        drum(brass, x, y + s * radius * 1.09, z, radius * 0.67, radius * 0.28);
        drum(dark, x, y + s * radius * 1.31, z, radius * 0.32, radius * 0.17);
      }
      aura(x, y, z, radius * 8);
    }
    for (const sign of [-1, 1]) {
      sheet(halo, sign * 2.33, 3.3, -4.92, 1.9, 2.25);
      lamp(sign * 2.4, 3.28, -3.2, 0.19, true);
      lamp(sign * 2.91, 3.61, -3.27, 0.123, true);
      lamp(sign * 3.6, 3.06, 2.5, 0.21, true);
      lamp(sign * 1.2, 3.89, 0.36, 0.14, true);
    }
    drum(dark, -3.65, 0.07, 4.2, 0.29, 0.14);
    drum(brass, -3.65, 0.88, 4.2, 0.032, 1.7);
    lamp(-3.65, 1.73, 4.2, 0.29, false);
    contact(-3.65, 4.2, 1.2, 1.2);
    const leaves = ['#155049', '#567e40', '#30724d', '#88a85b'].map((col) =>
      makeMat({
        color: col,
        roughness: 0.58,
        metalness: 0.02,
        clearcoat: 0.22,
        clearcoatRoughness: 0.45
      })
    );
    function plant(x, z, height) {
      contact(x, z, height * 0.82, height * 0.52);
      const h = height;
      drum(stone, x, h * 0.145, z, h * 0.142, h * 0.29);
      drum(brass, x, h * 0.239, z, h * 0.146, h * 0.016);
      drum(dark, x, h * 0.29, z, h * 0.135, h * 0.007);
      drum(walnut, x, h * 0.56, z, h * 0.016, h * 0.57);
      for (let i = 0; i < 39; i++) {
        const a = i * 2.4;
        const b = i / 39;
        const d = (0.157 - b * 0.098) * h;
        orb(
          leaves[i % 4],
          x + d * Math.cos(a),
          h * (0.405 + b * 0.5),
          z - d * Math.sin(a),
          h * 0.026,
          h * 0.17,
          h * 0.057,
          a,
          b * 1.1 - 1.44
        );
      }
    }
    plant(-4.03, -4.25, 2.21);
    plant(4.02, -4.27, 1.92);
    plant(3.83, 4.17, 2.63);
    plant(-3.19, -4.53, 1.14);
    plant(3.22, -4.62, 1.03);

    const cushions = [teal, stone, brass, cream];
    contact(0, 4.24, 6, 1.67);
    block(walnut, 0, 0.29, 4.31, 3.79, 0.23, 0.93);
    block(cream, 0, 0.85, 4.7, 3.63, 0.92, 0.29);
    for (let i = -1; i <= 1; i++) {
      block(cream, i * 1.12, 0.51, 4.21, 1.091, 0.27, 0.78);
      orb(cream, i * 1.12, 0.98, 4.52, 0.625, 0.45, 0.22);
    }
    for (const s of [-1, 1]) {
      block(walnut, s * 1.81, 0.61, 4.32, 0.26, 0.58, 1);
      block(cream, s * 1.81, 0.89, 4.32, 0.28, 0.11, 0.98);
      for (const z of [3.95, 4.61]) drum(brass, s * 1.65, 0.14, z, 0.054, 0.28);
      orb(teal, s * 1.35, 0.91, 4.22, 0.348, 0.39, 0.16, -s * 0.29, s * 0.37);
      orb(stone, s * 0.89, 0.85, 4.18, 0.27, 0.27, 0.13);
      const z = 3.47;
      for (const y of [1.71, 2.49]) {
        block(walnut, s * 4.76, y, z, 0.47, 0.1, 1.37);
        block(gold, s * 4.77, y - 0.06, z, 0.23, 0.025, 1.14);
        sheet(halo, s * 4.98, y - 0.18, z, 1.75, 1.02, (-s * pi) / 2);
        for (let j = 0; j < 5; j++) {
          const h = 0.2 + random() * 0.18;
          block(cushions[j % 4], s * 4.76, y + 0.05 + h / 2, z + j * 0.075 - 0.53, 0.24, h, 0.067);
        }
        orb(teal, s * 4.76, y + 0.209, z + 0.3, 0.158, 0.19, 0.158);
        drum(teal, s * 4.76, y + 0.395, z + 0.3, 0.079, 0.15);
      }
    }
    drum(walnut, -2.54, 0.61, 4.21, 0.44, 0.081);
    drum(brass, -2.54, 0.31, 4.21, 0.055, 0.56);
    drum(walnut, -2.54, 0.05, 4.21, 0.28, 0.08);
    lamp(-2.54, 0.877, 4.21, 0.16, false);
    contact(-2.54, 4.21, 1.4, 1.4);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 1.19;
      block(brass, x, 2.43, 4.93, 1.01, 1.41, 0.065);
      block(i === 1 ? slate : teal, x, 2.43, 4.88, 0.945, 1.35, 0.046);
      orb(stone, x, 2.65, 4.84, 0.29, 0.29, 0.01);
      for (let j = 1; j <= 5; j++) {
        stamp(arch, brass, x, 2.12, 4.81, 0.45 - j * 0.065, 0.4 - j * 0.068, 1, pi);
        for (const s of [-1, 1]) block(brass, x + s * (0.45 - j * 0.065) * 0.97, 1.96, 4.81, 0.014, 0.32, 0.016);
      }
    }

    function display(x, y, z, angle, width, height, map) {
      registerTex(map);
      const a = Math.sin(angle);
      const b = Math.cos(angle);
      block(dark, x - a * 0.07, y, z - b * 0.07, width + 0.122, height + 0.122, 0.11, angle);
      block(brass, x - a * 0.02, y, z - b * 0.02, width + 0.056, height + 0.056, 0.033, angle);
      if (width > 2) {
        block(gold, x, y + height / 2 + 0.076, z, width * 0.76, 0.025, 0.044, angle);
        sheet(halo, x - a * 0.15, y + height / 2 + 0.07, z - b * 0.15, width * 1.65, 0.97, angle);
      }
      sheet(lit(white, { map, toneMapped: false }), x, y, z, width, height, angle);
    }
    display(1.95, 1.52, -4.58, -0.244, 0.99, 1.16, paint(512, 600, walk));
    display(-4.82, 1.65, -2.05, pi / 2, 2.9, 1.75, paint(2048, 1236, controls));
    display(4.82, 1.76, -0.8, -pi / 2, 3.1, 1.85, paint(2048, 1222, extension));
    const status = paint(1536, 240, (c) => progress(c, {}));
    display(-4.79, 2.68, 0.9, pi / 2, 1.85, 0.29, status);
    block(brass, -4.872, 1.28, 0.9, 1.93, 2.455, 0.035, pi / 2);
    const runner = registerTex(
      paint(256, 1024, (c) => {
        box(c, 0, 0, 256, 1024, 0, '#733832');
        for (const x of [7, 21, 235, 249]) path(c, '#eaab69', 4, x, 0, x, 1024);
        for (let y = 0; y < 1024; y += 3) path(c, '#3319112b', 1, 0, y, 256, y);
      })
    );
    const runnerMat = makeMat({
      color: white,
      map: runner,
      normalMap: cream.normalMap,
      normalScale: new T.Vector2(0.4, 0.4),
      roughness: 0.9,
      sheen: 0.6,
      sheenColor: '#f0ccb0',
      sheenRoughness: 0.72
    });
    sheet(runnerMat, 0, 0.006, -3.1, 0.91, 3.6, 0, -pi / 2, { cast: false, receive: true });
    const guide = [];
    const prints = registerTex(
      paint(256, 256, (c) => {
        glow(c, 128, 128, 127, '#ffb52eaf');
        c.shadowBlur = 17;
        c.shadowColor = '#ffae34';
        steps(c, 128, 128, 1.28, '#fff3aa');
      })
    );
    const arrow = registerTex(
      paint(256, 256, (c) => {
        c.shadowBlur = 24;
        c.shadowColor = '#ffa722';
        path(c, '#ffeb92', 26, 48, 161, 128, 91, 208, 161);
      })
    );
    for (let i = 0; i < 15; i++) {
      const map = i % 3 || i > 11 ? arrow : prints;
      guide.push(
        sheet(
          lit(white, { map, transparent: true, depthWrite: false, toneMapped: false }),
          0,
          0.015,
          1.31 - i * 0.397,
          0.52,
          0.52,
          0,
          -pi / 2
        )
      );
    }

    if (contactBatch) contactBatch.build(root);

    const noShadowMats = new Set([glass, lamps, gold]);
    for (const [geometry, set] of batches) {
      for (const [material, matrices] of set) {
        const mesh = new T.InstancedMesh(geometry, material, matrices.length);
        matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
        mesh.instanceMatrix.needsUpdate = true;
        const casts = !noShadowMats.has(material);
        mesh.castShadow = casts;
        mesh.receiveShadow = casts;
        root.add(mesh);
      }
    }

    if (G && ctrl) {
      const lightDir = new T.Vector3(-4.5, 9.5, 3.2).normalize();
      const up = new T.Vector3(0, 1, 0);
      const beamSpecs = [
        { pos: [-0.15, 2.45, -1.15], top: 0.48, bot: 1.02, len: 4.5, op: 0.052 },
        { pos: [-1.65, 2.45, 0.75], top: 0.42, bot: 0.88, len: 4.5, op: 0.044 },
        { pos: [1.65, 2.45, 0.95], top: 0.44, bot: 0.92, len: 4.5, op: 0.046 }
      ];
      for (const spec of beamSpecs) {
        const geo = new T.CylinderGeometry(spec.top, spec.bot, spec.len, 24, 1, true);
        const mat = G.createVolumetricBeamMaterial('#ffdeb0', spec.op);
        const beam = new T.Mesh(geo, mat);
        beam.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
        beam.quaternion.setFromUnitVectors(up, lightDir);
        beam.castShadow = false;
        beam.receiveShadow = false;
        root.add(beam);
        ctrl.registerVolumetric(beam, spec.op);
      }
    }

    const dust = new T.BufferGeometry();
    const points = [];
    for (let j = 0; j < 243; j++) points.push(random() * 9 - 4.5, random() * 4, random() * 9 - 4.5);
    dust.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    const motes = new T.Points(
      dust,
      new T.PointsMaterial({
        size: 0.032,
        color: amber,
        transparent: true,
        opacity: 0.84,
        map: shine,
        depthWrite: false,
        blending: T.AdditiveBlending,
        toneMapped: false
      })
    );
    root.add(motes);
    if (ctrl) ctrl.registerParticles(motes, 243);
    return { status, guide, motes };
  }

  function setupButton(scene, button, signal, ctrl) {
    const map = paint(1024, 258, () => {});
    if (ctrl) ctrl.registerTexture(map);
    const mesh = new T.Mesh(
      new T.PlaneGeometry(1.35, 0.34),
      new T.MeshBasicMaterial({ map, transparent: true, toneMapped: false })
    );
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    button.setObject3D('mesh', mesh);
    const menu = scene.components['aw-menu'];
    const canvas = scene.canvas;
    const ray = new T.Raycaster();
    let connected;
    let hovered = false;
    let down = null;
    function isLocked() {
      return Boolean(canvas && document.pointerLockElement === canvas);
    }
    function draw() {
      const c = map.image.getContext('2d');
      c.clearRect(0, 0, 1024, 258);
      box(c, 0, 0, 1024, 258, 129, ink);
      box(c, 12, 12, 1000, 219, 110, connected ? green : hovered ? '#ffd485' : amber);
      box(c, 25, 24, 974, 193, 98, white, hovered && !connected ? 8 : 5);
      text(c, connected ? 'Extension Connected ✓' : 'Get Extension ↗', 512, 127, 92, ink, 871);
      map.needsUpdate = true;
    }
    function setHovered(next) {
      const val = Boolean(next && !connected && !menu.isOpen && !scene.is('vr-mode'));
      if (val !== hovered) {
        hovered = val;
        draw();
        if (!isLocked() && canvas) canvas.style.cursor = val ? 'pointer' : '';
      }
      if (window.AWorldsControls && typeof window.AWorldsControls.setReticleHover === 'function') {
        window.AWorldsControls.setReticleHover(scene, 'lounge-extension', val && isLocked());
      }
    }
    function refresh() {
      const current = window.AWorldsClient?.getState().trusted === true;
      if (current === connected) return;
      connected = current;
      if (connected) setHovered(false);
      draw();
    }
    function activate() {
      if (!connected && !menu.isOpen) menu.openExtensionInstall();
    }
    function hitsAt(clientX, clientY, centerAim) {
      if (connected || menu.isOpen || scene.is('vr-mode') || !scene.camera) return false;
      if (centerAim) {
        ray.setFromCamera({ x: 0, y: 0 }, scene.camera);
      } else {
        const rect = canvas.getBoundingClientRect();
        if (!(rect.width > 0 && rect.height > 0)) return false;
        ray.setFromCamera(
          {
            x: ((clientX - rect.left) * 2) / rect.width - 1,
            y: 1 - ((clientY - rect.top) * 2) / rect.height
          },
          scene.camera
        );
      }
      return ray.intersectObject(mesh, false).length > 0;
    }
    function hitsEvent(e) {
      if (e.button !== 0) return false;
      return hitsAt(e.clientX, e.clientY, isLocked());
    }
    canvas.addEventListener(
      'pointermove',
      (e) => {
        setHovered(hitsAt(e.clientX, e.clientY, isLocked()));
      },
      { signal }
    );
    canvas.addEventListener(
      'pointerdown',
      (e) => {
        const locked = isLocked();
        down = hitsEvent(e) ? { pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY, locked } : null;
      },
      { signal }
    );
    canvas.addEventListener(
      'pointerup',
      (e) => {
        if (!down || down.pointerId !== e.pointerId) {
          down = null;
          return;
        }
        const ok = down.locked
          ? hitsAt(0, 0, true)
          : Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < 10 && hitsAt(e.clientX, e.clientY, false);
        down = null;
        if (ok) activate();
      },
      { signal }
    );
    scene.addEventListener(
      'aw-pointer-lock-request',
      (e) => {
        if (!e || e.defaultPrevented || connected || menu.isOpen) return;
        const d = e.detail || {};
        if (Number.isFinite(d.clientX) && Number.isFinite(d.clientY) && hitsAt(d.clientX, d.clientY, false)) {
          e.preventDefault();
        }
      },
      { signal }
    );
    document.addEventListener(
      'pointerlockchange',
      () => {
        down = null;
        setHovered(isLocked() ? hitsAt(0, 0, true) : false);
      },
      { signal }
    );
    button.addEventListener('click', activate, { signal });
    window.addEventListener('aw-client-change', refresh, { signal });
    signal.addEventListener('abort', () => setHovered(false));
    refresh();
    return function pollLockedHover() {
      if (isLocked()) setHovered(hitsAt(0, 0, true));
    };
  }

  AFRAME.registerComponent('welcome-lounge-world', {
    init() {
      const scene = this.el.sceneEl;
      const G = window.AWorldsGraphics || null;
      this.abort = new AbortController();
      const { signal } = this.abort;
      this.state = { moved: false, jumped: false, menuOpened: false };
      scene.addEventListener(
        'aw-menu-change',
        (e) => {
          if (e.detail.open) this.finish('menuOpened');
        },
        { signal }
      );
      const ready = () => {
        const ctrl = G
          ? G.getController(scene) ||
            G.attach(scene, { quality: 'auto', toneMapping: 'agx', exposure: 1.06, envIntensity: 1.05 })
          : null;
        this.ctrl = ctrl;
        if (ctrl) {
          ctrl.setEnvironment({
            zenith: '#1a2146',
            horizon: '#d68c5e',
            nadir: '#2a1d17',
            sunDir: [-4.5, 9.5, 3.2],
            sunColor: '#ffe0b2',
            sunPower: 38,
            sunIntensity: 2.6,
            intensity: 1.05,
            probeIntensity: 0.62,
            lights: [
              { position: [0, 9, -0.5], scale: [6.5, 0.5, 7.5], color: '#5b79c9', intensity: 2.2 },
              { position: [-4, 8, 3], scale: [3.2, 0.5, 3.2], color: '#ffe6bd', intensity: 3.6 },
              { position: [-2.6, 3.2, -3.2], scale: [1.6, 1.2, 1.6], color: '#ffb563', intensity: 3.4 },
              { position: [2.6, 3.2, -3.2], scale: [1.6, 1.2, 1.6], color: '#ffb563', intensity: 3.4 },
              { position: [0, 3.2, 2.6], scale: [2.0, 1.2, 2.0], color: '#ffc878', intensity: 3.8 }
            ]
          });
          ctrl.createShadowRig({
            direction: [-4.5, 9.5, 3.2],
            distance: 18,
            color: '#ffddb8',
            intensity: 1.65,
            halfSize: 7.5,
            near: 1,
            far: 36,
            bias: -0.0003,
            normalBias: 0.022,
            radius: 2.8,
            anchor: [0, 0, -0.4]
          });
        }
        this.art = loft(this.el.object3D, ctrl);
        progress(this.art.status.image.getContext('2d'), this.state);
        this.art.status.needsUpdate = true;

        const rig = scene.querySelector('#rig');
        this.rig = rig.object3D;
        const motion = rig.components['aw-controls'];
        const constrain = motion.constrain;
        motion.constrain = function (from, to) {
          const target = constrain.call(this, from, to);
          const side = Math.abs(target.x);
          if (side > 1.08 && target.z < -4.16) {
            if (from.z < -4.16 && Math.abs(from.x) <= 1.08) target.x = Math.sign(target.x) * 1.08;
            else target.z = -4.16;
          }
          if (side > 2.88) target.z = Math.max(target.z, -4.16 + Math.min(side - 2.88, 0.58));
          return target;
        };
        signal.addEventListener('abort', () => {
          motion.constrain = constrain;
        });
        scene.components['aw-portals'].validate = ({ x, y, z }) =>
          Math.abs(y) < 0.5 && Math.abs(x) <= 3.3 && z >= -3.1 && z <= 2.4 && Math.hypot(x, z - 2.5) >= 1.8;
        this._pollExtensionHover = setupButton(scene, scene.querySelector('#extension'), signal, ctrl);
        if (ctrl) {
          ctrl.applyAll();
          ctrl.refreshMirrors();
        }
      };
      if (scene.hasLoaded) ready();
      else scene.addEventListener('loaded', ready, { once: true, signal });
    },
    finish(key) {
      if (this.state[key]) return;
      this.state[key] = true;
      if (!this.art) return;
      progress(this.art.status.image.getContext('2d'), this.state);
      this.art.status.needsUpdate = true;
    },
    getProgress() {
      return { ...this.state };
    },
    tick(t) {
      if (!this.rig) return;
      if (this._pollExtensionHover) this._pollExtensionHover();
      const p = this.rig.position;
      if (Math.hypot(p.x, p.z - 2.5) > 0.55) this.finish('moved');
      if (p.y > 0.22) this.finish('jumped');
      this.art.motes.position.set(0.13 * Math.sin(t * 0.0007), 0.22 + 0.2 * Math.cos(t * 0.0005), 0);
      this.art.guide.forEach((s, i) => {
        s.material.opacity = 0.69 + 0.31 * Math.cos(t * 0.004 - i * 0.76);
      });
    },
    remove() {
      this.abort.abort();
    }
  });
})();
