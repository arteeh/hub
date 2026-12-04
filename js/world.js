/* arteeh.com: a round platform in orbit, with portals to other places on the web. */
const THREE = AFRAME.THREE;
const RADIUS = 10; // platform
const REACH = 9.55; // how far from the centre you can walk

const PORTALS = [
  { id: "greenhouse", url: "https://greenhouse.arteeh.com/", title: "Greenhouse", sub: "greenhouse.arteeh.com", color: "#3dffa8", angle: 0, size: 1.25 },
  { id: "github", url: "https://github.com/arteeh", title: "GitHub", sub: "@arteeh", color: "#a78bfa", angle: -54 },
  { id: "x", url: "https://x.com/arteehlive", title: "X", sub: "@arteehlive", color: "#dfe6ee", angle: -84 },
  { id: "linkedin", url: "https://www.linkedin.com/in/arteeh", title: "LinkedIn", sub: "Maarten de Jong", color: "#3b9bff", angle: -114 },
  { id: "ito", url: "https://github.com/arteeh/ito", title: "Ito", sub: "immersive teleoperation", color: "#ff8a3d", angle: 54 },
  { id: "ki", url: "https://github.com/arteeh/ki", title: "Ki", sub: "the agent with one endless chat", color: "#ff4fd8", angle: 84 },
  { id: "hexwar", url: "https://github.com/arteeh/hexwar", title: "Hexwar", sub: "a hex strategy game", color: "#ff3b5c", angle: 114 },
];

// Colours go to the shaders as raw sRGB, the way they look in CSS.
const rgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
const onRim = (deg, r) => {
  const a = THREE.MathUtils.degToRad(deg);
  return new THREE.Vector3(Math.sin(a) * r, 0, -Math.cos(a) * r);
};
const camPos = (scene, out) => scene.camera.getWorldPosition(out);

/* ---------- the platform ---------- */

