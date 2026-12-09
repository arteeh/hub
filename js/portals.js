(() => {
const THREE = AFRAME.THREE;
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
    float edge = smoothstep(0.64, 1.0, r); // swirl only the rim: keep the card's text clear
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
    name: { type: "string" }, url: { type: "string" }, title: { type: "string" }, sub: { type: "string" },
    color: { type: "color", default: "#ffffff" }, image: { type: "string" }, size: { default: 1 },
  },
  init() {
    const d = this.data;
    const w = 2.2 * d.size, h = 3.1 * d.size, lift = 0.32;
    this.w = w;
    const c = new THREE.Color(d.color).convertLinearToSRGB();
    const g = this.group = new THREE.Group();
    this.el.object3D.add(g);
    this.labels = [];
    this.height = lift + h;

    const tex = new THREE.TextureLoader().load(d.image, (t) => {
      this.surface.uniforms.imgAspect.value = t.image.width / t.image.height;
    });
    this.texture = tex;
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
      this.labels.push(t);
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
    const camera = this.el.sceneEl.camera;
    if (!camera) return;
    camera.getWorldPosition(this.p);
    this.el.object3D.worldToLocal(this.p);
    const dist = Math.hypot(this.p.x, this.p.z);
    this.surface.uniforms.hover.value = THREE.MathUtils.clamp((3.2 - dist) / 2.5, 0, 1);
    // Camera in portal-local space: the trigger follows the base even under a rotated parent.
    const {x, y, z} = this.p;
    const inside = Math.abs(x) <= this.w * 0.433 && Math.abs(z) <= this.w * 0.225 &&
      y >= 0 && y <= this.height;
    const entered = inside && this.inside === false;
    this.inside = inside; // placing a portal around a player is not an entry
    if (entered) this.el.emit("portal-enter", { ...this.data }, true);
  },
  remove() {
    this.group.removeFromParent();
    this.group.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
    this.texture.dispose();
    this.labels.forEach(label => label.remove());
  },
});

window.WorldPortals = {
  place(parent, {position, rotation, ...data}) {
    const url = new URL(data.url, document.baseURI);
    if (!["https:", "http:"].includes(url.protocol)) throw new TypeError("Expected a web URL");
    const el = document.createElement("a-entity");
    if (position) el.setAttribute("position", position);
    if (rotation) el.setAttribute("rotation", rotation);
    el.setAttribute("portal", {...data, url: url.href});
    parent.appendChild(el);
    return el;
  },
};
})();
