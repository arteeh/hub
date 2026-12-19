(() => {
  const THREE = AFRAME.THREE;
  const RADIUS = 10;

  const PORTALS = [
    {
      id: 'greenhouse',
      url: 'https://greenhouse.a-worlds.org/',
      title: 'Greenhouse',
      color: '#3dffa8',
      preview: 'assets/portals/greenhouse.jpg?v=5',
      angle: -16,
      vr: 'true',
      model: 'auto'
    },
    {
      id: 'aworlds',
      url: 'https://lounge.a-worlds.org/',
      title: 'A-Worlds',
      color: '#f59e0b',
      preview: 'assets/portals/lounge.jpg?v=1',
      angle: 16,
      vr: 'true',
      model: 'procedural'
    },
    {
      id: 'github',
      url: 'https://github.com/arteeh',
      title: 'GitHub',
      color: '#a78bfa',
      preview: 'assets/portals/github.jpg?v=5',
      angle: -58,
      vr: 'false'
    },
    {
      id: 'x',
      url: 'https://x.com/arteehlive',
      title: 'X',
      color: '#dfe6ee',
      preview: 'assets/portals/x.jpg?v=5',
      angle: -86,
      vr: 'false'
    },
    {
      id: 'linkedin',
      url: 'https://www.linkedin.com/in/arteeh',
      title: 'LinkedIn',
      color: '#3b9bff',
      preview: 'assets/portals/linkedin.jpg?v=5',
      angle: -114,
      vr: 'false'
    },
    {
      id: 'ito',
      url: 'https://github.com/arteeh/ito',
      title: 'Ito',
      color: '#ff8a3d',
      preview: 'assets/portals/ito.jpg?v=5',
      angle: 58,
      vr: 'false'
    },
    {
      id: 'ki',
      url: 'https://github.com/arteeh/ki',
      title: 'Ki',
      color: '#ff4fd8',
      preview: 'assets/portals/ki.jpg?v=5',
      angle: 86,
      vr: 'false'
    },
    {
      id: 'hexwar',
      url: 'https://github.com/arteeh/hexwar',
      title: 'Hexwar',
      color: '#ff3b5c',
      preview: 'assets/portals/hexwar.jpg?v=5',
      angle: 114,
      vr: 'false'
    }
  ];

  const rgb = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
  };
  const onRim = (deg, r) => {
    const a = THREE.MathUtils.degToRad(deg);
    return new THREE.Vector3(Math.sin(a) * r, 0, -Math.cos(a) * r);
  };

  function getGraphicsController(scene) {
    const G = window.AWorldsGraphics || null;
    if (!G || !scene) return null;
    return (
      G.getController(scene) ||
      G.attach(scene, {
        quality: 'auto',
        toneMapping: 'agx',
        exposure: 1.08,
        envIntensity: 1.25
      })
    );
  }

  function createMetalHeightCanvas() {
    const w = 256;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(w, h);
    const data = img.data;
    const tau = Math.PI * 2;
    for (let y = 0; y < h; y++) {
      const sy = (y * tau) / h;
      const brush = Math.sin(sy * 14) * 14 + Math.cos(sy * 37) * 8 + Math.sin(sy * 71) * 5;
      const rib = Math.abs((y % 64) - 32) < 3 ? -32 : 0;
      for (let x = 0; x < w; x++) {
        const sx = (x * tau) / w;
        const seam = x % 64 < 3 ? -48 : 0;
        const micro = Math.sin(sx * 9 + sy * 5) * 6;
        const v = Math.max(0, Math.min(255, Math.round(168 + brush + rib + seam + micro)));
        const idx = (y * w + x) * 4;
        data[idx] = v;
        data[idx + 1] = v;
        data[idx + 2] = v;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas;
  }

  function createRockHeightCanvas() {
    const w = 256;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(w, h);
    const data = img.data;
    const tau = Math.PI * 2;
    for (let y = 0; y < h; y++) {
      const sy = (y * tau) / h;
      for (let x = 0; x < w; x++) {
        const sx = (x * tau) / w;
        const ridge1 = Math.abs(Math.sin(sx * 3 + Math.cos(sy * 2) * 1.3));
        const ridge2 = Math.abs(Math.cos(sy * 5 - Math.sin(sx * 4) * 1.1));
        const pit = Math.sin(sx * 11 + sy * 7) * Math.cos(sx * 13 - sy * 9);
        const v = Math.max(0, Math.min(255, Math.round(92 + ridge1 * 76 + ridge2 * 52 + pit * 22)));
        const idx = (y * w + x) * 4;
        data[idx] = v;
        data[idx + 1] = v;
        data[idx + 2] = v;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas;
  }

  function createObsidianDeckMaterial(ctrl, pools) {
    const baseSpec = {
      color: '#0c0918',
      roughness: 0.22,
      metalness: 0.42,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.35
    };
    const mat = ctrl ? ctrl.createMaterial(baseSpec) : new THREE.MeshPhysicalMaterial(baseSpec);
    const uniforms = {
      uDeckTime: { value: 0 },
      uPoolPos: { value: pools.map((v) => new THREE.Vector2(v.x, v.z)) },
      uPoolCol: { value: PORTALS.map((p) => rgb(p.color)) }
    };
    mat.userData.awDeckUniforms = uniforms;
    mat.customProgramCacheKey = () => 'aw_hub_obsidian_deck_v1';
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          ['#include <common>', 'varying vec2 vAwDeckPos;', 'varying vec3 vAwTanX;', 'varying vec3 vAwTanZ;'].join('\n')
        )
        .replace(
          '#include <begin_vertex>',
          [
            '#include <begin_vertex>',
            'vec4 awDeckWp = modelMatrix * vec4( transformed, 1.0 );',
            'vAwDeckPos = awDeckWp.xz;',
            'vAwTanX = normalize( ( viewMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz );',
            'vAwTanZ = normalize( ( viewMatrix * vec4( 0.0, 0.0, 1.0, 0.0 ) ).xyz );'
          ].join('\n')
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          [
            '#include <common>',
            'uniform float uDeckTime;',
            `uniform vec2 uPoolPos[${PORTALS.length}];`,
            `uniform vec3 uPoolCol[${PORTALS.length}];`,
            'varying vec2 vAwDeckPos;',
            'varying vec3 vAwTanX;',
            'varying vec3 vAwTanZ;',
            `const float AW_DECK_R = ${RADIUS.toFixed(1)};`
          ].join('\n')
        )
        .replace(
          '#include <map_fragment>',
          [
            '#include <map_fragment>',
            'float awR = length(vAwDeckPos);',
            'float awA = atan(vAwDeckPos.y, vAwDeckPos.x);',
            'vec2 awH = vAwDeckPos / 0.9;',
            'vec2 awS = vec2(1.0, 1.7320508);',
            'vec2 awHa = mod(awH, awS) - awS * 0.5;',
            'vec2 awHb = mod(awH - awS * 0.5, awS) - awS * 0.5;',
            'vec2 awHc = dot(awHa, awHa) < dot(awHb, awHb) ? awHa : awHb;',
            'vec2 awQ = abs(awHc);',
            'float awHexd = 0.5 - max(dot(awQ, normalize(vec2(1.0, 1.7320508))), awQ.x);',
            'float awTile = 1.0 - smoothstep(0.0, 0.036, awHexd);',
            'float awRd = abs(fract(awR / 1.8 + 0.5) - 0.5) * 1.8;',
            'float awRing = 1.0 - smoothstep(0.01, 0.04, awRd);',
            'float awSp = abs(fract(awA / 0.2617994 + 0.5) - 0.5) * 0.2617994 * awR;',
            'float awSpoke = (1.0 - smoothstep(0.01, 0.03, awSp)) * smoothstep(1.6, 3.0, awR);',
            'float awWave = pow(0.5 + 0.5 * sin(awR * 1.1 - uDeckTime * 1.4), 10.0);',
            'vec3 awLine = mix(vec3(0.25, 0.85, 1.0), vec3(1.0, 0.35, 0.85), 0.5 + 0.5 * sin(awA * 2.0 + uDeckTime * 0.15));',
            'vec3 awPoolBase = vec3(0.0);',
            'vec3 awPoolGlow = vec3(0.0);',
            `for (int i = 0; i < ${PORTALS.length}; i++) {`,
            '  vec2 awD = vAwDeckPos - uPoolPos[i];',
            '  float awFall = exp(-dot(awD, awD) / 1.65);',
            '  awPoolBase += uPoolCol[i] * awFall * 0.16;',
            '  awPoolGlow += uPoolCol[i] * awFall * (0.24 + awTile * 0.28);',
            '}',
            'vec3 awBaseObsidian = mix(vec3(0.055, 0.044, 0.12), vec3(0.018, 0.014, 0.04), smoothstep(0.0, AW_DECK_R, awR));',
            'diffuseColor.rgb = awBaseObsidian + awPoolBase;',
            'totalEmissiveRadiance += awLine * (awTile * 0.055 + awRing * 0.24 + awSpoke * 0.13) * (0.55 + 1.38 * awWave);',
            'totalEmissiveRadiance += awPoolGlow;',
            'totalEmissiveRadiance += awLine * (1.0 - smoothstep(0.02, 0.06, abs(awR - 1.2))) * 0.82;',
            'totalEmissiveRadiance += awLine * smoothstep(AW_DECK_R - 0.5, AW_DECK_R, awR) * 0.72;'
          ].join('\n')
        )
        .replace(
          '#include <roughnessmap_fragment>',
          [
            '#include <roughnessmap_fragment>',
            'roughnessFactor = clamp(roughnessFactor * (0.86 + awTile * 0.65 + awRing * 0.2), 0.08, 0.92);'
          ].join('\n')
        )
        .replace(
          '#include <normal_fragment_maps>',
          [
            '#include <normal_fragment_maps>',
            'float awBevelMask = smoothstep(0.085, 0.012, awHexd) * smoothstep(0.0, 0.016, awHexd);',
            'vec2 awBevelDir = normalize(awHc + vec2(0.0001));',
            'vec3 awBevelShift = (normalize(vAwTanX) * awBevelDir.x + normalize(vAwTanZ) * awBevelDir.y) * (awBevelMask * 0.075);',
            'normal = normalize(normal + awBevelShift);'
          ].join('\n')
        )
        .replace(
          '#include <clearcoat_normal_fragment_maps>',
          [
            '#include <clearcoat_normal_fragment_maps>',
            '#ifdef USE_CLEARCOAT',
            'clearcoatNormal = normalize(clearcoatNormal + awBevelShift * 0.45);',
            '#endif'
          ].join('\n')
        );
    };
    return mat;
  }

  AFRAME.registerComponent('platform', {
    init() {
      this.ready = false;
      const scene = this.el.sceneEl;
      const setup = () => {
        this._setup();
      };
      if (scene.hasLoaded) setup();
      else scene.addEventListener('loaded', setup, { once: true });
    },
    _setup() {
      const scene = this.el.sceneEl;
      const G = window.AWorldsGraphics || null;
      const ctrl = getGraphicsController(scene);
      this.ctrl = ctrl;

      if (ctrl) {
        ctrl.setEnvironment({
          zenith: '#070a1c',
          horizon: '#231a42',
          nadir: '#080612',
          sunDir: [-0.22, 0.24, -0.94],
          sunColor: '#ffbf6e',
          sunPower: 54,
          sunIntensity: 3.4,
          intensity: 1.25,
          probeIntensity: 0.5,
          lights: [
            { position: [-3.2, 3.2, -12], scale: [3.6, 3.6, 0.5], color: '#ffbe6b', intensity: 3.2 },
            { position: [-9, 3.2, 4], scale: [5.5, 2.2, 0.6], color: '#3ae8ff', intensity: 2.0 },
            { position: [9, 2.8, 4], scale: [5.5, 2.2, 0.6], color: '#ff52d4', intensity: 2.0 },
            { position: [0, 9.0, -2], scale: [7.0, 0.6, 7.0], color: '#6b88ff', intensity: 1.4 }
          ]
        });
        ctrl.createShadowRig({
          direction: [-6, 11, -5],
          distance: 26,
          color: '#d8e6ff',
          intensity: 1.85,
          halfSize: 12,
          near: 1,
          far: 54,
          bias: -0.00035,
          normalBias: 0.025,
          radius: 2.6,
          anchor: [0, 0, 0]
        });
      }

      const g = this.el.object3D;
      const pools = PORTALS.map((p) => onRim(p.angle, 8.6));
      this.floor = createObsidianDeckMaterial(ctrl, pools);
      const top = new THREE.Mesh(new THREE.CircleGeometry(RADIUS, 160), this.floor);
      top.rotation.x = -Math.PI / 2;
      top.receiveShadow = true;
      top.castShadow = false;
      g.add(top);

      const metalNormal = G ? G.createNormalMapFromCanvas(createMetalHeightCanvas(), 1.8, [12, 1]) : null;
      const rockNormal = G ? G.createNormalMapFromCanvas(createRockHeightCanvas(), 2.4, [4, 4]) : null;

      const metalSpec = {
        color: '#2b2840',
        metalness: 0.86,
        roughness: 0.26,
        clearcoat: 0.4,
        clearcoatRoughness: 0.22,
        anisotropy: 0.35,
        normalMap: metalNormal,
        normalScale: new THREE.Vector2(0.45, 0.45)
      };
      const metal = ctrl ? ctrl.createMaterial(metalSpec) : new THREE.MeshStandardMaterial(metalSpec);
      const side = new THREE.Mesh(new THREE.CylinderGeometry(RADIUS, RADIUS - 0.3, 0.5, 160, 1, true), metal);
      side.position.y = -0.25;
      side.castShadow = true;
      side.receiveShadow = true;
      g.add(side);

      const rimGlow = new THREE.Mesh(
        new THREE.TorusGeometry(RADIUS, 0.04, 8, 200),
        new THREE.MeshBasicMaterial({ color: '#8fe9ff', toneMapped: false })
      );
      rimGlow.rotation.x = Math.PI / 2;
      rimGlow.position.y = 0.02;
      rimGlow.castShadow = false;
      rimGlow.receiveShadow = false;
      g.add(rimGlow);

      const underGlow = rimGlow.clone();
      underGlow.material = new THREE.MeshBasicMaterial({ color: '#ff5fd2', toneMapped: false });
      underGlow.scale.setScalar((RADIUS - 0.3) / RADIUS);
      underGlow.position.y = -0.5;
      g.add(underGlow);

      const rockGeo = new THREE.ConeGeometry(RADIUS - 0.3, 9, 14, 5, false).toNonIndexed();
      const pos = rockGeo.attributes.position;
      const jitter = (x, y, z) => (Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453) % 1;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i),
          y = pos.getY(i),
          z = pos.getZ(i);
        if (y < -4.4) continue;
        const k = 1 + 0.22 * jitter(Math.round(x * 10), Math.round(y * 10), Math.round(z * 10));
        pos.setXYZ(i, x * k, y + 0.4 * jitter(Math.round(z * 10), Math.round(x * 10), 1), z * k);
      }
      rockGeo.computeVertexNormals();
      const underRockSpec = {
        color: '#382f4e',
        roughness: 0.92,
        metalness: 0.08,
        flatShading: true,
        normalMap: rockNormal,
        normalScale: new THREE.Vector2(0.75, 0.75)
      };
      const rock = new THREE.Mesh(
        rockGeo,
        ctrl ? ctrl.createMaterial(underRockSpec) : new THREE.MeshStandardMaterial(underRockSpec)
      );
      rock.rotation.x = Math.PI;
      rock.position.y = -0.5 - 4.5;
      rock.castShadow = true;
      rock.receiveShadow = true;
      g.add(rock);

      this.curtain = new THREE.ShaderMaterial({
        uniforms: { time: { value: 0 } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
        uniform float time; varying vec2 vUv;
        void main() {
          float a = vUv.x * 6.2831853;
          vec3 c = mix(vec3(0.3, 0.9, 1.0), vec3(1.0, 0.4, 0.9), 0.5 + 0.5 * sin(a * 2.0 + time * 0.15));
          float fade = pow(1.0 - vUv.y, 2.5);
          float bands = 0.6 + 0.4 * sin(vUv.x * 240.0 + time * 0.8);
          gl_FragColor = vec4(c * fade * bands * 0.45, 1.0);
        }`
      });
      const curtain = new THREE.Mesh(new THREE.CylinderGeometry(RADIUS, RADIUS, 0.7, 160, 1, true), this.curtain);
      curtain.position.y = 0.35;
      curtain.castShadow = false;
      curtain.receiveShadow = false;
      g.add(curtain);

      if (G) {
        const ao = G.createContactShadowBatch({ opacity: 0.5, color: '#05040d' });
        for (const p of PORTALS) {
          const at = onRim(p.angle, 9);
          ao.add(at.x, 0.008, at.z, 2.35, 1.05, THREE.MathUtils.degToRad(-p.angle), 'round');
        }
        ao.build(g);
      }

      const rockMatSpec = {
        color: '#4b4168',
        roughness: 0.86,
        metalness: 0.14,
        flatShading: true,
        normalMap: rockNormal,
        normalScale: new THREE.Vector2(0.8, 0.8)
      };
      const rockMat = ctrl ? ctrl.createMaterial(rockMatSpec) : new THREE.MeshStandardMaterial(rockMatSpec);
      const asteroidGeo = new THREE.DodecahedronGeometry(1, 0);
      const asteroidCount = 18;
      this.rockSpecs = [];
      this.rockDummy = new THREE.Object3D();
      this.rocks = new THREE.InstancedMesh(asteroidGeo, rockMat, asteroidCount);
      this.rocks.castShadow = true;
      this.rocks.receiveShadow = true;
      this.rocks.frustumCulled = false;
      for (let i = 0; i < asteroidCount; i++) {
        const radius = 0.25 + (i % 5) * 0.22;
        const r = 13 + ((i * 7.3) % 12);
        const a = i * 2.39996;
        const y = -7 + ((i * 3.7) % 9);
        const spec = {
          r,
          a,
          y,
          spin: 0.1 + (i % 4) * 0.08,
          speed: 0.01 + (i % 3) * 0.006,
          sx: radius,
          sy: radius * (0.7 + (i % 3) * 0.2),
          sz: radius * 1.2
        };
        this.rockSpecs.push(spec);
        this.rockDummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        this.rockDummy.rotation.set(0, 0, 0);
        this.rockDummy.scale.set(spec.sx, spec.sy, spec.sz);
        this.rockDummy.updateMatrix();
        this.rocks.setMatrixAt(i, this.rockDummy.matrix);
      }
      this.rocks.instanceMatrix.needsUpdate = true;
      g.add(this.rocks);
      if (ctrl && typeof ctrl.registerDynamicShadowCaster === 'function') {
        ctrl.registerDynamicShadowCaster(this.rocks);
      }
      if (ctrl) ctrl.applyAll();
      this.ready = true;
    },
    tick(t) {
      if (!this.ready) return;
      const s = t / 1000;
      if (this.floor && this.floor.userData.awDeckUniforms) {
        this.floor.userData.awDeckUniforms.uDeckTime.value = s;
      }
      this.curtain.uniforms.time.value = s;
      const dummy = this.rockDummy;
      for (let i = 0; i < this.rockSpecs.length; i++) {
        const u = this.rockSpecs[i];
        const a = u.a + s * u.speed;
        dummy.position.set(Math.cos(a) * u.r, u.y + Math.sin(s * 0.3 + u.a) * 0.4, Math.sin(a) * u.r);
        dummy.rotation.set(s * u.spin, s * u.spin * 0.7, 0);
        dummy.scale.set(u.sx, u.sy, u.sz);
        dummy.updateMatrix();
        this.rocks.setMatrixAt(i, dummy.matrix);
      }
      this.rocks.instanceMatrix.needsUpdate = true;
    }
  });

  AFRAME.registerComponent('motes', {
    schema: { count: { default: 500 } },
    init() {
      const n = this.data.count;
      const p = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const r = Math.sqrt(Math.random()) * (RADIUS + 3),
          a = Math.random() * Math.PI * 2;
        p.set([Math.cos(a) * r, Math.random() * 7 - 1, Math.sin(a) * r], i * 3);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const x = c.getContext('2d');
      const grad = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.3, 'rgba(190,220,255,0.5)');
      grad.addColorStop(1, 'rgba(160,120,255,0)');
      x.fillStyle = grad;
      x.fillRect(0, 0, 64, 64);
      this.points = new THREE.Points(
        geo,
        new THREE.PointsMaterial({
          size: 0.09,
          map: new THREE.CanvasTexture(c),
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          color: '#bfe8ff',
          toneMapped: false
        })
      );
      this.el.object3D.add(this.points);
      const scene = this.el.sceneEl;
      const bindParticles = () => {
        const ctrl = getGraphicsController(scene);
        if (ctrl) ctrl.registerParticles(this.points, n);
      };
      if (scene.hasLoaded) bindParticles();
      else scene.addEventListener('loaded', bindParticles, { once: true });
    },
    tick(_t, dt) {
      const p = this.points.geometry.attributes.position;
      const drawCount = this.points.geometry.drawRange.count;
      const active = drawCount > 0 && drawCount < p.count ? drawCount : p.count;
      const k = Math.min(dt, 100) / 1000;
      for (let i = 0; i < active; i++) {
        let y = p.getY(i) + k * (0.12 + (i % 7) * 0.03);
        if (y > 6) y = -1;
        p.setY(i, y);
      }
      p.needsUpdate = true;
    }
  });

  let warping = false;
  let veil = null;

  function cover(color, from, to, ms, done) {
    const scene = document.querySelector('a-scene');
    if (!veil) {
      veil = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 24, 12),
        new THREE.MeshBasicMaterial({
          side: THREE.BackSide,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          toneMapped: false
        })
      );
      veil.renderOrder = 1000;
    }
    scene.camera.add(veil);
    veil.material.color.set(color);
    const t0 = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      veil.material.opacity = from + (to - from) * k * k * (3 - 2 * k);
      veil.visible = veil.material.opacity > 0.001;
      if (k < 1) {
        if (scene.renderer.xr.isPresenting) scene.renderer.xr.getSession().requestAnimationFrame(step);
        else requestAnimationFrame(step);
      } else if (done) done();
    };
    step();
  }

  function warp(url, color, name) {
    if (warping) return false;
    warping = true;
    window.visitorPortal?.(name);
    cover(color || '#5ef2ff', 0, 1, 450, () => {
      if (veil) veil.visible = false;
      warping = false;
      window.location.assign(url);
    });
    return true;
  }

  function spawn() {
    const rig = document.querySelector('#rig');
    const angle = Math.random() * Math.PI * 2;
    const radius = 1.65 * Math.sqrt(Math.random());
    rig.object3D.position.set(radius * Math.cos(angle), 0, 7.5 + radius * Math.sin(angle));
    rig.object3D.rotation.set(0, 0, 0);
    const cam = document.querySelector('#camera');
    if (cam?.components?.['look-controls']) {
      cam.components['look-controls'].yawObject.rotation.y = 0;
      cam.components['look-controls'].pitchObject.rotation.x = 0;
    }
    cover('#05030c', 1, 0, 1200);
  }

  AFRAME.registerComponent('world', {
    init() {
      const holder = this.el;
      const scene = holder.sceneEl;
      const fixed = PORTALS.map((p) => onRim(p.angle, 9));
      this.ctrl = null;

      scene.addEventListener(
        'loaded',
        () => {
          this.ctrl = getGraphicsController(scene);
          const portals = scene.components['aw-portals'];
          if (portals) {
            portals.validate = ({ x, y, z }) =>
              Math.abs(y) < 0.5 &&
              Math.hypot(x, z) <= 8.8 &&
              Math.hypot(x, z - 7.5) >= 2.45 &&
              fixed.every((p) => Math.hypot(p.x - x, p.z - z) >= 1.8);
            portals.navigate = (url, portal) => warp(url, (portal && portal.color) || '#5ef2ff', portal && portal.name);
          }
          if (this.ctrl) this.ctrl.applyAll();
          spawn();
        },
        { once: true }
      );

      for (const p of PORTALS) {
        const { x, z } = onRim(p.angle, 9);
        const el = document.createElement('a-entity');
        el.setAttribute('position', `${x} 0 ${z}`);
        el.setAttribute('rotation', `0 ${-p.angle} 0`);
        const cfg = {
          name: p.id,
          url: p.url,
          color: p.color,
          preview: p.preview || '',
          size: 1.05,
          vr: p.vr,
          model: p.model || 'auto'
        };
        if (p.title) cfg.title = p.title;
        el.setAttribute('aw-portal', cfg);
        holder.appendChild(el);
      }

      const sign = (value, deg) => {
        const e = document.createElement('a-entity');
        const at = onRim(deg, 6);
        e.setAttribute('position', `${at.x} 0.02 ${at.z}`);
        e.setAttribute('rotation', `-90 ${-deg} 0`);
        e.setAttribute('text', {
          value,
          align: 'center',
          width: 10,
          font: 'exo2bold',
          color: '#dce5ff',
          opacity: 0.72,
          letterSpacing: 8
        });
        e.addEventListener('object3dset', () => {
          const mesh = e.getObject3D('text');
          if (mesh && mesh.material) {
            mesh.material.toneMapped = false;
            mesh.castShadow = false;
            mesh.receiveShadow = false;
          }
        });
        holder.appendChild(e);
      };
      sign('SOCIALS', -86);
      sign('PROJECTS', 86);
    }
  });
})();