AFRAME.registerComponent("platform", {
  init() {
    const g = this.el.object3D;
    const pools = PORTALS.map((p) => onRim(p.angle, 8.6));
    this.floor = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        poolPos: { value: pools.map((v) => new THREE.Vector2(v.x, v.z)) },
        poolCol: { value: PORTALS.map((p) => rgb(p.color)) },
      },
      vertexShader: `
        varying vec2 vPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vPos = wp.xz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `
        uniform float time;
        uniform vec2 poolPos[${PORTALS.length}];
        uniform vec3 poolCol[${PORTALS.length}];
        varying vec2 vPos;
        const float R = ${RADIUS.toFixed(1)};
        void main() {
          float r = length(vPos);
          float a = atan(vPos.y, vPos.x);
          vec3 col = mix(vec3(0.10, 0.08, 0.19), vec3(0.035, 0.03, 0.07), smoothstep(0.0, R, r));
          // hexagonal tiles
          vec2 h = vPos / 0.9;
          vec2 s = vec2(1.0, 1.7320508);
          vec2 ha = mod(h, s) - s * 0.5, hb = mod(h - s * 0.5, s) - s * 0.5;
          vec2 hc = dot(ha, ha) < dot(hb, hb) ? ha : hb;
          vec2 q = abs(hc);
          float hexd = 0.5 - max(dot(q, normalize(vec2(1.0, 1.7320508))), q.x);
          float tile = 1.0 - smoothstep(0.0, 0.035, hexd);
          // rings and spokes
          float rd = abs(fract(r / 1.8 + 0.5) - 0.5) * 1.8;
          float ring = 1.0 - smoothstep(0.01, 0.04, rd);
          float sp = abs(fract(a / 0.2617994 + 0.5) - 0.5) * 0.2617994 * r;
          float spoke = (1.0 - smoothstep(0.01, 0.03, sp)) * smoothstep(1.6, 3.0, r);
          float wave = pow(0.5 + 0.5 * sin(r * 1.1 - time * 1.4), 10.0);
          vec3 line = mix(vec3(0.25, 0.85, 1.0), vec3(1.0, 0.35, 0.85), 0.5 + 0.5 * sin(a * 2.0 + time * 0.15));
          col += line * (tile * 0.05 + ring * 0.22 + spoke * 0.12) * (0.55 + 1.4 * wave);
          // a light pool in front of every portal
          for (int i = 0; i < ${PORTALS.length}; i++) {
            vec2 d = vPos - poolPos[i];
            col += poolCol[i] * exp(-dot(d, d) / 1.6) * (0.28 + tile * 0.25);
          }
          // centre emblem and rim
          col += line * (1.0 - smoothstep(0.02, 0.06, abs(r - 1.2))) * 0.8;
          col += line * smoothstep(R - 0.5, R, r) * 0.7;
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    const top = new THREE.Mesh(new THREE.CircleGeometry(RADIUS, 160), this.floor);
    top.rotation.x = -Math.PI / 2;
    g.add(top);

    const metal = new THREE.MeshStandardMaterial({ color: "#2b2840", metalness: 0.7, roughness: 0.35 });
    const side = new THREE.Mesh(new THREE.CylinderGeometry(RADIUS, RADIUS - 0.3, 0.5, 160, 1, true), metal);
    side.position.y = -0.25;
    g.add(side);
    const rimGlow = new THREE.Mesh(new THREE.TorusGeometry(RADIUS, 0.04, 8, 200), new THREE.MeshBasicMaterial({ color: "#8fe9ff" }));
    rimGlow.rotation.x = Math.PI / 2;
    rimGlow.position.y = 0.02;
    g.add(rimGlow);
    const underGlow = rimGlow.clone();
    underGlow.material = new THREE.MeshBasicMaterial({ color: "#ff5fd2" });
    underGlow.scale.setScalar((RADIUS - 0.3) / RADIUS);
    underGlow.position.y = -0.5;
    g.add(underGlow);

    // The rock the platform is built on: a jagged cone hanging below it.
    const rockGeo = new THREE.ConeGeometry(RADIUS - 0.3, 9, 14, 5, false).toNonIndexed();
    const pos = rockGeo.attributes.position;
    const jitter = (x, y, z) => Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453 % 1;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (y < -4.4) continue; // the cone's base becomes the top once flipped: keep it flush
      const k = 1 + 0.22 * jitter(Math.round(x * 10), Math.round(y * 10), Math.round(z * 10));
      pos.setXYZ(i, x * k, y + 0.4 * jitter(Math.round(z * 10), Math.round(x * 10), 1), z * k);
    }
    rockGeo.computeVertexNormals();
    const rock = new THREE.Mesh(rockGeo, new THREE.MeshStandardMaterial({ color: "#3a3150", roughness: 1, flatShading: true }));
    rock.rotation.x = Math.PI;
    rock.position.y = -0.5 - 4.5;
    g.add(rock);

    // A low curtain of light along the edge, so you can see where it ends.
    this.curtain = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float time; varying vec2 vUv;
        void main() {
          float a = vUv.x * 6.2831853;
          vec3 c = mix(vec3(0.3, 0.9, 1.0), vec3(1.0, 0.4, 0.9), 0.5 + 0.5 * sin(a * 2.0 + time * 0.15));
          float fade = pow(1.0 - vUv.y, 2.5);
          float bands = 0.6 + 0.4 * sin(vUv.x * 240.0 + time * 0.8);
          gl_FragColor = vec4(c * fade * bands * 0.45, 1.0);
        }`,
    });
    const curtain = new THREE.Mesh(new THREE.CylinderGeometry(RADIUS, RADIUS, 0.7, 160, 1, true), this.curtain);
    curtain.position.y = 0.35;
    g.add(curtain);

    // Bits of rock drifting around the platform.
    this.rocks = [];
    const rockMat = new THREE.MeshStandardMaterial({ color: "#4a4063", roughness: 1, flatShading: true });
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25 + (i % 5) * 0.22, 0), rockMat);
      const r = 13 + (i * 7.3) % 12, a = i * 2.39996, y = -7 + (i * 3.7) % 9;
      m.userData = { r, a, y, spin: 0.1 + (i % 4) * 0.08, speed: 0.01 + (i % 3) * 0.006 };
      m.scale.set(1, 0.7 + (i % 3) * 0.2, 1.2);
      g.add(m);
      this.rocks.push(m);
    }
  },
  tick(t) {
    const s = t / 1000;
    this.floor.uniforms.time.value = s;
    this.curtain.uniforms.time.value = s;
    for (const m of this.rocks) {
      const u = m.userData, a = u.a + s * u.speed;
      m.position.set(Math.cos(a) * u.r, u.y + Math.sin(s * 0.3 + u.a) * 0.4, Math.sin(a) * u.r);
      m.rotation.set(s * u.spin, s * u.spin * 0.7, 0);
    }
  },
});

/* ---------- motes of light floating up ---------- */

AFRAME.registerComponent("motes", {
  schema: { count: { default: 500 } },
  init() {
    const n = this.data.count;
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = Math.sqrt(Math.random()) * (RADIUS + 3), a = Math.random() * Math.PI * 2;
      p.set([Math.cos(a) * r, Math.random() * 7 - 1, Math.sin(a) * r], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(p, 3));
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d");
    const grad = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.3, "rgba(190,220,255,0.5)");
    grad.addColorStop(1, "rgba(160,120,255,0)");
    x.fillStyle = grad;
    x.fillRect(0, 0, 64, 64);
    this.points = new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.09, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, color: "#bfe8ff",
    }));
    this.el.object3D.add(this.points);
  },
  tick(t, dt) {
    const p = this.points.geometry.attributes.position;
    const k = Math.min(dt, 100) / 1000;
    for (let i = 0; i < p.count; i++) {
      let y = p.getY(i) + k * (0.12 + (i % 7) * 0.03);
      if (y > 6) y = -1;
      p.setY(i, y);
    }
    p.needsUpdate = true;
  },
});

/* ---------- the floating thing in the middle ---------- */

AFRAME.registerComponent("core", {
  init() {
    const g = new THREE.Group();
    const ico = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.7, 1)),
      new THREE.LineBasicMaterial({ color: "#9ff0ff", transparent: true, opacity: 0.9 }),
    );
    const heart = new THREE.Mesh(new THREE.IcosahedronGeometry(0.33, 2), new THREE.MeshBasicMaterial({ color: "#ff7ae0" }));
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.58, 32, 16), new THREE.MeshBasicMaterial({
      color: "#ff4fd8", transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    const ring = (r, c) => new THREE.Mesh(new THREE.TorusGeometry(r, 0.018, 8, 120), new THREE.MeshBasicMaterial({ color: c }));
    this.r1 = ring(1.0, "#7fe8ff");
    this.r2 = ring(1.2, "#ff8ae6");
    this.r3 = ring(1.4, "#ffd27f");
    g.add(ico, heart, halo, this.r1, this.r2, this.r3);
    this.ico = ico;
    this.heart = heart;
    this.el.object3D.add(g);
  },
  tick(t) {
    const s = t / 1000;
    this.ico.rotation.set(s * 0.21, s * 0.33, 0);
    this.heart.scale.setScalar(1 + Math.sin(s * 2.2) * 0.08);
    this.r1.rotation.set(s * 0.5, s * 0.2, 0);
    this.r2.rotation.set(1.2 + s * 0.3, 0, s * 0.4);
    this.r3.rotation.set(0.4, s * 0.25, 0.9 + s * 0.15);
    this.el.object3D.position.y = 5.5 + Math.sin(s * 0.8) * 0.12;
  },
});

// Turns an entity around its vertical axis to face the viewer.
AFRAME.registerComponent("face-viewer", {
  init() { this.p = new THREE.Vector3(); this.me = new THREE.Vector3(); },
  tick() {
    camPos(this.el.sceneEl, this.p);
    this.el.object3D.getWorldPosition(this.me);
    this.el.object3D.rotation.y = Math.atan2(this.p.x - this.me.x, this.p.z - this.me.z);
  },
});

/* ---------- portals ---------- */

const PORTAL_VERT = `
  varying vec2 vUv;
  varying vec3 vView;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vView = transpose(mat3(modelMatrix)) * (wp.xyz - cameraPosition);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;

const PORTAL_FRAG = `
  uniform sampler2D map;
  uniform vec3 color;
  uniform float time;
  uniform float aspect;
  uniform float imgAspect;
  uniform float hover;
  varying vec2 vUv;
  varying vec3 vView;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;
    float ang = atan(p.y, p.x);
    float edge = smoothstep(0.5, 1.0, r);
    // swirl the edge of the picture around
    float a2 = ang + edge * edge * (1.3 + 0.3 * sin(time * 0.7)) + time * 0.3 * edge * edge;
    vec2 q = vec2(cos(a2), sin(a2)) * r * 0.5 + 0.5;
    // fit the picture, then look "through" the portal: it shifts with your viewpoint
    float k = aspect / imgAspect;
    if (k < 1.0) q.x = (q.x - 0.5) * k + 0.5; else q.y = (q.y - 0.5) / k + 0.5;
    vec3 v = normalize(vView);
    q = q + v.xy / max(abs(v.z), 0.3) * 0.05;
    vec3 img = texture2D(map, q).rgb;
    float streak = pow(0.5 + 0.5 * sin(ang * 7.0 - time * 2.2 + r * 16.0), 6.0) * edge;
    vec3 col = mix(img, color * 0.6, edge * 0.6) + color * streak * 0.55;
    col += color * smoothstep(0.84, 1.0, r) * (1.0 + hover);
    col *= 0.94 + 0.06 * sin(time * 3.0 + r * 22.0);
    col += color * hover * 0.15;
    gl_FragColor = vec4(col, 1.0);
  }`;

const GLOW_FRAG = `
  uniform vec3 color;
  uniform float time;
  varying vec2 vUv;
  void main() {
    float r = length(vUv * 2.0 - 1.0);
    float ringGlow = exp(-pow((r - 0.62) / 0.11, 2.0));
    float a = (ringGlow * 0.9 + 0.25 * max(0.0, 1.0 - r)) * (0.85 + 0.15 * sin(time * 1.7));
    gl_FragColor = vec4(color * a, 1.0);
  }`;

AFRAME.registerComponent("portal", {
  schema: {
    url: { type: "string" }, title: { type: "string" }, sub: { type: "string" },
    color: { type: "color" }, image: { type: "string" }, size: { default: 1 },
  },
  init() {
    const d = this.data;
    const w = 2.2 * d.size, h = 3.1 * d.size, lift = 0.32;
    this.w = w;
    const c = rgb(d.color);
    const g = this.el.object3D;

    const tex = new THREE.TextureLoader().load(d.image, (t) => {
      this.surface.uniforms.imgAspect.value = t.image.width / t.image.height;
    });
    tex.anisotropy = 4;
    this.surface = new THREE.ShaderMaterial({
      uniforms: {
        map: { value: tex }, color: { value: c }, time: { value: 0 },
        aspect: { value: w / h }, imgAspect: { value: 0.75 }, hover: { value: 0 },
      },
      vertexShader: PORTAL_VERT, fragmentShader: PORTAL_FRAG, side: THREE.DoubleSide,
    });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.surface);
    face.position.y = lift + h / 2;
    g.add(face);

    this.glow = new THREE.ShaderMaterial({
      uniforms: { color: { value: c }, time: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: GLOW_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.6, h * 1.6), this.glow);
    glow.position.set(0, face.position.y, -0.05);
    g.add(glow);

    // the frame: a dark metal ring with a bright inner edge
    const frame = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 12, 96),
      new THREE.MeshStandardMaterial({ color: "#26233a", metalness: 0.8, roughness: 0.3, emissive: d.color, emissiveIntensity: 0.25 }));
    frame.scale.set(w / 2 + 0.05, h / 2 + 0.05, 1.4);
    frame.position.copy(face.position);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(1, 0.018, 6, 96), new THREE.MeshBasicMaterial({ color: d.color }));
    edge.scale.set(w / 2 + 0.005, h / 2 + 0.005, 1);
    edge.position.copy(face.position);
    edge.position.z = 0.03;
    g.add(frame, edge);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.42, w * 0.5, 0.16, 6),
      new THREE.MeshStandardMaterial({ color: "#2b2840", metalness: 0.7, roughness: 0.35, emissive: d.color, emissiveIntensity: 0.12 }));
    base.position.y = 0.08;
    base.scale.z = 0.45;
    g.add(base);

    const text = (value, y, width, font, opacity) => {
      const t = document.createElement("a-entity");
      t.setAttribute("text", { value, align: "center", width, font, color: "#ffffff", opacity });
      t.setAttribute("position", `0 ${y} 0.05`);
      this.el.appendChild(t);
    };
    text(d.title, lift + h + 0.55, 7 * d.size, "exo2bold", 1);
    text(d.sub, lift + h + 0.25, 4.2 * d.size, "exo2semibold", 0.7);

    this.p = new THREE.Vector3();
  },
  tick(t) {
    const s = t / 1000;
    this.surface.uniforms.time.value = s;
    this.glow.uniforms.time.value = s;
    camPos(this.el.sceneEl, this.p);
    this.el.object3D.worldToLocal(this.p);
    const dist = Math.hypot(this.p.x, this.p.z);
    this.surface.uniforms.hover.value = THREE.MathUtils.clamp((3.2 - dist) / 2.5, 0, 1);
    // walked into it, through the front?
    const inside = Math.abs(this.p.x) < this.w * 0.42;
    if (inside && this.p.z < 0.15 && this.wasFront) warp(this.data.url, this.data.color);
    this.wasFront = this.p.z >= 0.15;
  },
});

/* ---------- travelling ---------- */

let warping = false;
let veil = null;

function cover(color, from, to, ms, done) {
  const scene = document.querySelector("a-scene");
  if (!veil) {
    veil = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 12),
      new THREE.MeshBasicMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false }));
    veil.renderOrder = 1000;
  }
  scene.camera.add(veil);
  veil.material.color.set(color);
  const t0 = performance.now();
  const step = () => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    veil.material.opacity = from + (to - from) * k * k * (3 - 2 * k);
    veil.visible = veil.material.opacity > 0.001;
    if (k < 1) scene.renderer.xr.isPresenting ? scene.renderer.xr.getSession().requestAnimationFrame(step) : requestAnimationFrame(step);
    else if (done) done();
  };
  step();
}

function warp(url, color) {
  if (warping) return;
  warping = true;
  document.body.classList.add("warping");
  cover(color, 0, 1, 500, () => window.location.assign(url));
}

function spawn() {
  const rig = document.querySelector("#rig");
  rig.object3D.position.set(0, 0, 7.5);
  rig.object3D.rotation.set(0, 0, 0);
  const cam = document.querySelector("#head");
  if (cam.components["look-controls"]) {
    cam.components["look-controls"].yawObject.rotation.y = 0;
    cam.components["look-controls"].pitchObject.rotation.x = 0;
  }
  warping = false;
  document.body.classList.remove("warping");
  cover("#05030c", 1, 0, 1200);
}

// Coming back with the browser's back button: don't stand in the portal you left through.
window.addEventListener("pageshow", (e) => { if (e.persisted) spawn(); });

/* ---------- walking ---------- */

const joy = { x: 0, y: 0 };

AFRAME.registerComponent("walker", {
  schema: { speed: { default: 3.2 } },
  init() {
    this.keys = new Set();
    this.stick = { x: 0, y: 0 };
    this.turned = false;
    this.f = new THREE.Vector3();
    this.head = new THREE.Vector3();
    window.addEventListener("keydown", (e) => { if (!e.metaKey && !e.ctrlKey) this.keys.add(e.code); });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));
    window.addEventListener("blur", () => this.keys.clear());
    const left = document.querySelector("#left-hand"), right = document.querySelector("#right-hand");
    left.addEventListener("thumbstickmoved", (e) => { this.stick.x = e.detail.x; this.stick.y = e.detail.y; });
    right.addEventListener("thumbstickmoved", (e) => this.snapTurn(e.detail.x));
  },
  snapTurn(x) {
    if (Math.abs(x) < 0.3) { this.turned = false; return; }
    if (this.turned || Math.abs(x) < 0.75) return;
    this.turned = true;
    const rig = this.el.object3D, a = x > 0 ? -Math.PI / 6 : Math.PI / 6;
    camPos(this.el.sceneEl, this.head);
    const off = rig.position.clone().sub(this.head).applyAxisAngle(THREE.Object3D.DEFAULT_UP, a);
    rig.position.set(this.head.x + off.x, rig.position.y, this.head.z + off.z);
    rig.rotation.y += a;
  },
  tick(t, dt) {
    if (warping) return;
    const k = this.keys;
    let x = 0, z = 0;
    if (k.has("KeyW") || k.has("ArrowUp")) z += 1;
    if (k.has("KeyS") || k.has("ArrowDown")) z -= 1;
    if (k.has("KeyD") || k.has("ArrowRight")) x += 1;
    if (k.has("KeyA") || k.has("ArrowLeft")) x -= 1;
    if (Math.hypot(this.stick.x, this.stick.y) > 0.15) { x += this.stick.x; z -= this.stick.y; }
    x += joy.x; z += joy.y;
    const len = Math.hypot(x, z);
    const rig = this.el.object3D;
    if (len > 0.01) {
      if (len > 1) { x /= len; z /= len; }
      const run = k.has("ShiftLeft") || k.has("ShiftRight") ? 1.8 : 1;
      const step = this.data.speed * run * Math.min(dt, 100) / 1000;
      this.el.sceneEl.camera.getWorldDirection(this.f);
      this.f.y = 0;
      this.f.normalize();
      // forward * z + right * x, where right = (-f.z, 0, f.x)
      rig.position.x += (this.f.x * z - this.f.z * x) * step;
      rig.position.z += (this.f.z * z + this.f.x * x) * step;
      document.body.classList.add("moved");
    }
    // stay on the platform (measured at your head, so it also holds in room-scale VR)
    rig.updateMatrixWorld(true);
    camPos(this.el.sceneEl, this.head);
    const r = Math.hypot(this.head.x, this.head.z);
    if (r > REACH) {
      rig.position.x -= this.head.x * (1 - REACH / r);
      rig.position.z -= this.head.z * (1 - REACH / r);
    }
  },
});

/* ---------- building the world ---------- */

AFRAME.registerComponent("world", {
  init() {
    const holder = this.el;
    for (const p of PORTALS) {
      const e = document.createElement("a-entity");
      const at = onRim(p.angle, 9);
      e.setAttribute("position", `${at.x} 0 ${at.z}`);
      e.setAttribute("rotation", `0 ${-p.angle} 0`);
      e.setAttribute("portal", { url: p.url, title: p.title, sub: p.sub, color: p.color, image: `assets/portals/${p.id}.jpg`, size: p.size ?? 1 });
      holder.appendChild(e);
    }
    // section names, written on the floor
    const sign = (value, deg) => {
      const e = document.createElement("a-entity");
      const at = onRim(deg, 6);
      e.setAttribute("position", `${at.x} 0.02 ${at.z}`);
      e.setAttribute("rotation", `-90 ${-deg} 0`);
      e.setAttribute("text", { value, align: "center", width: 10, font: "exo2bold", color: "#cfd8ff", opacity: 0.5, letterSpacing: 8 });
      holder.appendChild(e);
    };
    sign("SOCIALS", -84);
    sign("PROJECTS", 84);
    this.el.sceneEl.addEventListener("loaded", () => spawn(), { once: true });
  },
});

/* ---------- touch joystick ---------- */

window.addEventListener("DOMContentLoaded", () => {
  const pad = document.getElementById("joy"), knob = document.getElementById("knob");
  if (!pad) return;
  let id = null;
  const move = (e) => {
    const b = pad.getBoundingClientRect();
    let dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
    const max = b.width / 2, l = Math.hypot(dx, dy);
    if (l > max) { dx *= max / l; dy *= max / l; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    joy.x = dx / max;
    joy.y = -dy / max;
  };
  pad.addEventListener("pointerdown", (e) => { id = e.pointerId; pad.setPointerCapture(id); move(e); e.preventDefault(); });
  pad.addEventListener("pointermove", (e) => { if (e.pointerId === id) move(e); });
  const end = (e) => { if (e.pointerId !== id) return; id = null; joy.x = joy.y = 0; knob.style.transform = ""; };
  pad.addEventListener("pointerup", end);
  pad.addEventListener("pointercancel", end);
});
