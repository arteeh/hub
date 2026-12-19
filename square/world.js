(function () {
  const THREE = AFRAME.THREE;

  const MAIN_RADIUS = 14.6;
  const WALK_MAIN_RADIUS = 13.7;
  const AVATAR_CENTER_Z = -20.8;
  const AVATAR_RADIUS = 10.8;
  const WALK_AVATAR_RADIUS = 9.9;
  const PROM_HALF_W = 4.5;
  const PROM_Z_MIN = -16.6;
  const PROM_Z_MAX = -10.0;
  const SEAM_Z = -12.8;
  const FOUNTAIN_COLLIDE_R = 3.15;

  const FEATURED_SEAM_X = 12.8;
  const FEATURED_CENTER_X = 20.8;
  const FEATURED_RADIUS = 10.8;
  const WALK_FEATURED_RADIUS = 9.9;
  const FEATURED_PROM_X_MIN = 10.0;
  const FEATURED_PROM_X_MAX = 16.6;
  const FEATURED_PORTAL_RADIUS = 8.4;

  const MAIN_SPAWN = { x: 0, z: 8.4 };
  const AVATAR_SPAWN = { x: 0, z: -17.0 };
  const FEATURED_SPAWN = { x: 17.0, z: 0 };
  const MIRROR_POS = { x: 6.1, z: -17.2 };

  const SUN_DIR = [-14, 15, 9];

  const MAIN_PORTALS = [{ x: 0, z: 12.2, rotDeg: 180, color: '#f59e0b' }];

  const AVATAR_PORTALS = [
    { x: 0, z: -29.2, rotDeg: 0, color: '#00e5ff' },
    { x: -5.94, z: -26.74, rotDeg: 45, color: '#ffb86c' },
    { x: 5.94, z: -26.74, rotDeg: -45, color: '#6ee7b7' },
    { x: -8.27, z: -19.34, rotDeg: 100, color: '#cbd5e1' }
  ];

  const DEFAULT_FEATURED_SITES = [
    {
      url: 'https://greenhouse.a-worlds.org/',
      color: '#3dffa8',
      preview: '../assets/portals/greenhouse.jpg?v=5',
      vr: 'true',
      model: 'auto'
    },
    {
      url: 'https://arteeh.com/',
      color: '#d946ef',
      preview: '../avatars/previews/arteeh.jpg?v=2',
      vr: 'true',
      model: 'auto'
    }
  ];

  const ALL_STATIC_PORTALS = MAIN_PORTALS.concat(AVATAR_PORTALS);
  let activeFeaturedPortals = [];

  const CAST_RECV = { castShadow: true, receiveShadow: true };
  const NO_SHADOW = { castShadow: false, receiveShadow: false };
  const RECV_ONLY = { castShadow: false, receiveShadow: true };

  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpEuler = new THREE.Euler();
  const tmpScale = new THREE.Vector3();
  const tmpLocal = new THREE.Matrix4();
  const tmpWorld = new THREE.Matrix4();
  const tmpColor = new THREE.Color();

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function seededHash(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function hexToVec3(hex) {
    const n = parseInt(hex.slice(1), 16);
    return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
  }

  function polarPoint(deg, radius, cx, cz) {
    const a = THREE.MathUtils.degToRad(deg);
    return new THREE.Vector3(cx + Math.sin(a) * radius, 0, cz - Math.cos(a) * radius);
  }

  function makeParentMatrix(x, y, z, rotY) {
    tmpPos.set(x || 0, y || 0, z || 0);
    tmpEuler.set(0, rotY || 0, 0, 'YXZ');
    tmpQuat.setFromEuler(tmpEuler);
    tmpScale.set(1, 1, 1);
    return new THREE.Matrix4().compose(tmpPos, tmpQuat, tmpScale);
  }

  function composeLocalMatrix(x, y, z, rx, ry, rz, sx, sy, sz, out) {
    tmpPos.set(x || 0, y || 0, z || 0);
    tmpEuler.set(rx || 0, ry || 0, rz || 0, 'YXZ');
    tmpQuat.setFromEuler(tmpEuler);
    tmpScale.set(Number.isFinite(sx) ? sx : 1, Number.isFinite(sy) ? sy : 1, Number.isFinite(sz) ? sz : 1);
    return out.compose(tmpPos, tmpQuat, tmpScale);
  }

  function addInstLocal(batcher, parentMat, geo, mat, x, y, z, rx, ry, rz, sx, sy, sz, opts) {
    composeLocalMatrix(x, y, z, rx, ry, rz, sx, sy, sz, tmpLocal);
    tmpWorld.multiplyMatrices(parentMat, tmpLocal);
    batcher.addMatrix(geo, mat, tmpWorld, opts);
  }

  function mergeStaticGeometries(entries, useVertexColors) {
    if (!entries || !entries.length) return null;
    const prepared = [];
    let totalVerts = 0;
    let hasUv = true;

    for (let i = 0; i < entries.length; i += 1) {
      const item = entries[i];
      const src = item.geometry || item;
      const g = src.index ? src.toNonIndexed() : src.clone();
      if (item.matrix) g.applyMatrix4(item.matrix);
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) hasUv = false;
      prepared.push({ geo: g, color: item.color || null });
      totalVerts += g.attributes.position.count;
    }

    const posArr = new Float32Array(totalVerts * 3);
    const normArr = new Float32Array(totalVerts * 3);
    const uvArr = hasUv ? new Float32Array(totalVerts * 2) : null;
    const colArr = useVertexColors ? new Float32Array(totalVerts * 3) : null;

    let offset = 0;
    for (let i = 0; i < prepared.length; i += 1) {
      const { geo: g, color } = prepared[i];
      const p = g.attributes.position;
      const n = g.attributes.normal;
      const u = g.attributes.uv;
      posArr.set(p.array, offset * 3);
      normArr.set(n.array, offset * 3);
      if (uvArr && u) uvArr.set(u.array, offset * 2);
      if (colArr) {
        tmpColor.set(color || '#ffffff');
        const r = tmpColor.r;
        const gr = tmpColor.g;
        const b = tmpColor.b;
        for (let k = 0; k < p.count; k += 1) {
          const ci = (offset + k) * 3;
          colArr[ci] = r;
          colArr[ci + 1] = gr;
          colArr[ci + 2] = b;
        }
      }
      offset += p.count;
      g.dispose();
    }

    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    if (uvArr) out.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    if (colArr) out.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    out.computeBoundingSphere();
    return out;
  }

  function createStaticMerger() {
    const buckets = new Map();

    function getBucket(material, castShadow, receiveShadow) {
      const key = `${castShadow ? 1 : 0}_${receiveShadow ? 1 : 0}`;
      let flagMap = buckets.get(material);
      if (!flagMap) {
        flagMap = new Map();
        buckets.set(material, flagMap);
      }
      let bucket = flagMap.get(key);
      if (!bucket) {
        bucket = {
          material,
          castShadow: Boolean(castShadow),
          receiveShadow: Boolean(receiveShadow),
          entries: []
        };
        flagMap.set(key, bucket);
      }
      return bucket;
    }

    function addMatrix(geometry, material, matrix, opts) {
      const o = opts || {};
      const bucket = getBucket(material, o.castShadow !== false, o.receiveShadow !== false);
      bucket.entries.push({ geometry, matrix: matrix ? matrix.clone() : null });
    }

    function add(geometry, material, x, y, z, rx, ry, rz, sx, sy, sz, opts) {
      composeLocalMatrix(x, y, z, rx, ry, rz, sx, sy, sz, tmpWorld);
      addMatrix(geometry, material, tmpWorld, opts);
    }

    function addLocal(parentMat, geometry, material, x, y, z, rx, ry, rz, sx, sy, sz, opts) {
      composeLocalMatrix(x, y, z, rx, ry, rz, sx, sy, sz, tmpLocal);
      tmpWorld.multiplyMatrices(parentMat, tmpLocal);
      addMatrix(geometry, material, tmpWorld, opts);
    }

    function addBaked(geometry, material, opts) {
      const o = opts || {};
      const bucket = getBucket(material, o.castShadow !== false, o.receiveShadow !== false);
      bucket.entries.push({ geometry, matrix: null, owned: true });
    }

    function build(parent) {
      const meshes = [];
      for (const flagMap of buckets.values()) {
        for (const b of flagMap.values()) {
          if (!b.entries.length) continue;
          const merged = mergeStaticGeometries(b.entries, false);
          for (let i = 0; i < b.entries.length; i += 1) {
            if (b.entries[i].owned && b.entries[i].geometry) b.entries[i].geometry.dispose();
          }
          if (!merged) continue;
          const mesh = new THREE.Mesh(merged, b.material);
          mesh.castShadow = b.castShadow;
          mesh.receiveShadow = b.receiveShadow;
          if (parent) parent.add(mesh);
          meshes.push(mesh);
        }
      }
      return meshes;
    }

    return { add, addMatrix, addLocal, addBaked, build };
  }

  function createSharedGeometries() {
    return {
      unitBox: new THREE.BoxGeometry(1, 1, 1),
      unitPlane: new THREE.PlaneGeometry(1, 1),
      unitSphere: new THREE.SphereGeometry(1, 8, 8),
      unitOcta: new THREE.OctahedronGeometry(1, 0),
      unitCone4: new THREE.ConeGeometry(1, 1, 4),
      unitCone6: new THREE.ConeGeometry(1, 1, 6),
      unitCone8: new THREE.ConeGeometry(1, 1, 8),
      unitCone9: new THREE.ConeGeometry(1, 1, 9),
      unitDodec0: new THREE.DodecahedronGeometry(1, 0),
      unitDodec1: new THREE.DodecahedronGeometry(1, 1),
      baluster: new THREE.CylinderGeometry(0.055, 0.075, 0.66, 8),
      colWarm: new THREE.CylinderGeometry(0.22, 0.26, 3.85, 14),
      colCool: new THREE.CylinderGeometry(0.21, 0.25, 4.1, 14),
      colArch: new THREE.CylinderGeometry(0.27, 0.31, 3.05, 14),
      bollard: new THREE.CylinderGeometry(0.14, 0.18, 1.45, 10),
      lampBase: new THREE.CylinderGeometry(0.16, 0.24, 0.55, 8),
      lampPole: new THREE.CylinderGeometry(0.055, 0.09, 3.15, 10),
      lampGlass: new THREE.CylinderGeometry(0.14, 0.105, 0.34, 6),
      trunk: new THREE.CylinderGeometry(0.1, 0.16, 1.0, 8),
      armPost: new THREE.CylinderGeometry(0.025, 0.028, 0.44, 8),
      sconcePed: new THREE.CylinderGeometry(0.24, 0.3, 0.36, 12),
      collar: new THREE.TorusGeometry(1, 0.12, 8, 18),
      scroll: new THREE.TorusGeometry(0.2, 0.024, 8, 16, Math.PI * 0.8),
      halfArchThick: new THREE.TorusGeometry(1, 0.12, 10, 28, Math.PI),
      halfArchThin: new THREE.TorusGeometry(1, 0.02, 8, 28, Math.PI),
      viaductArch: new THREE.TorusGeometry(1, 0.14, 6, 12, Math.PI)
    };
  }

  function createHaloBatcher(warmTex, cyanTex) {
    const warmItems = [];
    const cyanItems = [];

    function add(isCyan, x, y, z, size, opacity) {
      const target = isCyan ? cyanItems : warmItems;
      target.push({ x, y, z, size, opacity });
    }

    function buildGroup(items, tex) {
      if (!items.length) return null;
      const geo = new THREE.PlaneGeometry(1, 1);
      const opacities = new Float32Array(items.length);
      for (let i = 0; i < items.length; i += 1) {
        opacities[i] = items[i].opacity;
      }
      geo.setAttribute('aOpacity', new THREE.InstancedBufferAttribute(opacities, 1));

      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uMap: { value: tex }
        },
        vertexShader: [
          'attribute float aOpacity;',
          'varying vec2 vUv;',
          'varying float vOpacity;',
          'void main() {',
          '  vUv = uv;',
          '  vOpacity = aOpacity;',
          '  vec4 worldCenter = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);',
          '  vec4 mvCenter = viewMatrix * worldCenter;',
          '  float sx = length(vec3(instanceMatrix[0].xyz));',
          '  float sy = length(vec3(instanceMatrix[1].xyz));',
          '  mvCenter.xy += position.xy * vec2(sx, sy);',
          '  gl_Position = projectionMatrix * mvCenter;',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform sampler2D uMap;',
          'varying vec2 vUv;',
          'varying float vOpacity;',
          'void main() {',
          '  vec4 tex = texture2D(uMap, vUv);',
          '  float a = tex.a * vOpacity;',
          '  if (a < 0.002) discard;',
          '  gl_FragColor = vec4(tex.rgb, a);',
          '}'
        ].join('\n')
      });

      const inst = new THREE.InstancedMesh(geo, mat, items.length);
      const m = new THREE.Matrix4();
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        tmpPos.set(it.x, it.y, it.z);
        tmpQuat.identity();
        tmpScale.set(it.size, it.size, 1);
        m.compose(tmpPos, tmpQuat, tmpScale);
        inst.setMatrixAt(i, m);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.castShadow = false;
      inst.receiveShadow = false;
      inst.frustumCulled = false;
      inst.renderOrder = 3;
      return inst;
    }

    function build(parent) {
      const out = [];
      const warmMesh = buildGroup(warmItems, warmTex);
      if (warmMesh) {
        parent.add(warmMesh);
        out.push(warmMesh);
      }
      const cyanMesh = buildGroup(cyanItems, cyanTex);
      if (cyanMesh) {
        parent.add(cyanMesh);
        out.push(cyanMesh);
      }
      return out;
    }

    return { add, build };
  }

  function createGlowSpriteTexture(innerColor, midColor) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, innerColor);
    g.addColorStop(0.32, midColor);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function assignDiscUvs(geo, radius) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      uv.setXY(i, x / (radius * 2) + 0.5, y / (radius * 2) + 0.5);
    }
    uv.needsUpdate = true;
    return geo;
  }

  function createClippedDiscGeometry(radius, cutY, keepBelowCut) {
    const shape = new THREE.Shape();
    const a = Math.asin(clamp(cutY / radius, -0.999, 0.999));
    if (keepBelowCut) {
      const start = Math.PI - a;
      const end = Math.PI * 2 + a;
      shape.absarc(0, 0, radius, start, end, false);
    } else {
      const start = a;
      const end = Math.PI - a;
      shape.absarc(0, 0, radius, start, end, false);
    }
    shape.closePath();
    return assignDiscUvs(new THREE.ShapeGeometry(shape, 96), radius);
  }

  function createMultiClippedDiscGeometry(radius, cutTopY, cutRightX) {
    const shape = new THREE.Shape();
    const aN = Math.asin(clamp(cutTopY / radius, -0.999, 0.999));
    const aE = Math.acos(clamp(cutRightX / radius, -0.999, 0.999));
    shape.absarc(0, 0, radius, aE, aN, false);
    shape.lineTo(-Math.cos(aN) * radius, cutTopY);
    shape.absarc(0, 0, radius, Math.PI - aN, Math.PI * 2 - aE, false);
    shape.closePath();
    return assignDiscUvs(new THREE.ShapeGeometry(shape, 96), radius);
  }

  function createEastClippedDiscGeometry(radius, cutLeftX) {
    const shape = new THREE.Shape();
    const a = Math.acos(clamp(cutLeftX / radius, -0.999, 0.999));
    shape.absarc(0, 0, radius, -a, a, false);
    shape.closePath();
    return assignDiscUvs(new THREE.ShapeGeometry(shape, 96), radius);
  }

  function createArchBackGeometry(width, springY, archHeight) {
    const hw = width * 0.5;
    const shape = new THREE.Shape();
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(hw, springY);
    const steps = 24;
    for (let i = 1; i <= steps; i += 1) {
      const ang = (i / steps) * Math.PI;
      shape.lineTo(Math.cos(ang) * hw, springY + Math.sin(ang) * archHeight);
    }
    shape.lineTo(-hw, 0);
    return new THREE.ShapeGeometry(shape);
  }

  function makeHeightTexture(canvas, wrap) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.NoColorSpace;
    if (wrap) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    }
    tex.needsUpdate = true;
    return tex;
  }

  function periodicHash(ix, iy, period, seed) {
    const x = ((ix % period) + period) % period;
    const y = ((iy % period) + period) % period;
    return seededHash(x * 127.1 + y * 311.7 + seed * 74.7);
  }

  function periodicNoise(u, v, period, seed) {
    const fx = u * period;
    const fy = v * period;
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const tx = fx - x0;
    const ty = fy - y0;
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const n00 = periodicHash(x0, y0, period, seed);
    const n10 = periodicHash(x0 + 1, y0, period, seed);
    const n01 = periodicHash(x0, y0 + 1, period, seed);
    const n11 = periodicHash(x0 + 1, y0 + 1, period, seed);
    const nx0 = n00 + (n10 - n00) * sx;
    const nx1 = n01 + (n11 - n01) * sx;
    return nx0 + (nx1 - nx0) * sy;
  }

  function createStoneDetailTextures(G, variant) {
    const size = 256;
    const dataCanvas = document.createElement('canvas');
    const heightCanvas = document.createElement('canvas');
    dataCanvas.width = heightCanvas.width = size;
    dataCanvas.height = heightCanvas.height = size;
    const dCtx = dataCanvas.getContext('2d');
    const hCtx = heightCanvas.getContext('2d');
    const dImg = dCtx.createImageData(size, size);
    const hImg = hCtx.createImageData(size, size);
    const dd = dImg.data;
    const hd = hImg.data;
    const isMarble = variant === 'marble';
    const isFeatured = variant === 'featured';
    const seedBase = isMarble ? 31 : isFeatured ? 73 : 11;

    for (let y = 0; y < size; y += 1) {
      const v = y / size;
      for (let x = 0; x < size; x += 1) {
        const u = x / size;
        const o1 = periodicNoise(u, v, 8, seedBase) - 0.5;
        const o2 = periodicNoise(u, v, 16, seedBase + 5) - 0.5;
        const o3 = periodicNoise(u, v, 32, seedBase + 13) - 0.5;
        const o4 = periodicNoise(u, v, 64, seedBase + 23) - 0.5;
        const o5 = periodicNoise(u, v, 128, seedBase + 41) - 0.5;
        const pitRaw = periodicNoise(u, v, 48, seedBase + 59);
        const pit = pitRaw < 0.16 ? (pitRaw - 0.16) * 2.4 : 0;

        let grain;
        let microH;
        let roughMod;
        if (isMarble) {
          const vein = Math.sin((u * 4 + v * 2 + o1 * 1.4 + o2 * 0.6) * Math.PI * 2);
          const veinMask = Math.pow(Math.max(0, 1 - Math.abs(vein) * 5.5), 2);
          grain = o1 * 0.24 + o2 * 0.18 + o3 * 0.16 + o4 * 0.14 + o5 * 0.12 + veinMask * 0.18;
          microH = o2 * 0.22 + o3 * 0.28 + o4 * 0.28 + o5 * 0.22 + pit * 0.2;
          roughMod = o1 * 0.25 + o3 * 0.25 + o4 * 0.25 - veinMask * 0.2;
        } else if (isFeatured) {
          const sparkle = periodicNoise(u, v, 96, seedBase + 71) > 0.86 ? 0.18 : 0;
          grain = o1 * 0.28 + o2 * 0.26 + o3 * 0.24 + o4 * 0.22 + o5 * 0.18 + pit * 0.35 + sparkle;
          microH = o1 * 0.18 + o2 * 0.28 + o3 * 0.32 + o4 * 0.3 + o5 * 0.24 + pit * 0.45;
          roughMod = o2 * 0.3 + o3 * 0.28 + o4 * 0.25 - sparkle * 0.8;
        } else {
          grain = o1 * 0.3 + o2 * 0.32 + o3 * 0.3 + o4 * 0.28 + o5 * 0.22 + pit * 0.55;
          microH = o1 * 0.16 + o2 * 0.28 + o3 * 0.36 + o4 * 0.34 + o5 * 0.26 + pit * 0.65;
          roughMod = o2 * 0.34 + o3 * 0.3 + o4 * 0.28 - pit * 0.35;
        }

        const rVal = clamp(Math.round(128 + grain * 135), 24, 232);
        const gVal = clamp(Math.round(128 + roughMod * 125), 24, 232);
        const hVal = clamp(Math.round(128 + microH * 140), 16, 240);
        const idx = (y * size + x) * 4;
        dd[idx] = rVal;
        dd[idx + 1] = gVal;
        dd[idx + 2] = hVal;
        dd[idx + 3] = 255;
        hd[idx] = hVal;
        hd[idx + 1] = hVal;
        hd[idx + 2] = hVal;
        hd[idx + 3] = 255;
      }
    }

    dCtx.putImageData(dImg, 0, 0);
    hCtx.putImageData(hImg, 0, 0);

    const map = new THREE.CanvasTexture(dataCanvas);
    map.colorSpace = THREE.NoColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.needsUpdate = true;
    const normalMap = G.createNormalMapFromCanvas(heightCanvas, isMarble ? 1.5 : isFeatured ? 1.9 : 2.35);
    return { map, normalMap };
  }

  function createMarbleTextures(G) {
    const size = 2048;
    const scale = size / 1024;
    const aC = document.createElement('canvas');
    const bC = document.createElement('canvas');
    const rC = document.createElement('canvas');
    aC.width = bC.width = rC.width = size;
    aC.height = bC.height = rC.height = size;
    const aCtx = aC.getContext('2d');
    const bCtx = bC.getContext('2d');
    const rCtx = rC.getContext('2d');
    const half = size * 0.5;

    const grad = aCtx.createRadialGradient(half, half, 30 * scale, half, half, half);
    grad.addColorStop(0, '#3e4d6c');
    grad.addColorStop(0.55, '#2d3955');
    grad.addColorStop(1, '#1e273e');
    aCtx.fillStyle = grad;
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#383838';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#929292';
    rCtx.fillRect(0, 0, size, size);

    const rings = [78, 174, 276, 384, 488];
    bCtx.beginPath();
    bCtx.arc(half, half, 75 * scale, 0, Math.PI * 2);
    bCtx.fillStyle = '#c8c8c8';
    bCtx.fill();

    for (let ri = 0; ri < rings.length - 1; ri += 1) {
      const r0 = rings[ri] * scale;
      const r1 = rings[ri + 1] * scale;
      const segs = ri === 0 ? 12 : 24;
      for (let s = 0; s < segs; s += 1) {
        const a0 = (s / segs) * Math.PI * 2;
        const a1 = ((s + 1) / segs) * Math.PI * 2;
        const v = seededHash(ri * 89 + s * 17);
        const d = Math.round((v - 0.5) * 18);

        aCtx.beginPath();
        aCtx.arc(half, half, r1 - 2.2 * scale, a0 + 0.0038, a1 - 0.0038);
        aCtx.arc(half, half, r0 + 2.2 * scale, a1 - 0.0038, a0 + 0.0038, true);
        aCtx.closePath();
        aCtx.fillStyle = `rgb(${50 + d},${63 + d},${90 + d})`;
        aCtx.fill();

        const bv = 172 + Math.round((v - 0.5) * 24);
        bCtx.beginPath();
        bCtx.arc(half, half, r1 - 2.4 * scale, a0 + 0.0042, a1 - 0.0042);
        bCtx.arc(half, half, r0 + 2.4 * scale, a1 - 0.0042, a0 + 0.0042, true);
        bCtx.closePath();
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fill();

        const rv = 76 + Math.round((v - 0.5) * 32);
        rCtx.beginPath();
        rCtx.arc(half, half, r1 - 2.2 * scale, a0 + 0.0038, a1 - 0.0038);
        rCtx.arc(half, half, r0 + 2.2 * scale, a1 - 0.0038, a0 + 0.0038, true);
        rCtx.closePath();
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fill();
      }
    }

    for (let i = 0; i < 56; i += 1) {
      aCtx.beginPath();
      let x = seededHash(i * 19.3) * size;
      let y = seededHash(i * 41.7) * size;
      aCtx.moveTo(x, y);
      for (let step = 0; step < 8; step += 1) {
        x += (seededHash(i * 13 + step * 7.1) - 0.5) * 90 * scale;
        y += (seededHash(i * 23 + step * 11.9) - 0.5) * 90 * scale;
        aCtx.lineTo(x, y);
      }
      aCtx.strokeStyle = i % 3 === 0 ? 'rgba(175,215,255,0.10)' : 'rgba(222,198,158,0.08)';
      aCtx.lineWidth = 1.4 * scale;
      aCtx.stroke();
    }

    for (let i = 0; i < rings.length; i += 1) {
      const rad = rings[i] * scale;
      aCtx.beginPath();
      aCtx.arc(half, half, rad, 0, Math.PI * 2);
      aCtx.strokeStyle = i % 2 === 0 ? 'rgba(222,188,128,0.74)' : 'rgba(116,230,255,0.48)';
      aCtx.lineWidth = (i === 0 || i === 3 ? 4 : 2.5) * scale;
      aCtx.stroke();

      rCtx.beginPath();
      rCtx.arc(half, half, rad, 0, Math.PI * 2);
      rCtx.strokeStyle = '#282828';
      rCtx.lineWidth = 5 * scale;
      rCtx.stroke();

      bCtx.beginPath();
      bCtx.arc(half, half, rad, 0, Math.PI * 2);
      bCtx.strokeStyle = '#cccccc';
      bCtx.lineWidth = 3.2 * scale;
      bCtx.stroke();
    }

    const spokeAngles = [
      -Math.PI * 0.5,
      -Math.PI * 0.75,
      -Math.PI * 0.25,
      Math.PI * 0.5,
      -Math.PI * 0.5 - THREE.MathUtils.degToRad(100),
      THREE.MathUtils.degToRad(30)
    ];
    for (let i = 0; i < spokeAngles.length; i += 1) {
      const a = spokeAngles[i];
      aCtx.beginPath();
      aCtx.moveTo(half + Math.cos(a) * 78 * scale, half + Math.sin(a) * 78 * scale);
      aCtx.lineTo(half + Math.cos(a) * 488 * scale, half + Math.sin(a) * 488 * scale);
      aCtx.strokeStyle = 'rgba(130,235,255,0.48)';
      aCtx.lineWidth = 3.2 * scale;
      aCtx.stroke();

      aCtx.beginPath();
      aCtx.moveTo(half + Math.cos(a) * 78 * scale, half + Math.sin(a) * 78 * scale);
      aCtx.lineTo(half + Math.cos(a) * 488 * scale, half + Math.sin(a) * 488 * scale);
      aCtx.strokeStyle = 'rgba(222,188,126,0.7)';
      aCtx.lineWidth = 1.4 * scale;
      aCtx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(half + Math.cos(a) * 78 * scale, half + Math.sin(a) * 78 * scale);
      bCtx.lineTo(half + Math.cos(a) * 488 * scale, half + Math.sin(a) * 488 * scale);
      bCtx.strokeStyle = '#c8c8c8';
      bCtx.lineWidth = 2.6 * scale;
      bCtx.stroke();
    }

    const map = new THREE.CanvasTexture(aC);
    map.colorSpace = THREE.SRGBColorSpace;
    const normalMap = G.createNormalMapFromCanvas(bC, 1.8);
    const heightMap = makeHeightTexture(bC, true);
    const roughnessMap = new THREE.CanvasTexture(rC);
    return { map, normalMap, heightMap, roughnessMap };
  }

  function createTravertineTextures(G) {
    const size = 512;
    const aC = document.createElement('canvas');
    const bC = document.createElement('canvas');
    aC.width = bC.width = size;
    aC.height = bC.height = size;
    const aCtx = aC.getContext('2d');
    const bCtx = bC.getContext('2d');

    aCtx.fillStyle = '#c9b79e';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#707070';
    bCtx.fillRect(0, 0, size, size);

    const rows = 8;
    const rowH = size / rows;
    for (let r = 0; r < rows; r += 1) {
      const cols = 4;
      const colW = size / cols;
      const offset = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c += 1) {
        const x = c * colW + offset;
        const y = r * rowH;
        const v = seededHash(r * 31 + c * 17 + 7);
        const shift = Math.round((v - 0.5) * 18);
        aCtx.fillStyle = `rgb(${202 + shift},${184 + shift},${158 + shift})`;
        aCtx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

        const bv = 152 + Math.round((v - 0.5) * 26);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
      }
      aCtx.fillStyle = 'rgba(72,58,46,0.42)';
      aCtx.fillRect(0, r * rowH, size, 2);
      bCtx.fillStyle = '#282828';
      bCtx.fillRect(0, r * rowH, size, 3);
    }

    for (let i = 0; i < 2400; i += 1) {
      const x = seededHash(i * 4.3) * size;
      const y = seededHash(i * 8.9) * size;
      const w = 2 + seededHash(i * 6.7) * 10;
      const h = 1 + seededHash(i * 2.9) * 2;
      aCtx.fillStyle = seededHash(i * 15.1) > 0.5 ? 'rgba(255,246,232,0.08)' : 'rgba(96,78,60,0.08)';
      aCtx.fillRect(x, y, w, h);
    }

    const map = new THREE.CanvasTexture(aC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    const normalMap = G.createNormalMapFromCanvas(bC, 2.2);
    return { map, normalMap };
  }

  function createFlutedTextures(G, darkRgb, lightRgb) {
    const size = 512;
    const aC = document.createElement('canvas');
    const bC = document.createElement('canvas');
    aC.width = bC.width = size;
    aC.height = bC.height = size;
    const aCtx = aC.getContext('2d');
    const bCtx = bC.getContext('2d');

    const flutes = 16;
    const fw = size / flutes;
    for (let i = 0; i < flutes; i += 1) {
      const x = i * fw;
      const g = aCtx.createLinearGradient(x, 0, x + fw, 0);
      g.addColorStop(0, darkRgb);
      g.addColorStop(0.5, lightRgb);
      g.addColorStop(1, darkRgb);
      aCtx.fillStyle = g;
      aCtx.fillRect(x, 0, fw, size);

      const bg = bCtx.createLinearGradient(x, 0, x + fw, 0);
      bg.addColorStop(0, '#363636');
      bg.addColorStop(0.5, '#e2e2e2');
      bg.addColorStop(1, '#363636');
      bCtx.fillStyle = bg;
      bCtx.fillRect(x, 0, fw, size);
    }

    for (let r = 1; r < 5; r += 1) {
      const y = (r / 5) * size;
      aCtx.fillStyle = 'rgba(24,20,26,0.28)';
      aCtx.fillRect(0, y, size, 2.5);
      bCtx.fillStyle = '#202020';
      bCtx.fillRect(0, y, size, 3);
    }

    const map = new THREE.CanvasTexture(aC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    const normalMap = G.createNormalMapFromCanvas(bC, 2.4);
    return { map, normalMap };
  }

  function createWoodTextures(G) {
    const size = 512;
    const aC = document.createElement('canvas');
    const bC = document.createElement('canvas');
    aC.width = bC.width = size;
    aC.height = bC.height = size;
    const aCtx = aC.getContext('2d');
    const bCtx = bC.getContext('2d');

    aCtx.fillStyle = '#6f482e';
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    const slats = 8;
    const sh = size / slats;
    for (let s = 0; s < slats; s += 1) {
      const y = s * sh;
      const v = seededHash(s * 41 + 3);
      const shift = Math.round((v - 0.5) * 18);
      aCtx.fillStyle = `rgb(${112 + shift},${72 + shift},${46 + shift})`;
      aCtx.fillRect(0, y + 2, size, sh - 4);

      const bv = 148 + Math.round((v - 0.5) * 20);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(0, y + 2, size, sh - 4);
      bCtx.fillStyle = '#262626';
      bCtx.fillRect(0, y, size, 2);

      for (let g = 0; g < 18; g += 1) {
        const gy = y + 4 + seededHash(s * 97 + g * 13) * (sh - 8);
        aCtx.fillStyle = g % 2 === 0 ? 'rgba(46,26,14,0.16)' : 'rgba(182,130,88,0.12)';
        aCtx.fillRect(0, gy, size, 1.8);
      }
    }

    const map = new THREE.CanvasTexture(aC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    const normalMap = G.createNormalMapFromCanvas(bC, 2.0);
    return { map, normalMap };
  }

  function createFeaturedFloorTextures(G) {
    const size = 2048;
    const scale = size / 1024;
    const aC = document.createElement('canvas');
    const bC = document.createElement('canvas');
    const rC = document.createElement('canvas');
    aC.width = bC.width = rC.width = size;
    aC.height = bC.height = rC.height = size;
    const aCtx = aC.getContext('2d');
    const bCtx = bC.getContext('2d');
    const rCtx = rC.getContext('2d');
    const half = size * 0.5;

    const grad = aCtx.createRadialGradient(half, half, 26 * scale, half, half, half);
    grad.addColorStop(0, '#463d47');
    grad.addColorStop(0.52, '#312c38');
    grad.addColorStop(1, '#211e2a');
    aCtx.fillStyle = grad;
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#2e2e2e';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#969696';
    rCtx.fillRect(0, 0, size, size);

    const rings = [74, 168, 272, 382, 488];
    bCtx.beginPath();
    bCtx.arc(half, half, 71 * scale, 0, Math.PI * 2);
    bCtx.fillStyle = '#c8c8c8';
    bCtx.fill();

    for (let ri = 0; ri < rings.length - 1; ri += 1) {
      const r0 = rings[ri] * scale;
      const r1 = rings[ri + 1] * scale;
      const segs = ri === 0 ? 12 : 24;
      for (let s = 0; s < segs; s += 1) {
        const a0 = (s / segs) * Math.PI * 2;
        const a1 = ((s + 1) / segs) * Math.PI * 2;
        const v = seededHash(ri * 107 + s * 23 + 5);
        const w = seededHash(ri * 41 + s * 67 + 9);
        const d = Math.round((v - 0.5) * 20);
        const warmShift = Math.round((w - 0.5) * 14);

        aCtx.beginPath();
        aCtx.arc(half, half, r1 - 2.0 * scale, a0 + 0.0036, a1 - 0.0036);
        aCtx.arc(half, half, r0 + 2.0 * scale, a1 - 0.0036, a0 + 0.0036, true);
        aCtx.closePath();
        aCtx.fillStyle = `rgb(${clamp(62 + d + warmShift, 24, 140)},${clamp(56 + d + Math.round(warmShift * 0.4), 22, 130)},${clamp(70 + d - Math.round(warmShift * 0.4), 28, 145)})`;
        aCtx.fill();

        const bv = 172 + Math.round((v - 0.5) * 24);
        bCtx.beginPath();
        bCtx.arc(half, half, r1 - 2.2 * scale, a0 + 0.004, a1 - 0.004);
        bCtx.arc(half, half, r0 + 2.2 * scale, a1 - 0.004, a0 + 0.004, true);
        bCtx.closePath();
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fill();

        const rv = 84 + Math.round((v - 0.5) * 34);
        rCtx.beginPath();
        rCtx.arc(half, half, r1 - 2.0 * scale, a0 + 0.0036, a1 - 0.0036);
        rCtx.arc(half, half, r0 + 2.0 * scale, a1 - 0.0036, a0 + 0.0036, true);
        rCtx.closePath();
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fill();
      }
    }

    for (let i = 0; i < 64; i += 1) {
      aCtx.beginPath();
      let x = seededHash(i * 23.7 + 1) * size;
      let y = seededHash(i * 47.3 + 2) * size;
      aCtx.moveTo(x, y);
      for (let step = 0; step < 8; step += 1) {
        x += (seededHash(i * 17 + step * 9.3) - 0.5) * 86 * scale;
        y += (seededHash(i * 29 + step * 13.1) - 0.5) * 86 * scale;
        aCtx.lineTo(x, y);
      }
      aCtx.strokeStyle = i % 3 === 0 ? 'rgba(110,245,190,0.08)' : 'rgba(240,198,130,0.09)';
      aCtx.lineWidth = 1.4 * scale;
      aCtx.stroke();
    }

    for (let i = 0; i < rings.length; i += 1) {
      const rad = rings[i] * scale;
      aCtx.beginPath();
      aCtx.arc(half, half, rad, 0, Math.PI * 2);
      aCtx.strokeStyle = i % 2 === 0 ? 'rgba(232,190,118,0.80)' : 'rgba(92,238,180,0.48)';
      aCtx.lineWidth = (i === 0 || i === 3 ? 4.2 : 2.6) * scale;
      aCtx.stroke();

      rCtx.beginPath();
      rCtx.arc(half, half, rad, 0, Math.PI * 2);
      rCtx.strokeStyle = '#2c2c2c';
      rCtx.lineWidth = 5 * scale;
      rCtx.stroke();

      bCtx.beginPath();
      bCtx.arc(half, half, rad, 0, Math.PI * 2);
      bCtx.strokeStyle = '#cecece';
      bCtx.lineWidth = 3.2 * scale;
      bCtx.stroke();
    }

    const spokeAngles = [
      0,
      Math.PI,
      THREE.MathUtils.degToRad(-20),
      THREE.MathUtils.degToRad(20),
      THREE.MathUtils.degToRad(-52),
      THREE.MathUtils.degToRad(52)
    ];
    for (let i = 0; i < spokeAngles.length; i += 1) {
      const a = spokeAngles[i];
      aCtx.beginPath();
      aCtx.moveTo(half + Math.cos(a) * 74 * scale, half + Math.sin(a) * 74 * scale);
      aCtx.lineTo(half + Math.cos(a) * 488 * scale, half + Math.sin(a) * 488 * scale);
      aCtx.strokeStyle = 'rgba(92,238,180,0.44)';
      aCtx.lineWidth = 3.2 * scale;
      aCtx.stroke();

      aCtx.beginPath();
      aCtx.moveTo(half + Math.cos(a) * 74 * scale, half + Math.sin(a) * 74 * scale);
      aCtx.lineTo(half + Math.cos(a) * 488 * scale, half + Math.sin(a) * 488 * scale);
      aCtx.strokeStyle = 'rgba(232,190,118,0.74)';
      aCtx.lineWidth = 1.5 * scale;
      aCtx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(half + Math.cos(a) * 74 * scale, half + Math.sin(a) * 74 * scale);
      bCtx.lineTo(half + Math.cos(a) * 488 * scale, half + Math.sin(a) * 488 * scale);
      bCtx.strokeStyle = '#c8c8c8';
      bCtx.lineWidth = 2.6 * scale;
      bCtx.stroke();
    }

    for (let k = 0; k < 8; k += 1) {
      const a = (k / 8) * Math.PI * 2;
      const tipR = (k % 2 === 0 ? 156 : 122) * scale;
      aCtx.beginPath();
      aCtx.moveTo(half + Math.cos(a - 0.16) * 74 * scale, half + Math.sin(a - 0.16) * 74 * scale);
      aCtx.lineTo(half + Math.cos(a) * tipR, half + Math.sin(a) * tipR);
      aCtx.lineTo(half + Math.cos(a + 0.16) * 74 * scale, half + Math.sin(a + 0.16) * 74 * scale);
      aCtx.closePath();
      aCtx.fillStyle = k % 2 === 0 ? 'rgba(232,190,118,0.28)' : 'rgba(92,238,180,0.18)';
      aCtx.fill();
    }

    const map = new THREE.CanvasTexture(aC);
    map.colorSpace = THREE.SRGBColorSpace;
    const normalMap = G.createNormalMapFromCanvas(bC, 2.2);
    const heightMap = makeHeightTexture(bC, true);
    const roughnessMap = new THREE.CanvasTexture(rC);
    return { map, normalMap, heightMap, roughnessMap };
  }

  function createThresholdTexture(G, accentRgba) {
    const w = 1024;
    const h = 256;
    const aC = document.createElement('canvas');
    const bC = document.createElement('canvas');
    aC.width = bC.width = w;
    aC.height = bC.height = h;
    const aCtx = aC.getContext('2d');
    const bCtx = bC.getContext('2d');

    const grad = aCtx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#2a3652');
    grad.addColorStop(0.5, '#3e4252');
    grad.addColorStop(1, '#5d5248');
    aCtx.fillStyle = grad;
    aCtx.fillRect(0, 0, w, h);
    bCtx.fillStyle = '#a0a0a0';
    bCtx.fillRect(0, 0, w, h);

    const cols = 12;
    const cw = w / cols;
    for (let c = 0; c < cols; c += 1) {
      const v = seededHash(c * 37 + 9);
      aCtx.fillStyle = v > 0.5 ? 'rgba(240,224,200,0.06)' : 'rgba(14,18,32,0.08)';
      aCtx.fillRect(c * cw + 3, 18, cw - 6, h - 36);
      aCtx.strokeStyle = 'rgba(20,22,34,0.42)';
      aCtx.lineWidth = 2;
      aCtx.strokeRect(c * cw, 16, cw, h - 32);

      const bv = 165 + Math.round((v - 0.5) * 26);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(c * cw + 3, 18, cw - 6, h - 36);
      bCtx.strokeStyle = '#282828';
      bCtx.lineWidth = 4;
      bCtx.strokeRect(c * cw, 16, cw, h - 32);
    }

    aCtx.fillStyle = '#d4ae6a';
    aCtx.fillRect(0, 8, w, 8);
    aCtx.fillRect(0, h - 16, w, 8);
    aCtx.fillStyle = accentRgba || 'rgba(110,232,255,0.45)';
    aCtx.fillRect(0, 20, w, 3);
    aCtx.fillRect(0, h - 23, w, 3);

    bCtx.fillStyle = '#c8c8c8';
    bCtx.fillRect(0, 8, w, 8);
    bCtx.fillRect(0, h - 16, w, 8);

    const map = new THREE.CanvasTexture(aC);
    map.colorSpace = THREE.SRGBColorSpace;
    const normalMap = G.createNormalMapFromCanvas(bC, 2.0);
    const heightMap = makeHeightTexture(bC, true);
    return { map, normalMap, heightMap };
  }

  function createArchSignTexture(text, accentHex) {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 384;
    const ctx = c.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 0, 384);
    bg.addColorStop(0, '#10182b');
    bg.addColorStop(0.5, '#0b1222');
    bg.addColorStop(1, '#121c32');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 2048, 384);

    ctx.strokeStyle = '#cca668';
    ctx.lineWidth = 8;
    ctx.strokeRect(16, 16, 2016, 352);

    ctx.strokeStyle = 'rgba(130, 224, 255, 0.34)';
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 32, 1984, 320);

    const accent = ctx.createLinearGradient(300, 0, 1748, 0);
    accent.addColorStop(0, 'rgba(204,166,104,0)');
    accent.addColorStop(0.25, '#d6b06e');
    accent.addColorStop(0.5, accentHex);
    accent.addColorStop(0.75, '#d6b06e');
    accent.addColorStop(1, 'rgba(204,166,104,0)');
    ctx.fillStyle = accent;
    ctx.fillRect(300, 310, 1448, 5);

    ctx.fillStyle = '#f8f4ec';
    const fontPx = text.length > 22 ? 104 : 132;
    ctx.font = `700 ${fontPx}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = accentHex;
    ctx.shadowBlur = 22;
    ctx.fillText(text, 1024, 182);
    ctx.shadowBlur = 0;

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createMirrorLabelTexture() {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 176;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#0d1528';
    ctx.fillRect(0, 0, 768, 176);
    ctx.strokeStyle = '#cca668';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, 752, 160);
    ctx.strokeStyle = 'rgba(126, 244, 255, 0.38)';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 732, 140);

    ctx.fillStyle = '#f2f7ff';
    ctx.font = '700 50px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('M I R R O R', 384, 90);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createNicheRecessTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 768;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 768);
    grad.addColorStop(0, '#13203a');
    grad.addColorStop(0.45, '#192a4b');
    grad.addColorStop(1, '#0e172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 768);

    const halo = ctx.createRadialGradient(256, 360, 20, 256, 360, 240);
    halo.addColorStop(0, 'rgba(120, 218, 255, 0.24)');
    halo.addColorStop(0.55, 'rgba(218, 178, 114, 0.10)');
    halo.addColorStop(1, 'rgba(12, 20, 36, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 512, 768);

    ctx.strokeStyle = 'rgba(212, 174, 106, 0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(256, 340, 145, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(256, 340, 96, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(126, 232, 255, 0.18)';
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createMaterialLibrary(G, ctrl) {
    const travTex = createTravertineTextures(G);
    const warmFlute = createFlutedTextures(G, '#9f8b73', '#d4c3aa');
    const coolFlute = createFlutedTextures(G, '#26324d', '#495c84');
    const woodTex = createWoodTextures(G);

    const nicheTex = createNicheRecessTexture();
    ctrl.registerTexture(nicheTex);

    return {
      travertine: ctrl.createMaterial({
        map: travTex.map,
        normalMap: travTex.normalMap,
        normalScale: new THREE.Vector2(0.8, 0.8),
        roughness: 0.72,
        metalness: 0.06,
        clearcoat: 0.16,
        clearcoatRoughness: 0.46
      }),
      travertineDark: ctrl.createMaterial({
        color: '#8f7d69',
        map: travTex.map,
        normalMap: travTex.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.78,
        metalness: 0.08,
        clearcoat: 0.12,
        clearcoatRoughness: 0.54
      }),
      warmColumn: ctrl.createMaterial({
        map: warmFlute.map,
        normalMap: warmFlute.normalMap,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughness: 0.62,
        metalness: 0.1,
        clearcoat: 0.18,
        clearcoatRoughness: 0.4
      }),
      coolColumn: ctrl.createMaterial({
        map: coolFlute.map,
        normalMap: coolFlute.normalMap,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughness: 0.44,
        metalness: 0.26,
        clearcoat: 0.32,
        clearcoatRoughness: 0.24
      }),
      twilightStone: ctrl.createMaterial({
        color: '#324062',
        roughness: 0.5,
        metalness: 0.26,
        clearcoat: 0.2,
        clearcoatRoughness: 0.36
      }),
      twilightSlate: ctrl.createMaterial({
        color: '#1b253d',
        roughness: 0.4,
        metalness: 0.34,
        clearcoat: 0.32,
        clearcoatRoughness: 0.24
      }),
      brass: ctrl.createMaterial({
        color: '#d8b26e',
        roughness: 0.24,
        metalness: 0.88,
        anisotropy: 0.45,
        clearcoat: 0.3,
        clearcoatRoughness: 0.22,
        envMapIntensity: 1.35
      }),
      armillaryBrass: ctrl.createMaterial({
        color: '#e2bc76',
        roughness: 0.2,
        metalness: 0.9,
        anisotropy: 0.5,
        clearcoat: 0.36,
        clearcoatRoughness: 0.18,
        iridescence: 0.15,
        iridescenceIOR: 1.45,
        envMapIntensity: 1.45
      }),
      bronze: ctrl.createMaterial({
        color: '#7a5d3f',
        roughness: 0.32,
        metalness: 0.82,
        anisotropy: 0.36,
        clearcoat: 0.22,
        clearcoatRoughness: 0.28,
        envMapIntensity: 1.25
      }),
      iron: ctrl.createMaterial({
        color: '#252a36',
        roughness: 0.42,
        metalness: 0.8,
        anisotropy: 0.24,
        envMapIntensity: 1.15
      }),
      wood: ctrl.createMaterial({
        map: woodTex.map,
        normalMap: woodTex.normalMap,
        normalScale: new THREE.Vector2(0.8, 0.8),
        roughness: 0.62,
        metalness: 0.04,
        clearcoat: 0.32,
        clearcoatRoughness: 0.36
      }),
      soil: ctrl.createMaterial({
        color: '#2d221c',
        roughness: 0.96,
        metalness: 0.0
      }),
      cypress: ctrl.createMaterial({
        color: '#2c5442',
        roughness: 0.82,
        metalness: 0.02,
        sheen: 0.45,
        sheenColor: '#7ea876',
        sheenRoughness: 0.72
      }),
      olive: ctrl.createMaterial({
        color: '#4f6e52',
        roughness: 0.8,
        metalness: 0.02,
        sheen: 0.45,
        sheenColor: '#8eb884',
        sheenRoughness: 0.72
      }),
      bark: ctrl.createMaterial({
        color: '#513c2d',
        roughness: 0.9,
        metalness: 0.02
      }),
      blossomWarm: ctrl.createMaterial({
        color: '#ffbf86',
        emissive: '#ff8a4c',
        emissiveIntensity: 0.72,
        roughness: 0.5
      }),
      lanternAmber: ctrl.createMaterial({
        color: '#fff2d0',
        emissive: '#ffba5c',
        emissiveIntensity: 1.95,
        roughness: 0.18
      }),
      lanternCyan: ctrl.createMaterial({
        color: '#dffaff',
        emissive: '#5ce6ff',
        emissiveIntensity: 1.85,
        roughness: 0.18
      }),
      portalJewel: new THREE.MeshBasicMaterial({
        color: '#ffffff',
        toneMapped: false
      }),
      nicheRecess: new THREE.MeshBasicMaterial({
        map: nicheTex,
        side: THREE.DoubleSide,
        toneMapped: false
      }),
      distantLamp: new THREE.MeshBasicMaterial({ color: '#ffd088', toneMapped: false }),
      distantWindow: new THREE.MeshBasicMaterial({ color: '#ffbe6e', toneMapped: false }),
      warmGlowSprite: createGlowSpriteTexture('rgba(255,232,175,0.92)', 'rgba(255,176,84,0.34)'),
      cyanGlowSprite: createGlowSpriteTexture('rgba(210,252,255,0.88)', 'rgba(92,226,255,0.30)')
    };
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

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(vec3(i, 1.0));
          float b = hash(vec3(i + vec2(1.0, 0.0), 1.0));
          float c = hash(vec3(i + vec2(0.0, 1.0), 1.0));
          float d = hash(vec3(i + vec2(1.0, 1.0), 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, -1.0, 1.0);

          vec3 zenith = vec3(0.032, 0.056, 0.148);
          vec3 mid = vec3(0.108, 0.168, 0.335);
          vec3 duskBand = vec3(0.36, 0.28, 0.42);
          vec3 coral = vec3(0.92, 0.52, 0.36);
          vec3 amber = vec3(1.0, 0.72, 0.42);
          vec3 valley = vec3(0.045, 0.055, 0.11);

          vec3 col = mix(duskBand, mid, smoothstep(0.0, 0.26, max(h, 0.0)));
          col = mix(col, zenith, smoothstep(0.22, 0.84, max(h, 0.0)));
          col = mix(col, valley, smoothstep(0.0, -0.28, h));

          vec3 sunDir = normalize(vec3(-0.72, 0.08, 0.68));
          float sunDot = max(dot(d, sunDir), 0.0);
          float horizonGlow = exp(-abs(h - 0.025) * 9.5);
          col += coral * horizonGlow * (0.34 + 0.56 * pow(sunDot, 2.2));
          col += amber * exp(-abs(h - 0.01) * 18.0) * pow(sunDot, 4.5) * 0.65;

          float northGlow = max(dot(d, normalize(vec3(0.0, 0.12, -1.0))), 0.0);
          col += vec3(0.08, 0.32, 0.48) * exp(-abs(h - 0.08) * 7.5) * pow(northGlow, 2.0) * 0.35;

          if (h > 0.02 && h < 0.62) {
            vec2 uv = d.xz / (h + 0.24) * 1.45 + vec2(time * 0.008, -time * 0.005);
            float n = noise2(uv * 2.2) * 0.6 + noise2(uv * 4.8 + 4.3) * 0.4;
            float wisp = smoothstep(0.54, 0.82, n) * smoothstep(0.02, 0.14, h) * (1.0 - smoothstep(0.32, 0.62, h));
            vec3 cloudTint = mix(vec3(0.32, 0.36, 0.58), vec3(0.95, 0.64, 0.48), pow(sunDot, 1.8));
            col = mix(col, cloudTint, wisp * 0.32);
          }

          if (h > 0.07) {
            vec3 sp = d * 90.0;
            vec3 cell = floor(sp);
            vec3 local = fract(sp) - 0.5;
            float s = hash(cell);
            if (s > 0.974) {
              float dist = length(local);
              float star = smoothstep(0.18, 0.015, dist);
              float twinkle = 0.64 + 0.36 * sin(time * 2.2 + s * 83.0);
              vec3 tint = mix(vec3(0.78, 0.92, 1.0), vec3(1.0, 0.86, 0.70), fract(s * 37.3));
              col += tint * star * smoothstep(0.07, 0.36, h) * twinkle * 1.1;
            }
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(122, 48, 32), mat);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    return { mesh, mat };
  }

  function createDistantHorizon(mats, geos, batcher) {
    const group = new THREE.Group();
    const horizonEntries = [];

    function buildRidgeGeo(radius, baseY, amp, freqA, freqB, seed) {
      const segs = 128;
      const geo = new THREE.CylinderGeometry(radius, radius, 1, segs, 1, true);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        if (y > 0) {
          const ang = Math.atan2(z, x);
          const h =
            baseY +
            Math.sin(ang * freqA + seed) * amp * 0.55 +
            Math.cos(ang * freqB - seed * 1.7) * amp * 0.32 +
            Math.sin(ang * (freqA + freqB) + seed * 0.5) * amp * 0.18;
          pos.setY(i, h);
        } else {
          pos.setY(i, -18);
        }
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      return geo;
    }

    const farRidge = buildRidgeGeo(84, 5.4, 5.8, 3, 7, 1.2);
    const nearRidge = buildRidgeGeo(68, 1.6, 3.6, 5, 11, 2.7);
    horizonEntries.push({ geometry: farRidge, matrix: null, color: '#1b2038', owned: true });
    horizonEntries.push({ geometry: nearRidge, matrix: null, color: '#14192d', owned: true });

    function addHorizonBox(x, y, z, ry, sx, sy, sz, color) {
      const m = composeLocalMatrix(x, y, z, 0, ry, 0, sx, sy, sz, new THREE.Matrix4());
      horizonEntries.push({ geometry: geos.unitBox, matrix: m, color });
    }

    function addViaductArc(startDeg, endDeg, radius, deckY, piers) {
      const step = (endDeg - startDeg) / piers;
      for (let i = 0; i <= piers; i += 1) {
        const deg = startDeg + i * step;
        const a = THREE.MathUtils.degToRad(deg);
        const px = Math.sin(a) * radius;
        const pz = -Math.cos(a) * radius - 6.0;

        addHorizonBox(px, deckY - 7.0, pz, -a, 1.15, 14.0, 1.4, '#212742');

        if (i < piers) {
          const midDeg = deg + step * 0.5;
          const ma = THREE.MathUtils.degToRad(midDeg);
          const mx = Math.sin(ma) * radius;
          const mz = -Math.cos(ma) * radius - 6.0;
          const chord = 2 * radius * Math.sin(THREE.MathUtils.degToRad(step * 0.5));

          addHorizonBox(mx, deckY + 0.2, mz, -ma, chord + 0.5, 1.05, 1.55, '#212742');
          const ar = chord * 0.44;
          const archM = composeLocalMatrix(mx, deckY - 1.9, mz, 0, -ma, 0, ar, ar, ar * 0.72, new THREE.Matrix4());
          horizonEntries.push({ geometry: geos.viaductArch, matrix: archM, color: '#212742' });

          if (i % 2 === 0) {
            batcher.add(geos.unitSphere, mats.distantLamp, mx, deckY + 1.05, mz, 0, 0, 0, 0.18, 0.18, 0.18, NO_SHADOW);
          }
        }
      }
    }

    addViaductArc(-122, -52, 58, 1.6, 11);
    addViaductArc(52, 124, 62, 2.2, 11);

    const villageAngles = [132, 144, 156, -134, -148, -162, 34, -36];
    for (let vi = 0; vi < villageAngles.length; vi += 1) {
      const baseDeg = villageAngles[vi];
      for (let b = 0; b < 5; b += 1) {
        const deg = baseDeg + (b - 2) * 2.2;
        const rad = 54 + seededHash(vi * 19 + b * 7) * 9;
        const a = THREE.MathUtils.degToRad(deg);
        const bx = Math.sin(a) * rad;
        const bz = -Math.cos(a) * rad - 4.0;
        const bw = 2.0 + seededHash(vi * 31 + b * 11) * 2.2;
        const bh = 2.2 + seededHash(vi * 13 + b * 23) * 3.8;
        const by = -2.4 + bh * 0.5 + seededHash(vi * 5 + b * 17) * 1.8;

        const houseMat = makeParentMatrix(bx, by, bz, -a);
        const bodyM = new THREE.Matrix4().multiplyMatrices(
          houseMat,
          composeLocalMatrix(0, 0, 0, 0, 0, 0, bw, bh, bw * 0.85, tmpLocal)
        );
        horizonEntries.push({ geometry: geos.unitBox, matrix: bodyM, color: '#1b223a' });

        const roofH = b === 2 && vi % 2 === 0 ? 2.0 : 1.15;
        const roofM = new THREE.Matrix4().multiplyMatrices(
          houseMat,
          composeLocalMatrix(0, bh * 0.5 + roofH * 0.5, 0, 0, Math.PI * 0.25, 0, bw * 0.72, roofH, bw * 0.72, tmpLocal)
        );
        horizonEntries.push({ geometry: geos.unitCone4, matrix: roofM, color: '#242944' });

        if (seededHash(vi * 43 + b * 9) > 0.34) {
          addInstLocal(
            batcher,
            houseMat,
            geos.unitPlane,
            mats.distantWindow,
            0,
            bh * 0.12,
            bw * 0.435,
            0,
            0,
            0,
            0.32,
            0.44,
            1,
            NO_SHADOW
          );
        }
      }
    }

    const mergedHorizon = mergeStaticGeometries(horizonEntries, true);
    farRidge.dispose();
    nearRidge.dispose();
    if (mergedHorizon) {
      const horizonMesh = new THREE.Mesh(
        mergedHorizon,
        new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
      );
      horizonMesh.castShadow = false;
      horizonMesh.receiveShadow = false;
      group.add(horizonMesh);
    }

    const mistGeo = new THREE.RingGeometry(20, 92, 64);
    const mistMat = new THREE.MeshBasicMaterial({
      color: '#11162a',
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide
    });
    const mist = new THREE.Mesh(mistGeo, mistMat);
    mist.rotation.x = -Math.PI * 0.5;
    mist.position.set(0, -6.5, -8.0);
    mist.castShadow = false;
    mist.receiveShadow = false;
    group.add(mist);

    return group;
  }

  function attachRadialCobbleShader(material) {
    const prevCompile = material.onBeforeCompile;
    const prevKey =
      typeof material.customProgramCacheKey === 'function' ? material.customProgramCacheKey.bind(material) : null;

    material.customProgramCacheKey = function () {
      const k = prevKey ? prevKey() : '';
      return `${k}|aw_radial_cobble_v1`;
    };

    material.onBeforeCompile = function (shader, renderer) {
      if (typeof prevCompile === 'function') prevCompile.call(material, shader, renderer);

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          [
            '#include <common>',
            'varying vec3 vAwCobbleWorld;',
            'varying vec3 vAwCobbleTanX;',
            'varying vec3 vAwCobbleTanZ;'
          ].join('\n')
        )
        .replace(
          '#include <begin_vertex>',
          [
            '#include <begin_vertex>',
            'vAwCobbleWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;',
            'vAwCobbleTanX = normalize( ( viewMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz );',
            'vAwCobbleTanZ = normalize( ( viewMatrix * vec4( 0.0, 0.0, 1.0, 0.0 ) ).xyz );'
          ].join('\n')
        );

      const cobbleFuncs = [
        '#include <common>',
        'varying vec3 vAwCobbleWorld;',
        'varying vec3 vAwCobbleTanX;',
        'varying vec3 vAwCobbleTanZ;',
        'float awCobbleHash(vec2 p) {',
        '  vec3 p3 = fract(vec3(p.xyx) * 0.1031);',
        '  p3 += dot(p3, p3.yzx + 33.33);',
        '  return fract((p3.x + p3.y) * p3.z);',
        '}',
        'float awCobbleNoise(vec2 p) {',
        '  vec2 i = floor(p);',
        '  vec2 f = fract(p);',
        '  vec2 u = f * f * (3.0 - 2.0 * f);',
        '  return mix(',
        '    mix(awCobbleHash(i), awCobbleHash(i + vec2(1.0, 0.0)), u.x),',
        '    mix(awCobbleHash(i + vec2(0.0, 1.0)), awCobbleHash(i + vec2(1.0, 1.0)), u.x),',
        '    u.y',
        '  );',
        '}',
        'struct AwCobbleSurface {',
        '  vec3 albedo;',
        '  float rough;',
        '  float metal;',
        '  float ao;',
        '  vec2 normalXZ;',
        '};',
        'AwCobbleSurface awEvalRadialCobble(vec2 xz) {',
        '  AwCobbleSurface s;',
        '  float r = length(xz);',
        '  float ang = atan(xz.y, xz.x);',
        '  if (ang < 0.0) ang += 6.2831853;',
        '  vec2 radDir = r > 1e-4 ? xz / r : vec2(1.0, 0.0);',
        '  vec2 tanDir = vec2(-radDir.y, radDir.x);',
        '  float fw = max(0.0012, length(fwidth(xz)));',
        '  float aa = fw * 0.9;',
        '  float detailAtten = 1.0 - smoothstep(0.012, 0.06, fw);',
        '  float n1 = awCobbleNoise(xz * 3.8);',
        '  float n2 = awCobbleNoise(xz * 11.5 + 17.3);',
        '  float grain = ((n1 - 0.5) * 0.6 + (n2 - 0.5) * 0.4) * (0.35 + 0.65 * detailAtten);',
        '  float n2x = awCobbleNoise((xz + vec2(0.015, 0.0)) * 11.5 + 17.3) - n2;',
        '  float n2z = awCobbleNoise((xz + vec2(0.0, 0.015)) * 11.5 + 17.3) - n2;',
        '  vec2 microSlope = vec2(-n2x, -n2z) * 1.15 * detailAtten;',
        '  vec3 groutCol = vec3(0.022, 0.018, 0.016);',
        '  float innerR = 2.62;',
        '  float outerR = 14.16;',
        '  float ringCount = 36.0;',
        '  float ringStep = (outerR - innerR) / ringCount;',
        '  float ringPos = (r - innerR) / ringStep;',
        '  float ri = clamp(floor(ringPos), 0.0, ringCount - 1.0);',
        '  float rf = ringPos - ri;',
        '  float midR = innerR + (ri + 0.5) * ringStep;',
        '  float segs = max(36.0, floor((6.2831853 * midR) / 0.44 + 0.5));',
        '  float phase = mod(ri, 2.0) * (3.14159265 / segs);',
        '  float aShift = mod(ang - phase + 6.2831853, 6.2831853);',
        '  float segPos = aShift * (segs / 6.2831853);',
        '  float si = floor(segPos);',
        '  float sf = fract(segPos);',
        '  float cellR = ringStep;',
        '  float cellT = (6.2831853 * midR) / segs;',
        '  vec2 cellP = vec2((rf - 0.5) * cellR, (sf - 0.5) * cellT);',
        '  float groutHalf = 0.012;',
        '  float cornerR = 0.022;',
        '  vec2 halfB = max(vec2(0.01), vec2(cellR * 0.5, cellT * 0.5) - groutHalf - cornerR);',
        '  vec2 q = abs(cellP) - halfB;',
        '  float boxD = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - cornerR;',
        '  float inRingBand = step(innerR - 0.02, r) * step(r, outerR + 0.02);',
        '  float stoneMask = (1.0 - smoothstep(-aa, aa, boxD)) * inRingBand;',
        '  float distIn = max(0.0, -boxD);',
        '  float bevelW = 0.028;',
        '  float bevelT = clamp(distIn / bevelW, 0.0, 1.0);',
        '  float bevelSlope = 6.0 * bevelT * (1.0 - bevelT) * stoneMask * (1.0 - smoothstep(0.022, 0.085, fw));',
        '  vec2 gradP = (q.x > 0.0 || q.y > 0.0) ? normalize(max(q, 0.0) + 1e-5) : (q.x > q.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0));',
        '  gradP *= sign(cellP);',
        '  vec2 stoneNormalXZ = (gradP.x * radDir + gradP.y * tanDir) * (bevelSlope * 0.58);',
        '  float h1 = awCobbleHash(vec2(ri * 1.37 + 3.1, si * 0.73 + 5.7));',
        '  float h2 = awCobbleHash(vec2(ri * 2.11 + 11.3, si * 1.19 + 2.9));',
        '  float h3 = awCobbleHash(vec2(ri * 0.53 + 19.7, si * 1.91 + 8.3));',
        '  vec3 stoneCol = vec3(',
        '    0.158 + (h1 - 0.5) * 0.052 + (h2 - 0.5) * 0.024 - (h3 - 0.5) * 0.012,',
        '    0.132 + (h1 - 0.5) * 0.044 + (h2 - 0.5) * 0.012,',
        '    0.112 + (h1 - 0.5) * 0.036 - (h2 - 0.5) * 0.010 + (h3 - 0.5) * 0.018',
        '  );',
        '  stoneCol *= (0.91 + 0.09 * smoothstep(0.0, bevelW, distIn));',
        '  stoneCol *= (1.0 + grain * 0.16);',
        '  vec2 tiltXZ = vec2(h2 - 0.5, h3 - 0.5) * 0.055 * stoneMask;',
        '  float stoneRough = clamp(0.64 + (h1 - 0.5) * 0.14 - grain * 0.08, 0.42, 0.90);',
        '  float creviceAo = mix(0.46, 1.0, smoothstep(-0.008, bevelW * 0.85, -boxD));',
        '  float outerRimMask = 1.0 - inRingBand;',
        '  vec3 rimStoneCol = vec3(0.145, 0.125, 0.108) * (1.0 + grain * 0.14);',
        '  s.albedo = mix(groutCol, stoneCol, stoneMask);',
        '  s.albedo = mix(s.albedo, rimStoneCol, outerRimMask);',
        '  s.rough = mix(0.92, stoneRough, stoneMask);',
        '  s.rough = mix(s.rough, 0.72, outerRimMask);',
        '  s.metal = 0.04;',
        '  s.ao = mix(creviceAo, 0.95, outerRimMask);',
        '  s.normalXZ = stoneNormalXZ + (microSlope + tiltXZ) * (stoneMask + outerRimMask * 0.7);',
        '  float spokeCount = 16.0;',
        '  float spokeStep = 6.2831853 / spokeCount;',
        '  float spokeIdx = floor(ang / spokeStep + 0.5);',
        '  float spokeAng = spokeIdx * spokeStep;',
        '  float dSpoke = abs(sin(ang - spokeAng)) * r;',
        '  float isCardinal = step(abs(mod(spokeIdx, 4.0)), 0.1);',
        '  float spokeHalfW = mix(0.055, 0.105, isCardinal);',
        '  float inSpokeLen = smoothstep(2.90, 3.05, r) * (1.0 - smoothstep(13.55, 13.70, r));',
        '  float spokeBorder = (1.0 - smoothstep(spokeHalfW + 0.018 - aa, spokeHalfW + 0.018 + aa, dSpoke)) * inSpokeLen;',
        '  float spokeCore = (1.0 - smoothstep(spokeHalfW - aa, spokeHalfW + aa, dSpoke)) * inSpokeLen;',
        '  vec3 spokeCol = mix(vec3(0.24, 0.21, 0.18), vec3(0.38, 0.30, 0.20), isCardinal) * (1.0 + grain * 0.10);',
        '  s.albedo = mix(s.albedo, vec3(0.032, 0.028, 0.025), spokeBorder * 0.72);',
        '  s.albedo = mix(s.albedo, spokeCol, spokeCore);',
        '  s.rough = mix(s.rough, mix(0.56, 0.44, isCardinal), spokeCore);',
        '  s.metal = mix(s.metal, mix(0.14, 0.32, isCardinal), spokeCore);',
        '  s.ao = mix(s.ao, 0.94, spokeCore);',
        '  s.normalXZ = mix(s.normalXZ, microSlope * 0.4, spokeCore);',
        '  float brassRadii[4];',
        '  brassRadii[0] = 3.14;',
        '  brassRadii[1] = 6.62;',
        '  brassRadii[2] = 11.18;',
        '  brassRadii[3] = 13.58;',
        '  for (int bi = 0; bi < 4; bi++) {',
        '    float br = brassRadii[bi];',
        '    float dr = r - br;',
        '    float adr = abs(dr);',
        '    float isWide = bi == 1 ? 1.0 : 0.0;',
        '    float frameW = mix(0.105, 0.15, isWide);',
        '    float inlayW = mix(0.048, 0.072, isWide);',
        '    float frameM = 1.0 - smoothstep(frameW - aa, frameW + aa, adr);',
        '    float inlayM = 1.0 - smoothstep(inlayW - aa, inlayW + aa, adr);',
        '    float grooveM = frameM * (1.0 - inlayM);',
        '    s.albedo = mix(s.albedo, vec3(0.045, 0.038, 0.034), grooveM * 0.85);',
        '    s.rough = mix(s.rough, 0.84, grooveM);',
        '    s.ao = mix(s.ao, 0.62, grooveM);',
        '    vec3 brassCol = mix(vec3(0.58, 0.39, 0.16), vec3(0.68, 0.48, 0.19), isWide) * (1.0 + grain * 0.06);',
        '    s.albedo = mix(s.albedo, brassCol, inlayM);',
        '    s.rough = mix(s.rough, 0.30, inlayM);',
        '    s.metal = mix(s.metal, 0.72, inlayM);',
        '    s.ao = mix(s.ao, 1.0, inlayM);',
        '    float edgeSign = sign(dr) * (1.0 - smoothstep(0.02, 0.06, abs(adr - inlayW))) * (1.0 - smoothstep(0.025, 0.09, fw));',
        '    s.normalXZ = mix(s.normalXZ, radDir * (edgeSign * 0.32), frameM);',
        '  }',
        '  return s;',
        '}'
      ].join('\n');

      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', cobbleFuncs)
        .replace(
          '#include <map_fragment>',
          [
            '#include <map_fragment>',
            'AwCobbleSurface awCobble = awEvalRadialCobble( vAwCobbleWorld.xz );',
            'diffuseColor.rgb = awCobble.albedo;'
          ].join('\n')
        )
        .replace(
          '#include <roughnessmap_fragment>',
          ['#include <roughnessmap_fragment>', 'roughnessFactor = awCobble.rough;'].join('\n')
        )
        .replace(
          '#include <metalnessmap_fragment>',
          ['#include <metalnessmap_fragment>', 'metalnessFactor = awCobble.metal;'].join('\n')
        )
        .replace(
          '#include <normal_fragment_maps>',
          [
            '#include <normal_fragment_maps>',
            'vec3 awCobblePerturb = normalize( vAwCobbleTanX ) * awCobble.normalXZ.x + normalize( vAwCobbleTanZ ) * awCobble.normalXZ.y;',
            'normal = normalize( normal + awCobblePerturb );'
          ].join('\n')
        )
        .replace(
          '#include <lights_fragment_end>',
          [
            '#include <lights_fragment_end>',
            'reflectedLight.indirectDiffuse *= awCobble.ao;',
            'reflectedLight.indirectSpecular *= mix( 0.45, 1.0, awCobble.ao );',
            'reflectedLight.directDiffuse *= mix( 0.65, 1.0, awCobble.ao );'
          ].join('\n')
        );
    };

    material.needsUpdate = true;
    return material;
  }

  function createTerracesAndFloors(G, ctrl, mats, merger) {
    const group = new THREE.Group();
    const marble = createMarbleTextures(G);
    const featuredFloor = createFeaturedFloorTextures(G);
    const cobbleDetail = createStoneDetailTextures(G, 'cobble');
    const threshTex = createThresholdTexture(G, 'rgba(110,232,255,0.45)');
    const eastThreshTex = createThresholdTexture(G, 'rgba(92,238,180,0.48)');

    const mainFloorMat = ctrl.createMaterial({
      color: '#ffffff',
      roughness: 0.72,
      metalness: 0.08,
      clearcoat: 0.06,
      clearcoatRoughness: 0.48,
      envMapIntensity: 0.78
    });
    attachRadialCobbleShader(mainFloorMat);
    const mainGeo = createMultiClippedDiscGeometry(MAIN_RADIUS, -SEAM_Z, FEATURED_SEAM_X);
    const mainDisc = new THREE.Mesh(mainGeo, mainFloorMat);
    mainDisc.rotation.x = -Math.PI * 0.5;
    mainDisc.position.set(0, 0, 0);
    mainDisc.castShadow = false;
    mainDisc.receiveShadow = true;
    group.add(mainDisc);

    const avatarFloorMat = ctrl.createMaterial({
      map: marble.map,
      normalMap: marble.normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: marble.roughnessMap,
      roughness: 0.46,
      metalness: 0.22,
      clearcoat: 0.42,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.85
    });
    const avatarCutY = -(SEAM_Z - AVATAR_CENTER_Z);
    const avatarGeo = createClippedDiscGeometry(AVATAR_RADIUS, avatarCutY, false);
    const avatarDisc = new THREE.Mesh(avatarGeo, avatarFloorMat);
    avatarDisc.rotation.x = -Math.PI * 0.5;
    avatarDisc.position.set(0, 0, AVATAR_CENTER_Z);
    avatarDisc.castShadow = false;
    avatarDisc.receiveShadow = true;
    group.add(avatarDisc);

    const featuredFloorMat = ctrl.createMaterial({
      map: featuredFloor.map,
      normalMap: featuredFloor.normalMap,
      normalScale: new THREE.Vector2(0.76, 0.76),
      roughnessMap: featuredFloor.roughnessMap,
      roughness: 0.48,
      metalness: 0.2,
      clearcoat: 0.36,
      clearcoatRoughness: 0.26,
      envMapIntensity: 0.86
    });
    const featuredCutX = FEATURED_SEAM_X - FEATURED_CENTER_X;
    const featuredGeo = createEastClippedDiscGeometry(FEATURED_RADIUS, featuredCutX);
    const featuredDisc = new THREE.Mesh(featuredGeo, featuredFloorMat);
    featuredDisc.rotation.x = -Math.PI * 0.5;
    featuredDisc.position.set(FEATURED_CENTER_X, 0, 0);
    featuredDisc.castShadow = false;
    featuredDisc.receiveShadow = true;
    group.add(featuredDisc);

    const threshMat = ctrl.createMaterial({
      map: threshTex.map,
      normalMap: threshTex.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.58,
      metalness: 0.22,
      clearcoat: 0.2,
      clearcoatRoughness: 0.32,
      detail: {
        map: cobbleDetail.map,
        normalMap: cobbleDetail.normalMap,
        worldScale: 1.4,
        colorStrength: 0.08,
        roughnessStrength: 0.08,
        normalStrength: 0.06
      }
    });
    const threshDeck = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 2.2), threshMat);
    threshDeck.rotation.x = -Math.PI * 0.5;
    threshDeck.position.set(0, 0.005, SEAM_Z);
    threshDeck.castShadow = false;
    threshDeck.receiveShadow = true;
    group.add(threshDeck);

    const eastThreshMat = ctrl.createMaterial({
      map: eastThreshTex.map,
      normalMap: eastThreshTex.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.58,
      metalness: 0.22,
      clearcoat: 0.2,
      clearcoatRoughness: 0.32,
      detail: {
        map: cobbleDetail.map,
        normalMap: cobbleDetail.normalMap,
        worldScale: 1.4,
        colorStrength: 0.08,
        roughnessStrength: 0.08,
        normalStrength: 0.06
      }
    });
    const eastThreshDeck = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 2.2), eastThreshMat);
    eastThreshDeck.rotation.order = 'YXZ';
    eastThreshDeck.rotation.set(-Math.PI * 0.5, Math.PI * 0.5, 0);
    eastThreshDeck.position.set(FEATURED_SEAM_X, 0.005, 0);
    eastThreshDeck.castShadow = false;
    eastThreshDeck.receiveShadow = true;
    group.add(eastThreshDeck);

    const mainGlowMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        time: { value: 0 },
        pPos: { value: MAIN_PORTALS.map((p) => new THREE.Vector2(p.x, p.z)) },
        pCol: { value: MAIN_PORTALS.map((p) => hexToVec3(p.color)) }
      },
      vertexShader: `
        varying vec2 vXZ;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vXZ = wp.xz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform vec2 pPos[${MAIN_PORTALS.length}];
        uniform vec3 pCol[${MAIN_PORTALS.length}];
        varying vec2 vXZ;
        void main() {
          float r = length(vXZ);
          vec3 glow = vec3(0.0);
          float alpha = 0.0;

          float fRing = exp(-pow((r - 2.95) * 2.2, 2.0));
          float pulse = 0.85 + 0.15 * sin(time * 1.4);
          glow += vec3(1.0, 0.72, 0.36) * fRing * 0.26 * pulse;
          alpha += fRing * 0.20;

          for (int i = 0; i < ${MAIN_PORTALS.length}; i++) {
            float d = length(vXZ - pPos[i]);
            float pool = exp(-d * 0.42);
            glow += pCol[i] * pool * 0.34;
            alpha += pool * 0.26;
          }

          float edgeFade = 1.0 - smoothstep(13.2, 14.5, r);
          gl_FragColor = vec4(glow * edgeFade, clamp(alpha * edgeFade, 0.0, 0.46));
        }
      `
    });
    const mainGlow = new THREE.Mesh(
      createMultiClippedDiscGeometry(MAIN_RADIUS - 0.1, -SEAM_Z, FEATURED_SEAM_X),
      mainGlowMat
    );
    mainGlow.rotation.x = -Math.PI * 0.5;
    mainGlow.position.set(0, 0.008, 0);
    mainGlow.castShadow = false;
    mainGlow.receiveShadow = false;
    group.add(mainGlow);

    const avatarGlowMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        time: { value: 0 },
        pPos: { value: AVATAR_PORTALS.map((p) => new THREE.Vector2(p.x, p.z)) },
        pCol: { value: AVATAR_PORTALS.map((p) => hexToVec3(p.color)) },
        center: { value: new THREE.Vector2(0, AVATAR_CENTER_Z) }
      },
      vertexShader: `
        varying vec2 vXZ;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vXZ = wp.xz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform vec2 pPos[4];
        uniform vec3 pCol[4];
        uniform vec2 center;
        varying vec2 vXZ;
        void main() {
          vec2 rel = vXZ - center;
          float r = length(rel);
          vec3 glow = vec3(0.0);
          float alpha = 0.0;

          float cRing = exp(-pow((r - 1.9) * 3.2, 2.0));
          float pulse = 0.8 + 0.2 * sin(time * 1.6);
          glow += vec3(0.38, 0.88, 1.0) * cRing * 0.24 * pulse;
          alpha += cRing * 0.18;

          for (int i = 0; i < 4; i++) {
            float d = length(vXZ - pPos[i]);
            float pool = exp(-d * 0.48);
            glow += pCol[i] * pool * 0.34;
            alpha += pool * 0.28;
          }

          float edgeFade = 1.0 - smoothstep(9.5, 10.7, r);
          gl_FragColor = vec4(glow * edgeFade, clamp(alpha * edgeFade, 0.0, 0.48));
        }
      `
    });
    const avatarGlow = new THREE.Mesh(createClippedDiscGeometry(AVATAR_RADIUS - 0.1, avatarCutY, false), avatarGlowMat);
    avatarGlow.rotation.x = -Math.PI * 0.5;
    avatarGlow.position.set(0, 0.009, AVATAR_CENTER_Z);
    avatarGlow.castShadow = false;
    avatarGlow.receiveShadow = false;
    group.add(avatarGlow);

    const guideMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        time: { value: 0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        varying vec2 vUv;
        void main() {
          float cx = abs(vUv.x - 0.5) * 2.0;
          float rail = smoothstep(0.95, 0.82, cx) * smoothstep(0.68, 0.78, cx);
          float chevronCoord = vUv.y * 14.0 + cx * 1.15 - time * 0.55;
          float chev = pow(max(0.0, 1.0 - abs(fract(chevronCoord) - 0.5) * 5.2), 2.0) * (1.0 - smoothstep(0.42, 0.72, cx));
          float endFade = smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(0.92, 1.0, vUv.y));
          vec3 col = vec3(0.86, 0.72, 0.42) * rail * 0.55 + vec3(0.42, 0.92, 1.0) * chev * 0.52;
          float a = (rail * 0.42 + chev * 0.42) * endFade;
          gl_FragColor = vec4(col, a);
        }
      `
    });
    const guidePlane = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 16.4), guideMat);
    guidePlane.rotation.x = -Math.PI * 0.5;
    guidePlane.position.set(0, 0.011, -11.9);
    guidePlane.castShadow = false;
    guidePlane.receiveShadow = false;
    group.add(guidePlane);

    const pMain1 = new THREE.CylinderGeometry(MAIN_RADIUS + 0.16, MAIN_RADIUS + 0.45, 0.55, 64);
    pMain1.translate(0, -0.31, 0);
    merger.addBaked(pMain1, mats.travertine, RECV_ONLY);

    const pMain2 = new THREE.CylinderGeometry(MAIN_RADIUS + 0.55, MAIN_RADIUS + 1.2, 2.3, 64);
    pMain2.translate(0, -1.7, 0);
    merger.addBaked(pMain2, mats.travertineDark, RECV_ONLY);

    const mRim = new THREE.TorusGeometry(MAIN_RADIUS + 0.14, 0.045, 10, 96);
    mRim.rotateX(Math.PI * 0.5);
    mRim.translate(0, -0.08, 0);
    merger.addBaked(mRim, mats.brass, RECV_ONLY);

    const pAv1 = new THREE.CylinderGeometry(AVATAR_RADIUS + 0.16, AVATAR_RADIUS + 0.45, 0.55, 64);
    pAv1.translate(0, -0.31, AVATAR_CENTER_Z);
    merger.addBaked(pAv1, mats.twilightStone, RECV_ONLY);

    const pAv2 = new THREE.CylinderGeometry(AVATAR_RADIUS + 0.55, AVATAR_RADIUS + 1.15, 2.3, 64);
    pAv2.translate(0, -1.7, AVATAR_CENTER_Z);
    merger.addBaked(pAv2, mats.twilightSlate, RECV_ONLY);

    const aRim = new THREE.TorusGeometry(AVATAR_RADIUS + 0.14, 0.045, 10, 96);
    aRim.rotateX(Math.PI * 0.5);
    aRim.translate(0, -0.08, AVATAR_CENTER_Z);
    merger.addBaked(aRim, mats.brass, RECV_ONLY);

    const featuredGlowPos = [];
    const featuredGlowCol = [];
    for (let i = 0; i < 6; i += 1) {
      featuredGlowPos.push(new THREE.Vector2(FEATURED_CENTER_X, 0));
      featuredGlowCol.push(new THREE.Vector3(0, 0, 0));
    }
    const featuredGlowMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        time: { value: 0 },
        pCount: { value: 0 },
        pPos: { value: featuredGlowPos },
        pCol: { value: featuredGlowCol },
        center: { value: new THREE.Vector2(FEATURED_CENTER_X, 0) }
      },
      vertexShader: `
        varying vec2 vXZ;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vXZ = wp.xz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform int pCount;
        uniform vec2 pPos[6];
        uniform vec3 pCol[6];
        uniform vec2 center;
        varying vec2 vXZ;
        void main() {
          vec2 rel = vXZ - center;
          float r = length(rel);
          vec3 glow = vec3(0.0);
          float alpha = 0.0;

          float cRing = exp(-pow((r - 1.9) * 3.2, 2.0));
          float pulse = 0.8 + 0.2 * sin(time * 1.5);
          glow += vec3(0.95, 0.74, 0.36) * cRing * 0.24 * pulse;
          alpha += cRing * 0.18;

          for (int i = 0; i < 6; i++) {
            if (i >= pCount) break;
            float d = length(vXZ - pPos[i]);
            float pool = exp(-d * 0.48);
            glow += pCol[i] * pool * 0.34;
            alpha += pool * 0.28;
          }

          float edgeFade = 1.0 - smoothstep(9.5, 10.7, r);
          gl_FragColor = vec4(glow * edgeFade, clamp(alpha * edgeFade, 0.0, 0.48));
        }
      `
    });
    const featuredGlow = new THREE.Mesh(
      createEastClippedDiscGeometry(FEATURED_RADIUS - 0.1, featuredCutX),
      featuredGlowMat
    );
    featuredGlow.rotation.x = -Math.PI * 0.5;
    featuredGlow.position.set(FEATURED_CENTER_X, 0.009, 0);
    featuredGlow.castShadow = false;
    featuredGlow.receiveShadow = false;
    group.add(featuredGlow);

    const featuredGuideMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        time: { value: 0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        varying vec2 vUv;
        void main() {
          float cx = abs(vUv.x - 0.5) * 2.0;
          float rail = smoothstep(0.95, 0.82, cx) * smoothstep(0.68, 0.78, cx);
          float chevronCoord = vUv.y * 14.0 + cx * 1.15 - time * 0.55;
          float chev = pow(max(0.0, 1.0 - abs(fract(chevronCoord) - 0.5) * 5.2), 2.0) * (1.0 - smoothstep(0.42, 0.72, cx));
          float endFade = smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(0.92, 1.0, vUv.y));
          vec3 col = vec3(0.92, 0.74, 0.42) * rail * 0.55 + vec3(0.38, 0.96, 0.72) * chev * 0.50;
          float a = (rail * 0.42 + chev * 0.42) * endFade;
          gl_FragColor = vec4(col, a);
        }
      `
    });
    const featuredGuidePlane = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 16.4), featuredGuideMat);
    featuredGuidePlane.rotation.order = 'YXZ';
    featuredGuidePlane.rotation.set(-Math.PI * 0.5, -Math.PI * 0.5, 0);
    featuredGuidePlane.position.set(11.9, 0.011, 0);
    featuredGuidePlane.castShadow = false;
    featuredGuidePlane.receiveShadow = false;
    group.add(featuredGuidePlane);

    const pSub = new THREE.BoxGeometry(10.8, 2.6, 5.4);
    pSub.translate(0, -1.36, SEAM_Z);
    merger.addBaked(pSub, mats.travertineDark, RECV_ONLY);

    const pFeat1 = new THREE.CylinderGeometry(FEATURED_RADIUS + 0.16, FEATURED_RADIUS + 0.45, 0.55, 64);
    pFeat1.translate(FEATURED_CENTER_X, -0.31, 0);
    merger.addBaked(pFeat1, mats.travertine, RECV_ONLY);

    const pFeat2 = new THREE.CylinderGeometry(FEATURED_RADIUS + 0.55, FEATURED_RADIUS + 1.15, 2.3, 64);
    pFeat2.translate(FEATURED_CENTER_X, -1.7, 0);
    merger.addBaked(pFeat2, mats.travertineDark, RECV_ONLY);

    const fRim = new THREE.TorusGeometry(FEATURED_RADIUS + 0.14, 0.045, 10, 96);
    fRim.rotateX(Math.PI * 0.5);
    fRim.translate(FEATURED_CENTER_X, -0.08, 0);
    merger.addBaked(fRim, mats.brass, RECV_ONLY);

    const pEastSub = new THREE.BoxGeometry(5.4, 2.6, 10.8);
    pEastSub.translate(FEATURED_SEAM_X, -1.36, 0);
    merger.addBaked(pEastSub, mats.travertineDark, RECV_ONLY);

    return { group, mainGlowMat, avatarGlowMat, featuredGlowMat, guideMat, featuredGuideMat };
  }

  function createFountain(ctrl, mats, geos, merger, contactAo) {
    const group = new THREE.Group();

    contactAo.add(0, 0.006, 0, 6.5, 6.5, 0, 'round');

    const baseStep = new THREE.CylinderGeometry(2.65, 2.78, 0.2, 24);
    baseStep.translate(0, 0.1, 0);
    merger.addBaked(baseStep, mats.travertine, CAST_RECV);

    const outerBasin = new THREE.CylinderGeometry(2.44, 2.54, 0.42, 24);
    outerBasin.translate(0, 0.41, 0);
    merger.addBaked(outerBasin, mats.travertine, CAST_RECV);

    const basinWall = new THREE.CylinderGeometry(2.38, 2.38, 0.56, 32, 1, true);
    basinWall.translate(0, 0.52, 0);
    merger.addBaked(basinWall, mats.travertine, CAST_RECV);

    const coping = new THREE.TorusGeometry(2.32, 0.14, 12, 36);
    coping.rotateX(Math.PI * 0.5);
    coping.translate(0, 0.72, 0);
    merger.addBaked(coping, mats.travertine, CAST_RECV);

    const brassTrim = new THREE.TorusGeometry(2.47, 0.028, 8, 48);
    brassTrim.rotateX(Math.PI * 0.5);
    brassTrim.translate(0, 0.62, 0);
    merger.addBaked(brassTrim, mats.brass, CAST_RECV);

    const pedBase = new THREE.CylinderGeometry(0.56, 0.72, 0.86, 16);
    pedBase.translate(0, 0.86, 0);
    merger.addBaked(pedBase, mats.travertine, CAST_RECV);

    const pedShaft = new THREE.CylinderGeometry(0.3, 0.42, 0.96, 16);
    pedShaft.translate(0, 1.72, 0);
    merger.addBaked(pedShaft, mats.warmColumn, CAST_RECV);

    const bowl = new THREE.CylinderGeometry(0.9, 0.4, 0.26, 24);
    bowl.translate(0, 1.54, 0);
    merger.addBaked(bowl, mats.travertine, CAST_RECV);

    const bowlBrass = new THREE.TorusGeometry(0.9, 0.026, 8, 32);
    bowlBrass.rotateX(Math.PI * 0.5);
    bowlBrass.translate(0, 1.67, 0);
    merger.addBaked(bowlBrass, mats.brass, CAST_RECV);

    const pedCap = new THREE.CylinderGeometry(0.38, 0.28, 0.18, 16);
    pedCap.translate(0, 2.26, 0);
    merger.addBaked(pedCap, mats.bronze, CAST_RECV);

    const cradleRing = new THREE.TorusGeometry(0.32, 0.032, 10, 28);
    cradleRing.rotateX(Math.PI * 0.5);
    cradleRing.translate(0, 2.4, 0);
    merger.addBaked(cradleRing, mats.brass, CAST_RECV);

    const glowAccentMat = new THREE.MeshBasicMaterial({ color: '#ffca7a', toneMapped: false });
    const underLipGeo = new THREE.TorusGeometry(2.62, 0.022, 8, 48);
    underLipGeo.rotateX(Math.PI * 0.5);
    underLipGeo.translate(0, 0.21, 0);
    const cradleGlowGeo = new THREE.TorusGeometry(0.24, 0.018, 8, 28);
    cradleGlowGeo.rotateX(Math.PI * 0.5);
    cradleGlowGeo.translate(0, 2.44, 0);
    merger.addBaked(underLipGeo, glowAccentMat, NO_SHADOW);
    merger.addBaked(cradleGlowGeo, glowAccentMat, NO_SHADOW);

    const innerFloor = new THREE.Mesh(
      new THREE.CircleGeometry(2.2, 32),
      ctrl.createMaterial({ color: '#173b4f', roughness: 0.34, metalness: 0.22 })
    );
    innerFloor.rotation.x = -Math.PI * 0.5;
    innerFloor.position.y = 0.52;
    innerFloor.receiveShadow = true;
    group.add(innerFloor);

    const waterMat = ctrl.createWaterMaterial({
      radius: 2.22,
      deepColor: '#07354c',
      shallowColor: '#1da0bc',
      causticColor: '#ffd482',
      envMapIntensity: 1.15,
      opacity: 0.88
    });
    const waterDisc = new THREE.Mesh(new THREE.CircleGeometry(2.22, 48), waterMat);
    waterDisc.rotation.x = -Math.PI * 0.5;
    waterDisc.position.y = 0.66;
    waterDisc.receiveShadow = true;
    group.add(waterDisc);

    const upperWaterMat = ctrl.createWaterMaterial({
      radius: 0.84,
      deepColor: '#093c56',
      shallowColor: '#22aac6',
      causticColor: '#ffd88a',
      envMapIntensity: 1.15,
      opacity: 0.88
    });
    const upperWater = new THREE.Mesh(new THREE.CircleGeometry(0.84, 24), upperWaterMat);
    upperWater.rotation.x = -Math.PI * 0.5;
    upperWater.position.y = 1.66;
    upperWater.receiveShadow = true;
    group.add(upperWater);

    const waterVeilMat = new THREE.MeshBasicMaterial({
      color: '#9eeeff',
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const waterVeil = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 1.04, 0.98, 24, 1, true), waterVeilMat);
    waterVeil.position.y = 1.15;
    group.add(waterVeil);

    const mistRings = [];
    for (let i = 0; i < 3; i += 1) {
      const mMat = new THREE.MeshBasicMaterial({
        color: i === 1 ? '#ffe0a6' : '#8ef2ff',
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.018, 6, 36), mMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = 0.8 + i * 0.45;
      group.add(ring);
      mistRings.push({ mesh: ring, mat: mMat, phase: i / 3 });
    }

    const armillary = new THREE.Group();
    armillary.position.y = 4.24;
    group.add(armillary);

    const outerParts = [{ geometry: new THREE.TorusGeometry(0.96, 0.034, 12, 64), matrix: null }];
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      const m = composeLocalMatrix(
        Math.cos(a) * 0.96,
        Math.sin(a) * 0.96,
        0,
        0,
        0,
        0,
        0.036,
        0.036,
        0.036,
        new THREE.Matrix4()
      );
      outerParts.push({ geometry: geos.unitSphere, matrix: m });
    }
    const mergedOuter = mergeStaticGeometries(outerParts, false);
    outerParts[0].geometry.dispose();
    const ringOuter = new THREE.Mesh(mergedOuter, mats.armillaryBrass);
    ringOuter.rotation.x = 0.35;
    ringOuter.castShadow = true;
    ringOuter.receiveShadow = true;
    armillary.add(ringOuter);

    const ringMid = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.028, 12, 56), mats.armillaryBrass);
    ringMid.rotation.y = 0.7;
    ringMid.rotation.z = 0.45;
    ringMid.castShadow = true;
    ringMid.receiveShadow = true;
    armillary.add(ringMid);

    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.022, 10, 48), mats.bronze);
    ringInner.rotation.x = 1.15;
    ringInner.rotation.y = -0.5;
    ringInner.castShadow = true;
    ringInner.receiveShadow = true;
    armillary.add(ringInner);

    const crystalMat = ctrl.createMaterial({
      color: '#fff5d8',
      emissive: '#ffbe62',
      emissiveIntensity: 1.5,
      roughness: 0.12,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      iridescence: 0.28,
      envMapIntensity: 1.5
    });
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), crystalMat);
    armillary.add(crystal);

    const crystalHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mats.warmGlowSprite,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.72
      })
    );
    crystalHalo.scale.set(1.6, 1.6, 1);
    armillary.add(crystalHalo);

    const beadsGroup = new THREE.Group();
    armillary.add(beadsGroup);
    const beadParts = [];
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const m = composeLocalMatrix(
        Math.cos(a) * 0.44,
        Math.sin(a * 2) * 0.16,
        Math.sin(a) * 0.44,
        0,
        0,
        0,
        0.044,
        0.044,
        0.044,
        new THREE.Matrix4()
      );
      beadParts.push({ geometry: geos.unitSphere, matrix: m, color: i % 2 === 0 ? '#ffcf80' : '#74ecff' });
    }
    const mergedBeads = mergeStaticGeometries(beadParts, true);
    if (mergedBeads) {
      beadsGroup.add(
        new THREE.Mesh(mergedBeads, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }))
      );
    }

    return {
      group,
      armillary,
      waterVeil,
      mistRings,
      ringOuter,
      ringMid,
      ringInner,
      crystal,
      crystalHalo,
      beadsGroup
    };
  }

  function addVolumetricCone(volGeos, worldX, worldY, worldZ, topR, botR, height) {
    const geo = new THREE.CylinderGeometry(topR, botR, height, 14, 1, true);
    geo.translate(worldX, worldY, worldZ);
    volGeos.push(geo);
  }

  function addBracketLantern(merger, halos, volWarm, volCyan, mats, geos, parentMat, isCyan) {
    merger.addLocal(parentMat, geos.unitBox, mats.iron, 0, 0.16, 0.16, 0, 0, 0, 0.06, 0.06, 0.36, CAST_RECV);
    merger.addLocal(parentMat, geos.unitBox, mats.iron, 0, 0.04, 0.12, 0.65, 0, 0, 0.045, 0.045, 0.32, CAST_RECV);
    merger.addLocal(parentMat, geos.unitCone6, mats.iron, 0, 0.12, 0.3, 0, 0, 0, 0.16, 0.14, 0.16, CAST_RECV);
    merger.addLocal(
      parentMat,
      geos.lampGlass,
      isCyan ? mats.lanternCyan : mats.lanternAmber,
      0,
      -0.05,
      0.3,
      0,
      0,
      0,
      0.79,
      0.76,
      0.79,
      NO_SHADOW
    );
    merger.addLocal(parentMat, geos.unitCone6, mats.iron, 0, -0.22, 0.3, Math.PI, 0, 0, 0.09, 0.1, 0.09, CAST_RECV);

    const wp = new THREE.Vector3(0, -0.05, 0.3).applyMatrix4(parentMat);
    halos.add(isCyan, wp.x, wp.y, wp.z, 1.15, 0.7);
    addVolumetricCone(isCyan ? volCyan : volWarm, wp.x, wp.y - 1.18, wp.z, 0.11, 0.92, 2.2);
  }

  function addStreetlamp(merger, halos, volWarm, volCyan, mats, geos, parentMat, isCyan) {
    merger.addLocal(parentMat, geos.lampBase, mats.iron, 0, 0.275, 0, 0, 0, 0, 1, 1, 1, CAST_RECV);
    merger.addLocal(parentMat, geos.lampPole, mats.iron, 0, 2.08, 0, 0, 0, 0, 1, 1, 1, CAST_RECV);
    merger.addLocal(parentMat, geos.collar, mats.brass, 0, 3.55, 0, Math.PI * 0.5, 0, 0, 0.095, 0.095, 0.16, CAST_RECV);
    merger.addLocal(parentMat, geos.unitCone8, mats.brass, 0, 3.84, 0, 0, 0, 0, 0.075, 0.26, 0.075, CAST_RECV);
    merger.addLocal(parentMat, geos.unitBox, mats.iron, 0, 3.55, 0.34, 0, 0, 0, 0.055, 0.055, 0.68, CAST_RECV);
    merger.addLocal(parentMat, geos.scroll, mats.iron, 0, 3.34, 0.24, 0, Math.PI * 0.5, 0, 1, 1, 1, CAST_RECV);
    merger.addLocal(parentMat, geos.unitCone6, mats.iron, 0, 3.48, 0.64, 0, 0, 0, 0.2, 0.16, 0.2, CAST_RECV);
    merger.addLocal(
      parentMat,
      geos.lampGlass,
      isCyan ? mats.lanternCyan : mats.lanternAmber,
      0,
      3.24,
      0.64,
      0,
      0,
      0,
      1,
      1,
      1,
      NO_SHADOW
    );
    merger.addLocal(parentMat, geos.unitCone6, mats.iron, 0, 3.02, 0.64, Math.PI, 0, 0, 0.105, 0.12, 0.105, CAST_RECV);

    const wp = new THREE.Vector3(0, 3.24, 0.64).applyMatrix4(parentMat);
    halos.add(isCyan, wp.x, wp.y, wp.z, 1.65, 0.76);
    addVolumetricCone(isCyan ? volCyan : volWarm, wp.x, wp.y - 1.54, wp.z, 0.15, 1.28, 2.75);
  }

  function addPlanterAndTrees(merger, batcher, mats, geos, parentMat, seed) {
    merger.addLocal(parentMat, geos.unitBox, mats.travertine, 0, 0.28, 0, 0, 0, 0, 3.2, 0.56, 1.1, CAST_RECV);
    merger.addLocal(parentMat, geos.unitBox, mats.travertine, 0, 0.58, 0, 0, 0, 0, 3.36, 0.1, 1.24, CAST_RECV);
    merger.addLocal(parentMat, geos.unitBox, mats.brass, 0, 0.44, 0, 0, 0, 0, 3.26, 0.04, 1.16, CAST_RECV);
    merger.addLocal(parentMat, geos.unitBox, mats.soil, 0, 0.56, 0, 0, 0, 0, 2.96, 0.08, 0.88, RECV_ONLY);

    const cypressX = -0.82;
    merger.addLocal(parentMat, geos.trunk, mats.bark, cypressX, 1.05, 0, 0, 0, 0, 1.0, 1.1, 1.0, CAST_RECV);

    const tiers = [
      { y: 1.75, r: 0.56, h: 1.35 },
      { y: 2.55, r: 0.48, h: 1.35 },
      { y: 3.35, r: 0.36, h: 1.3 },
      { y: 4.15, r: 0.24, h: 1.15 }
    ];
    for (let t = 0; t < tiers.length; t += 1) {
      merger.addLocal(
        parentMat,
        geos.unitCone9,
        mats.cypress,
        cypressX,
        tiers[t].y,
        0,
        0,
        seed + t * 0.6,
        0,
        tiers[t].r,
        tiers[t].h,
        tiers[t].r,
        CAST_RECV
      );
    }

    const oliveX = 0.72;
    merger.addLocal(parentMat, geos.trunk, mats.bark, oliveX, 1.28, 0, 0, 0, -0.1, 1.08, 1.55, 1.08, CAST_RECV);

    const tufts = [
      { x: 0.72, y: 2.38, z: 0.0, r: 0.68 },
      { x: 0.25, y: 2.18, z: 0.22, r: 0.48 },
      { x: 1.15, y: 2.24, z: -0.18, r: 0.52 },
      { x: 0.76, y: 2.75, z: -0.1, r: 0.46 }
    ];
    for (let t = 0; t < tufts.length; t += 1) {
      const r = tufts[t].r;
      merger.addLocal(
        parentMat,
        geos.unitDodec1,
        mats.olive,
        tufts[t].x,
        tufts[t].y,
        tufts[t].z,
        0,
        0,
        0,
        r * 1.15,
        r * 0.82,
        r * 1.05,
        CAST_RECV
      );
    }

    for (let b = 0; b < 7; b += 1) {
      const bx = -1.15 + (b / 6) * 2.3;
      const bz = (seededHash(seed * 19 + b * 7) - 0.5) * 0.46;
      merger.addLocal(parentMat, geos.unitDodec0, mats.olive, bx, 0.72, bz, 0, 0, 0, 0.24, 0.24, 0.24, CAST_RECV);
      addInstLocal(
        batcher,
        parentMat,
        geos.unitSphere,
        mats.blossomWarm,
        bx + 0.06,
        0.9,
        bz + 0.08,
        0,
        0,
        0,
        0.068,
        0.068,
        0.068,
        NO_SHADOW
      );
    }
  }

  function addCurvedBench(merger, mats, geos, parentMat) {
    for (const sx of [-0.95, 0, 0.95]) {
      merger.addLocal(parentMat, geos.unitBox, mats.travertine, sx, 0.22, 0, 0, 0, 0, 0.22, 0.44, 0.56, CAST_RECV);
    }
    for (let i = 0; i < 3; i += 1) {
      merger.addLocal(
        parentMat,
        geos.unitBox,
        mats.wood,
        0,
        0.47,
        -0.18 + i * 0.18,
        0,
        0,
        0,
        2.38,
        0.06,
        0.16,
        CAST_RECV
      );
    }
    for (let i = 0; i < 2; i += 1) {
      merger.addLocal(
        parentMat,
        geos.unitBox,
        mats.wood,
        0,
        0.68 + i * 0.17,
        -0.32 - i * 0.04,
        -0.22,
        0,
        0,
        2.32,
        0.13,
        0.055,
        CAST_RECV
      );
    }
    for (const sx of [-1.14, 1.14]) {
      merger.addLocal(parentMat, geos.armPost, mats.iron, sx, 0.68, -0.28, -0.2, 0, 0, 1, 1, 1, CAST_RECV);
      merger.addLocal(parentMat, geos.unitBox, mats.iron, sx, 0.66, -0.04, 0, 0, 0, 0.055, 0.04, 0.54, CAST_RECV);
    }
  }

  function addStringLightArc(merger, halos, mats, geos, startPos, endPos, sag, bulbCount) {
    const pts = [];
    const steps = 18;
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const p = new THREE.Vector3().lerpVectors(startPos, endPos, t);
      p.y -= Math.sin(t * Math.PI) * sag;
      pts.push(p);
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    merger.addBaked(new THREE.TubeGeometry(curve, 18, 0.012, 5, false), mats.iron, NO_SHADOW);

    for (let b = 1; b <= bulbCount; b += 1) {
      const t = b / (bulbCount + 1);
      const bp = curve.getPoint(t);
      const by = bp.y - 0.06;
      merger.add(geos.unitSphere, mats.lanternAmber, bp.x, by, bp.z, 0, 0, 0, 0.055, 0.055, 0.055, NO_SHADOW);
      halos.add(false, bp.x, by, bp.z, 0.46, 0.44);
    }
  }

  function addBalustradeArc(merger, geos, startDeg, endDeg, radius, cx, cz, stoneMat, brassMat) {
    const steps = Math.max(6, Math.round(Math.abs(endDeg - startDeg) / 5));
    const stepDeg = (endDeg - startDeg) / steps;

    for (let i = 0; i < steps; i += 1) {
      const d0 = startDeg + i * stepDeg;
      const d1 = d0 + stepDeg;
      const midDeg = (d0 + d1) * 0.5;
      const p = polarPoint(midDeg, radius, cx, cz);
      const chord = 2 * radius * Math.sin(THREE.MathUtils.degToRad(Math.abs(stepDeg) * 0.5));
      const rotY = -THREE.MathUtils.degToRad(midDeg);

      merger.add(geos.unitBox, stoneMat, p.x, 0.11, p.z, 0, rotY, 0, chord + 0.04, 0.22, 0.34, CAST_RECV);
      merger.add(geos.unitBox, stoneMat, p.x, 0.92, p.z, 0, rotY, 0, chord + 0.05, 0.12, 0.38, CAST_RECV);
      merger.add(geos.unitBox, brassMat, p.x, 0.85, p.z, 0, rotY, 0, chord + 0.04, 0.025, 0.4, CAST_RECV);
      merger.add(geos.baluster, stoneMat, p.x, 0.54, p.z, 0, 0, 0, 1, 1, 1, CAST_RECV);
    }
  }

  function populateMainPortalArchways(merger, batcher, halos, volWarm, volCyan, contactAo, mats, geos) {
    for (let i = 0; i < MAIN_PORTALS.length; i += 1) {
      const p = MAIN_PORTALS[i];
      const rotY = THREE.MathUtils.degToRad(p.rotDeg);
      const archMat = makeParentMatrix(p.x, 0, p.z, rotY);

      for (const side of [-1, 1]) {
        const px = side * 2.08;
        merger.addLocal(archMat, geos.unitBox, mats.travertine, px, 0.21, 0, 0, 0, 0, 0.74, 0.42, 0.78, CAST_RECV);
        merger.addLocal(archMat, geos.colArch, mats.warmColumn, px, 1.94, 0, 0, 0, 0, 1, 1, 1, CAST_RECV);
        merger.addLocal(archMat, geos.collar, mats.brass, px, 3.36, 0, Math.PI * 0.5, 0, 0, 0.3, 0.3, 0.3, CAST_RECV);
        merger.addLocal(archMat, geos.unitBox, mats.travertine, px, 3.58, 0, 0, 0, 0, 0.76, 0.28, 0.78, CAST_RECV);

        const pierWorld = new THREE.Vector3(px, 0, 0).applyMatrix4(archMat);
        contactAo.add(pierWorld.x, 0.006, pierWorld.z, 1.38, 1.38, 0, 'round');

        const lanternLocal = makeParentMatrix(px, 2.75, 0.26, 0);
        const lanternWorld = new THREE.Matrix4().multiplyMatrices(archMat, lanternLocal);
        addBracketLantern(merger, halos, volWarm, volCyan, mats, geos, lanternWorld, false);
      }

      merger.addLocal(
        archMat,
        geos.halfArchThick,
        mats.travertine,
        0,
        3.58,
        0,
        0,
        0,
        0,
        2.08,
        2.08 * 0.48,
        2.08 * 1.05,
        CAST_RECV
      );
      merger.addLocal(
        archMat,
        geos.halfArchThin,
        mats.brass,
        0,
        3.58,
        0.14,
        0,
        0,
        0,
        1.88,
        1.88 * 0.48,
        1.88,
        CAST_RECV
      );
      merger.addLocal(archMat, geos.unitBox, mats.travertine, 0, 4.62, 0, 0, 0, 0, 0.46, 0.52, 0.58, CAST_RECV);
      addInstLocal(batcher, archMat, geos.unitOcta, mats.portalJewel, 0, 4.62, 0.3, 0, 0, 0, 0.14, 0.14, 0.14, {
        castShadow: false,
        receiveShadow: false,
        color: p.color
      });
    }
  }

  function populateMainPlazaFurnishings(merger, batcher, halos, volWarm, volCyan, contactAo, mats, geos) {
    const bays = [
      { start: 23, end: 67, mid: 45, cols: [25, 45, 65], lamps: [35, 55] },
      { start: 113, end: 167, mid: 140, cols: [115, 132, 148, 165], lamps: [124, 156] },
      { start: -167, end: -103, mid: -135, cols: [-165, -145, -125, -105], lamps: [-155, -115] },
      { start: -103, end: -77, mid: -90, cols: [], lamps: [-98, -82] },
      { start: -77, end: -23, mid: -50, cols: [-75, -58, -42, -25], lamps: [-67, -33] }
    ];

    for (let bi = 0; bi < bays.length; bi += 1) {
      const bay = bays[bi];
      addBalustradeArc(merger, geos, bay.start, bay.end, 14.3, 0, 0, mats.travertine, mats.brass);

      const colTops = [];
      for (let ci = 0; ci < bay.cols.length; ci += 1) {
        const deg = bay.cols[ci];
        const p = polarPoint(deg, 14.15, 0, 0);
        const colMat = makeParentMatrix(p.x, 0, p.z, 0);

        merger.addLocal(colMat, geos.unitBox, mats.travertine, 0, 0.23, 0, 0, 0, 0, 0.68, 0.46, 0.68, CAST_RECV);
        merger.addLocal(colMat, geos.colWarm, mats.warmColumn, 0, 2.38, 0, 0, 0, 0, 1, 1, 1, CAST_RECV);
        merger.addLocal(colMat, geos.collar, mats.brass, 0, 4.25, 0, Math.PI * 0.5, 0, 0, 0.25, 0.25, 0.25, CAST_RECV);
        merger.addLocal(colMat, geos.unitBox, mats.travertine, 0, 4.42, 0, 0, 0, 0, 0.66, 0.24, 0.66, CAST_RECV);
        merger.addLocal(colMat, geos.unitSphere, mats.brass, 0, 4.66, 0, 0, 0, 0, 0.12, 0.12, 0.12, CAST_RECV);

        contactAo.add(p.x, 0.006, p.z, 1.28, 1.28, 0, 'round');
        colTops.push(new THREE.Vector3(p.x, 4.3, p.z));
      }

      for (let ci = 0; ci < colTops.length - 1; ci += 1) {
        addStringLightArc(merger, halos, mats, geos, colTops[ci], colTops[ci + 1], 0.55, 7);
      }

      for (let li = 0; li < bay.lamps.length; li += 1) {
        const deg = bay.lamps[li];
        const p = polarPoint(deg, 13.95, 0, 0);
        const rotY = -THREE.MathUtils.degToRad(deg);
        addStreetlamp(merger, halos, volWarm, volCyan, mats, geos, makeParentMatrix(p.x, 0, p.z, rotY), false);
        contactAo.add(p.x, 0.006, p.z, 0.88, 0.88, 0, 'round');
      }

      const midRotY = -THREE.MathUtils.degToRad(bay.mid);
      const planterPos = polarPoint(bay.mid, 13.95, 0, 0);
      addPlanterAndTrees(
        merger,
        batcher,
        mats,
        geos,
        makeParentMatrix(planterPos.x, 0, planterPos.z, midRotY),
        bi * 17 + 3
      );
      contactAo.add(planterPos.x, 0.006, planterPos.z, 3.85, 1.65, midRotY, 'rect');

      const benchPos = polarPoint(bay.mid, 12.55, 0, 0);
      addCurvedBench(merger, mats, geos, makeParentMatrix(benchPos.x, 0, benchPos.z, midRotY));
      contactAo.add(benchPos.x, 0.006, benchPos.z, 2.9, 1.15, midRotY, 'rect');
    }

    const westColA = polarPoint(-105, 14.15, 0, 0);
    const westColB = polarPoint(-75, 14.15, 0, 0);
    addStringLightArc(
      merger,
      halos,
      mats,
      geos,
      new THREE.Vector3(westColA.x, 4.3, westColA.z),
      new THREE.Vector3(westColB.x, 4.3, westColB.z),
      0.62,
      7
    );

    const portalCurbArcs = [{ start: 168, end: 192 }];
    for (let i = 0; i < portalCurbArcs.length; i += 1) {
      const a = portalCurbArcs[i];
      const steps = 6;
      const stepDeg = (a.end - a.start) / steps;
      for (let s = 0; s < steps; s += 1) {
        const mid = a.start + (s + 0.5) * stepDeg;
        const p = polarPoint(mid, 14.42, 0, 0);
        const chord = 2 * 14.42 * Math.sin(THREE.MathUtils.degToRad(stepDeg * 0.5));
        merger.add(
          geos.unitBox,
          mats.travertine,
          p.x,
          0.08,
          p.z,
          0,
          -THREE.MathUtils.degToRad(mid),
          0,
          chord + 0.05,
          0.16,
          0.34,
          CAST_RECV
        );
      }
    }
  }

  function populateNorthPromenade(ctrl, merger, halos, volWarm, volCyan, contactAo, mats, geos) {
    const group = new THREE.Group();

    for (const side of [-1, 1]) {
      const wingX = side * 5.6;
      merger.add(geos.unitBox, mats.travertine, wingX, 0.48, SEAM_Z, 0, 0, 0, 1.15, 0.96, 0.44, CAST_RECV);
      merger.add(geos.unitBox, mats.travertine, wingX, 0.98, SEAM_Z, 0, 0, 0, 1.24, 0.12, 0.54, CAST_RECV);
      contactAo.add(wingX, 0.006, SEAM_Z, 1.65, 0.92, 0, 'rect');

      for (const cz of [-12.38, -13.22]) {
        const px = side * 4.98;
        merger.add(geos.unitBox, mats.travertine, px, 0.25, cz, 0, 0, 0, 0.76, 0.5, 0.76, CAST_RECV);
        merger.add(geos.colArch, mats.warmColumn, px, 2.24, cz, 0, 0, 0, 1, 3.48 / 3.05, 1, CAST_RECV);
        merger.add(geos.collar, mats.brass, px, 3.94, cz, Math.PI * 0.5, 0, 0, 0.31, 0.31, 0.31, CAST_RECV);
        merger.add(geos.unitBox, mats.travertine, px, 4.12, cz, 0, 0, 0, 0.84, 0.28, 0.84, CAST_RECV);
        contactAo.add(px, 0.006, cz, 1.32, 1.32, 0, 'round');
      }

      const lanternRot = side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
      addBracketLantern(
        merger,
        halos,
        volWarm,
        volCyan,
        mats,
        geos,
        makeParentMatrix(side * 4.6, 3.25, SEAM_Z, lanternRot),
        true
      );
    }

    merger.add(geos.unitBox, mats.travertine, 0, 4.3, SEAM_Z, 0, 0, 0, 11.1, 0.34, 1.56, CAST_RECV);
    merger.add(geos.unitBox, mats.twilightSlate, 0, 4.94, SEAM_Z, 0, 0, 0, 10.8, 0.96, 1.38, CAST_RECV);
    merger.add(geos.unitBox, mats.travertine, 0, 5.52, SEAM_Z, 0, 0, 0, 11.4, 0.26, 1.72, CAST_RECV);
    merger.add(geos.unitBox, mats.brass, 0, 4.47, SEAM_Z, 0, 0, 0, 11.16, 0.055, 1.6, CAST_RECV);
    merger.add(geos.unitBox, mats.brass, 0, 5.39, SEAM_Z, 0, 0, 0, 11.44, 0.055, 1.74, CAST_RECV);

    for (const sx of [-5.0, 5.0]) {
      merger.add(geos.unitOcta, mats.brass, sx, 5.84, SEAM_Z, 0, 0, 0, 0.18, 0.18, 0.18, CAST_RECV);
    }

    const frontTex = createArchSignTexture('A V A T A R S', '#6cecff');
    const backTex = createArchSignTexture('T O W N   S Q U A R E', '#ffc470');
    ctrl.registerTexture(frontTex);
    ctrl.registerTexture(backTex);

    const frontSignMat = new THREE.MeshBasicMaterial({ map: frontTex, toneMapped: false });
    const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.0), frontSignMat);
    frontSign.position.set(0, 4.94, SEAM_Z + 0.72);
    group.add(frontSign);

    const backSignMat = new THREE.MeshBasicMaterial({ map: backTex, toneMapped: false });
    const backSign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.0), backSignMat);
    backSign.position.set(0, 4.94, SEAM_Z - 0.72);
    backSign.rotation.y = Math.PI;
    group.add(backSign);

    return group;
  }

  function populateAvatarQuarter(ctrl, merger, batcher, halos, volWarm, volCyan, contactAo, mats, geos) {
    const group = new THREE.Group();

    const balArcs = [
      { start: 18, end: 27 },
      { start: 63, end: 81 },
      { start: 95, end: 145 },
      { start: -145, end: -116 },
      { start: -27, end: -18 }
    ];
    for (let i = 0; i < balArcs.length; i += 1) {
      addBalustradeArc(
        merger,
        geos,
        balArcs[i].start,
        balArcs[i].end,
        10.5,
        0,
        AVATAR_CENTER_Z,
        mats.twilightStone,
        mats.brass
      );
    }

    const colAngles = [-142, -122, -74, -22, 22, 68, 108, 142];
    for (let i = 0; i < colAngles.length; i += 1) {
      const deg = colAngles[i];
      const p = polarPoint(deg, 10.4, 0, AVATAR_CENTER_Z);
      const colMat = makeParentMatrix(p.x, 0, p.z, 0);

      merger.addLocal(colMat, geos.unitBox, mats.twilightStone, 0, 0.22, 0, 0, 0, 0, 0.62, 0.44, 0.62, CAST_RECV);
      merger.addLocal(colMat, geos.colCool, mats.coolColumn, 0, 2.48, 0, 0, 0, 0, 1, 1, 1, CAST_RECV);
      merger.addLocal(colMat, geos.collar, mats.brass, 0, 4.52, 0, Math.PI * 0.5, 0, 0, 0.24, 0.24, 0.24, CAST_RECV);
      merger.addLocal(colMat, geos.unitBox, mats.twilightStone, 0, 4.68, 0, 0, 0, 0, 0.62, 0.22, 0.62, CAST_RECV);
      merger.addLocal(
        colMat,
        geos.unitOcta,
        i % 2 === 0 ? mats.lanternCyan : mats.lanternAmber,
        0,
        5.0,
        0,
        0,
        0,
        0,
        0.14,
        0.14,
        0.14,
        NO_SHADOW
      );

      contactAo.add(p.x, 0.006, p.z, 1.2, 1.2, 0, 'round');

      const rad = THREE.MathUtils.degToRad(deg);
      const ribCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(p.x, 4.78, p.z),
        new THREE.Vector3(p.x - Math.sin(rad) * 2.2, 6.7, p.z + Math.cos(rad) * 2.2),
        new THREE.Vector3(p.x - Math.sin(rad) * 4.8, 7.6, p.z + Math.cos(rad) * 4.8)
      );
      merger.addBaked(new THREE.TubeGeometry(ribCurve, 12, 0.042, 6, false), mats.brass, CAST_RECV);
    }

    const crownGeo = new THREE.TorusGeometry(5.6, 0.05, 8, 64);
    crownGeo.rotateX(Math.PI * 0.5);
    crownGeo.translate(0, 7.6, AVATAR_CENTER_Z);
    merger.addBaked(crownGeo, mats.brass, CAST_RECV);

    const lampAngles = [-132, -62, 62, 132];
    for (let i = 0; i < lampAngles.length; i += 1) {
      const deg = lampAngles[i];
      const p = polarPoint(deg, 10.15, 0, AVATAR_CENTER_Z);
      const rotY = -THREE.MathUtils.degToRad(deg);
      addStreetlamp(merger, halos, volWarm, volCyan, mats, geos, makeParentMatrix(p.x, 0, p.z, rotY), i % 2 === 0);
      contactAo.add(p.x, 0.006, p.z, 0.88, 0.88, 0, 'round');
    }

    for (let i = 0; i < AVATAR_PORTALS.length; i += 1) {
      const p = AVATAR_PORTALS[i];
      const rotY = THREE.MathUtils.degToRad(p.rotDeg);
      const frameMat = makeParentMatrix(p.x, 0, p.z, rotY);

      for (const side of [-1, 1]) {
        const px = side * 1.88;
        merger.addLocal(frameMat, geos.bollard, mats.coolColumn, px, 0.725, 0, 0, 0, 0, 1, 1, 1, CAST_RECV);
        merger.addLocal(
          frameMat,
          geos.collar,
          mats.brass,
          px,
          1.44,
          0,
          Math.PI * 0.5,
          0,
          0,
          0.155,
          0.155,
          0.18,
          CAST_RECV
        );
        addInstLocal(batcher, frameMat, geos.unitOcta, mats.portalJewel, px, 1.62, 0, 0, 0, 0, 0.1, 0.1, 0.1, {
          castShadow: false,
          receiveShadow: false,
          color: p.color
        });
        const bp = new THREE.Vector3(px, 0, 0).applyMatrix4(frameMat);
        contactAo.add(bp.x, 0.006, bp.z, 0.65, 0.65, 0, 'round');
      }
    }

    const nicheAngles = [88, -73];
    const archBackGeo = createArchBackGeometry(1.94, 2.52, 0.74);
    for (let i = 0; i < nicheAngles.length; i += 1) {
      const deg = nicheAngles[i];
      const p = polarPoint(deg, 10.28, 0, AVATAR_CENTER_Z);
      const rotY = -THREE.MathUtils.degToRad(deg);
      const nicheMat = makeParentMatrix(p.x, 0, p.z, rotY);

      for (const side of [-1, 1]) {
        merger.addLocal(
          nicheMat,
          geos.unitBox,
          mats.twilightStone,
          side * 1.12,
          1.27,
          0,
          0,
          0,
          0,
          0.34,
          2.54,
          0.44,
          CAST_RECV
        );
        merger.addLocal(
          nicheMat,
          geos.unitBox,
          mats.brass,
          side * 0.96,
          1.27,
          0.18,
          0,
          0,
          0,
          0.05,
          2.48,
          0.06,
          CAST_RECV
        );
      }

      merger.addLocal(
        nicheMat,
        geos.halfArchThick,
        mats.twilightStone,
        0,
        2.52,
        0,
        0,
        0,
        0,
        1.12,
        1.12 * 0.72,
        1.12 * 1.1,
        CAST_RECV
      );
      merger.addLocal(
        nicheMat,
        geos.halfArchThin,
        mats.brass,
        0,
        2.52,
        0.16,
        0,
        0,
        0,
        0.96,
        0.96 * 0.74,
        0.96,
        CAST_RECV
      );
      merger.addLocal(nicheMat, archBackGeo, mats.nicheRecess, 0, 0.02, -0.1, 0, 0, 0, 1, 1, 1, NO_SHADOW);
      merger.addLocal(nicheMat, geos.unitBox, mats.twilightStone, 0, 0.09, 0.04, 0, 0, 0, 2.54, 0.18, 0.56, CAST_RECV);
      merger.addLocal(nicheMat, geos.sconcePed, mats.twilightSlate, 0, 0.34, 0.06, 0, 0, 0, 1, 1, 1, CAST_RECV);
      merger.addLocal(
        nicheMat,
        geos.collar,
        mats.brass,
        0,
        0.52,
        0.06,
        Math.PI * 0.5,
        0,
        0,
        0.26,
        0.26,
        0.18,
        CAST_RECV
      );
      merger.addLocal(nicheMat, geos.unitOcta, mats.lanternCyan, 0, 0.78, 0.06, 0, 0, 0, 0.11, 0.11, 0.11, NO_SHADOW);

      const orbPos = new THREE.Vector3(0, 0.78, 0.08).applyMatrix4(nicheMat);
      halos.add(true, orbPos.x, orbPos.y, orbPos.z, 0.95, 0.56);
      contactAo.add(p.x, 0.006, p.z, 2.95, 1.05, rotY, 'rect');
    }

    const mirrorRotY = THREE.MathUtils.degToRad(-52);
    const mirrorMat = makeParentMatrix(MIRROR_POS.x, 0, MIRROR_POS.z, mirrorRotY);
    merger.addLocal(mirrorMat, geos.unitBox, mats.twilightStone, 0, 0.045, -0.04, 0, 0, 0, 2.38, 0.09, 0.68, CAST_RECV);
    merger.addLocal(mirrorMat, geos.unitBox, mats.brass, 0, 0.095, -0.04, 0, 0, 0, 2.44, 0.024, 0.72, CAST_RECV);
    merger.addLocal(mirrorMat, geos.unitBox, mats.twilightSlate, 0, 1.32, -0.18, 0, 0, 0, 2.26, 2.54, 0.14, CAST_RECV);

    for (const side of [-1, 1]) {
      merger.addLocal(
        mirrorMat,
        geos.unitBox,
        mats.brass,
        side * 1.15,
        1.32,
        -0.14,
        0,
        0,
        0,
        0.055,
        2.54,
        0.1,
        CAST_RECV
      );
      merger.addLocal(
        mirrorMat,
        geos.unitBox,
        mats.lanternCyan,
        side * 1.11,
        1.32,
        -0.08,
        0,
        0,
        0,
        0.025,
        2.38,
        0.025,
        NO_SHADOW
      );
    }
    merger.addLocal(mirrorMat, geos.unitBox, mats.brass, 0, 2.6, -0.14, 0, 0, 0, 2.36, 0.08, 0.22, CAST_RECV);

    const plinthWorld = new THREE.Vector3(0, 0, -0.04).applyMatrix4(mirrorMat);
    contactAo.add(plinthWorld.x, 0.006, plinthWorld.z, 2.85, 1.15, mirrorRotY, 'rect');

    const labelTex = createMirrorLabelTexture();
    ctrl.registerTexture(labelTex);
    const labelMat = new THREE.MeshBasicMaterial({ map: labelTex, toneMapped: false });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.27), labelMat);
    const labelGroup = new THREE.Group();
    labelGroup.position.set(MIRROR_POS.x, 0, MIRROR_POS.z);
    labelGroup.rotation.y = mirrorRotY;
    label.position.set(0, 2.82, 0.01);
    labelGroup.add(label);
    group.add(labelGroup);

    return group;
  }

  function getFeaturedSlotAngles(count) {
    if (count <= 1) return [90];
    if (count === 2) return [70, 110];
    if (count === 3) return [54, 90, 126];
    if (count === 4) return [39, 73, 107, 141];
    if (count === 5) return [30, 60, 90, 120, 150];
    return [25, 51, 77, 103, 129, 155];
  }

  function sanitizeFeaturedSites(raw) {
    const list = Array.isArray(raw) ? raw : [];
    const out = [];
    for (let i = 0; i < list.length && out.length < 6; i += 1) {
      const item = list[i];
      if (!item || typeof item.url !== 'string' || !item.url.trim()) continue;
      out.push({
        url: item.url.trim(),
        title: typeof item.title === 'string' ? item.title.trim() : '',
        color:
          typeof item.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(item.color.trim()) ? item.color.trim() : '#ffb86c',
        preview: typeof item.preview === 'string' ? item.preview.trim() : '',
        vr: item.vr === false || item.vr === 'false' ? 'false' : 'true',
        model: typeof item.model === 'string' && item.model.trim() ? item.model.trim() : 'auto'
      });
    }
    return out.length ? out : DEFAULT_FEATURED_SITES;
  }

  function loadFeaturedSites() {
    if (typeof fetch !== 'function') return Promise.resolve(DEFAULT_FEATURED_SITES);
    return fetch('./featured.json', { cache: 'no-cache' })
      .then((res) => (res && res.ok ? res.json() : null))
      .then((data) => sanitizeFeaturedSites(data && data.sites))
      .catch(() => DEFAULT_FEATURED_SITES);
  }

  function populateEastPromenade(ctrl, merger, halos, volWarm, volCyan, contactAo, mats, geos) {
    const group = new THREE.Group();

    for (const side of [-1, 1]) {
      const wingZ = side * 5.6;
      merger.add(geos.unitBox, mats.travertine, FEATURED_SEAM_X, 0.48, wingZ, 0, 0, 0, 0.44, 0.96, 1.15, CAST_RECV);
      merger.add(geos.unitBox, mats.travertine, FEATURED_SEAM_X, 0.98, wingZ, 0, 0, 0, 0.54, 0.12, 1.24, CAST_RECV);
      contactAo.add(FEATURED_SEAM_X, 0.006, wingZ, 0.92, 1.65, 0, 'rect');

      for (const cx of [12.38, 13.22]) {
        const pz = side * 4.98;
        merger.add(geos.unitBox, mats.travertine, cx, 0.25, pz, 0, 0, 0, 0.76, 0.5, 0.76, CAST_RECV);
        merger.add(geos.colArch, mats.warmColumn, cx, 2.24, pz, 0, 0, 0, 1, 3.48 / 3.05, 1, CAST_RECV);
        merger.add(geos.collar, mats.brass, cx, 3.94, pz, Math.PI * 0.5, 0, 0, 0.31, 0.31, 0.31, CAST_RECV);
        merger.add(geos.unitBox, mats.travertine, cx, 4.12, pz, 0, 0, 0, 0.84, 0.28, 0.84, CAST_RECV);
        contactAo.add(cx, 0.006, pz, 1.32, 1.32, 0, 'round');
      }

      const lanternRot = side > 0 ? Math.PI : 0;
      addBracketLantern(
        merger,
        halos,
        volWarm,
        volCyan,
        mats,
        geos,
        makeParentMatrix(FEATURED_SEAM_X, 3.25, side * 4.6, lanternRot),
        false
      );
    }

    merger.add(geos.unitBox, mats.travertine, FEATURED_SEAM_X, 4.3, 0, 0, 0, 0, 1.56, 0.34, 11.1, CAST_RECV);
    merger.add(geos.unitBox, mats.twilightSlate, FEATURED_SEAM_X, 4.94, 0, 0, 0, 0, 1.38, 0.96, 10.8, CAST_RECV);
    merger.add(geos.unitBox, mats.travertine, FEATURED_SEAM_X, 5.52, 0, 0, 0, 0, 1.72, 0.26, 11.4, CAST_RECV);
    merger.add(geos.unitBox, mats.brass, FEATURED_SEAM_X, 4.47, 0, 0, 0, 0, 1.6, 0.055, 11.16, CAST_RECV);
    merger.add(geos.unitBox, mats.brass, FEATURED_SEAM_X, 5.39, 0, 0, 0, 0, 1.74, 0.055, 11.44, CAST_RECV);

    for (const sz of [-5.0, 5.0]) {
      merger.add(geos.unitOcta, mats.brass, FEATURED_SEAM_X, 5.84, sz, 0, 0, 0, 0.18, 0.18, 0.18, CAST_RECV);
    }

    const frontTex = createArchSignTexture('F E A T U R E D   S I T E S', '#5ef2b8');
    const backTex = createArchSignTexture('T O W N   S Q U A R E', '#ffc470');
    ctrl.registerTexture(frontTex);
    ctrl.registerTexture(backTex);

    const frontSignMat = new THREE.MeshBasicMaterial({ map: frontTex, toneMapped: false });
    const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.0), frontSignMat);
    frontSign.position.set(FEATURED_SEAM_X - 0.72, 4.94, 0);
    frontSign.rotation.y = -Math.PI * 0.5;
    group.add(frontSign);

    const backSignMat = new THREE.MeshBasicMaterial({ map: backTex, toneMapped: false });
    const backSign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.0), backSignMat);
    backSign.position.set(FEATURED_SEAM_X + 0.72, 4.94, 0);
    backSign.rotation.y = Math.PI * 0.5;
    group.add(backSign);

    return group;
  }

  function populateFeaturedWing(merger, batcher, halos, volWarm, volCyan, contactAo, mats, geos) {
    const balArcs = [
      { start: -55, end: -4 },
      { start: 8, end: 172 },
      { start: 184, end: 235 }
    ];
    for (let i = 0; i < balArcs.length; i += 1) {
      addBalustradeArc(
        merger,
        geos,
        balArcs[i].start,
        balArcs[i].end,
        10.5,
        FEATURED_CENTER_X,
        0,
        mats.travertine,
        mats.brass
      );
    }

    const colAngles = [-52, -16, 20, 68, 112, 160, 196, 232];
    for (let i = 0; i < colAngles.length; i += 1) {
      const deg = colAngles[i];
      const p = polarPoint(deg, 10.4, FEATURED_CENTER_X, 0);
      const colMat = makeParentMatrix(p.x, 0, p.z, 0);

      merger.addLocal(colMat, geos.unitBox, mats.travertine, 0, 0.22, 0, 0, 0, 0, 0.62, 0.44, 0.62, CAST_RECV);
      merger.addLocal(colMat, geos.colCool, mats.warmColumn, 0, 2.48, 0, 0, 0, 0, 1, 1, 1, CAST_RECV);
      merger.addLocal(colMat, geos.collar, mats.brass, 0, 4.52, 0, Math.PI * 0.5, 0, 0, 0.24, 0.24, 0.24, CAST_RECV);
      merger.addLocal(colMat, geos.unitBox, mats.travertine, 0, 4.68, 0, 0, 0, 0, 0.62, 0.22, 0.62, CAST_RECV);
      merger.addLocal(
        colMat,
        geos.unitOcta,
        i % 2 === 0 ? mats.lanternAmber : mats.lanternCyan,
        0,
        5.0,
        0,
        0,
        0,
        0,
        0.14,
        0.14,
        0.14,
        NO_SHADOW
      );

      contactAo.add(p.x, 0.006, p.z, 1.2, 1.2, 0, 'round');

      const rad = THREE.MathUtils.degToRad(deg);
      const ribCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(p.x, 4.78, p.z),
        new THREE.Vector3(p.x - Math.sin(rad) * 2.2, 6.7, p.z + Math.cos(rad) * 2.2),
        new THREE.Vector3(p.x - Math.sin(rad) * 4.8, 7.6, p.z + Math.cos(rad) * 4.8)
      );
      merger.addBaked(new THREE.TubeGeometry(ribCurve, 12, 0.042, 6, false), mats.brass, CAST_RECV);
    }

    const crownGeo = new THREE.TorusGeometry(5.6, 0.05, 8, 64);
    crownGeo.rotateX(Math.PI * 0.5);
    crownGeo.translate(FEATURED_CENTER_X, 7.6, 0);
    merger.addBaked(crownGeo, mats.brass, CAST_RECV);

    const lampAngles = [-34, 44, 136, 214];
    for (let i = 0; i < lampAngles.length; i += 1) {
      const deg = lampAngles[i];
      const p = polarPoint(deg, 10.15, FEATURED_CENTER_X, 0);
      const rotY = -THREE.MathUtils.degToRad(deg);
      addStreetlamp(merger, halos, volWarm, volCyan, mats, geos, makeParentMatrix(p.x, 0, p.z, rotY), false);
      contactAo.add(p.x, 0.006, p.z, 0.88, 0.88, 0, 'round');
    }

    const nicheAngles = [2, 178];
    const archBackGeo = createArchBackGeometry(1.94, 2.52, 0.74);
    for (let i = 0; i < nicheAngles.length; i += 1) {
      const deg = nicheAngles[i];
      const p = polarPoint(deg, 10.28, FEATURED_CENTER_X, 0);
      const rotY = -THREE.MathUtils.degToRad(deg);
      const nicheMat = makeParentMatrix(p.x, 0, p.z, rotY);

      for (const side of [-1, 1]) {
        merger.addLocal(
          nicheMat,
          geos.unitBox,
          mats.travertine,
          side * 1.12,
          1.27,
          0,
          0,
          0,
          0,
          0.34,
          2.54,
          0.44,
          CAST_RECV
        );
        merger.addLocal(
          nicheMat,
          geos.unitBox,
          mats.brass,
          side * 0.96,
          1.27,
          0.18,
          0,
          0,
          0,
          0.05,
          2.48,
          0.06,
          CAST_RECV
        );
      }

      merger.addLocal(
        nicheMat,
        geos.halfArchThick,
        mats.travertine,
        0,
        2.52,
        0,
        0,
        0,
        0,
        1.12,
        1.12 * 0.72,
        1.12 * 1.1,
        CAST_RECV
      );
      merger.addLocal(
        nicheMat,
        geos.halfArchThin,
        mats.brass,
        0,
        2.52,
        0.16,
        0,
        0,
        0,
        0.96,
        0.96 * 0.74,
        0.96,
        CAST_RECV
      );
      merger.addLocal(nicheMat, archBackGeo, mats.nicheRecess, 0, 0.02, -0.1, 0, 0, 0, 1, 1, 1, NO_SHADOW);
      merger.addLocal(nicheMat, geos.unitBox, mats.travertine, 0, 0.09, 0.04, 0, 0, 0, 2.54, 0.18, 0.56, CAST_RECV);
      merger.addLocal(nicheMat, geos.sconcePed, mats.twilightSlate, 0, 0.34, 0.06, 0, 0, 0, 1, 1, 1, CAST_RECV);
      merger.addLocal(
        nicheMat,
        geos.collar,
        mats.brass,
        0,
        0.52,
        0.06,
        Math.PI * 0.5,
        0,
        0,
        0.26,
        0.26,
        0.18,
        CAST_RECV
      );
      merger.addLocal(nicheMat, geos.unitOcta, mats.lanternAmber, 0, 0.78, 0.06, 0, 0, 0, 0.11, 0.11, 0.11, NO_SHADOW);

      const orbPos = new THREE.Vector3(0, 0.78, 0.08).applyMatrix4(nicheMat);
      halos.add(false, orbPos.x, orbPos.y, orbPos.z, 0.95, 0.56);
      contactAo.add(p.x, 0.006, p.z, 2.95, 1.05, rotY, 'rect');
    }

    const benchAngles = [-34, 214];
    for (let i = 0; i < benchAngles.length; i += 1) {
      const deg = benchAngles[i];
      const rotY = -THREE.MathUtils.degToRad(deg);
      const planterPos = polarPoint(deg, 9.7, FEATURED_CENTER_X, 0);
      addPlanterAndTrees(
        merger,
        batcher,
        mats,
        geos,
        makeParentMatrix(planterPos.x, 0, planterPos.z, rotY),
        71 + i * 19
      );
      contactAo.add(planterPos.x, 0.006, planterPos.z, 3.85, 1.65, rotY, 'rect');

      const benchPos = polarPoint(deg, 8.35, FEATURED_CENTER_X, 0);
      addCurvedBench(merger, mats, geos, makeParentMatrix(benchPos.x, 0, benchPos.z, rotY));
      contactAo.add(benchPos.x, 0.006, benchPos.z, 2.9, 1.15, rotY, 'rect');
    }
  }

  function populateFeaturedPortals(sceneEl, root, ctrl, mats, geos, terraces, sites) {
    const angles = getFeaturedSlotAngles(sites.length);
    const slotsGroup = new THREE.Group();
    const slotMerger = createStaticMerger();
    const slotBatcher = window.AWorldsGraphics.createInstanceBatcher();
    const slotAo = window.AWorldsGraphics.createContactShadowBatch({ opacity: 0.44 });
    const placed = [];

    for (let i = 0; i < sites.length && i < angles.length; i += 1) {
      const site = sites[i];
      const deg = angles[i];
      const pt = polarPoint(deg, FEATURED_PORTAL_RADIUS, FEATURED_CENTER_X, 0);
      const rotDeg = -deg;
      const rotY = THREE.MathUtils.degToRad(rotDeg);
      const frameMat = makeParentMatrix(pt.x, 0, pt.z, rotY);

      placed.push({ x: pt.x, z: pt.z, rotDeg, color: site.color });

      for (const side of [-1, 1]) {
        const px = side * 1.88;
        slotMerger.addLocal(frameMat, geos.bollard, mats.warmColumn, px, 0.725, 0, 0, 0, 0, 1, 1, 1, CAST_RECV);
        slotMerger.addLocal(
          frameMat,
          geos.collar,
          mats.brass,
          px,
          1.44,
          0,
          Math.PI * 0.5,
          0,
          0,
          0.155,
          0.155,
          0.18,
          CAST_RECV
        );
        addInstLocal(slotBatcher, frameMat, geos.unitOcta, mats.portalJewel, px, 1.62, 0, 0, 0, 0, 0.1, 0.1, 0.1, {
          castShadow: false,
          receiveShadow: false,
          color: site.color
        });
        const bp = new THREE.Vector3(px, 0, 0).applyMatrix4(frameMat);
        slotAo.add(bp.x, 0.006, bp.z, 0.65, 0.65, 0, 'round');
      }

      const el = document.createElement('a-entity');
      el.className = 'aw-featured-portal';
      el.setAttribute('position', `${pt.x.toFixed(3)} 0 ${pt.z.toFixed(3)}`);
      el.setAttribute('rotation', `0 ${rotDeg} 0`);
      const cfg = {
        url: site.url,
        color: site.color,
        preview: site.preview,
        vr: site.vr,
        model: site.model,
        size: 1
      };
      if (site.title) cfg.title = site.title;
      el.setAttribute('aw-portal', cfg);
      sceneEl.appendChild(el);
    }

    slotMerger.build(slotsGroup);
    slotBatcher.build(slotsGroup);
    slotAo.build(slotsGroup);
    root.add(slotsGroup);

    activeFeaturedPortals = placed;
    if (terraces && terraces.featuredGlowMat) {
      terraces.featuredGlowMat.uniforms.pCount.value = placed.length;
      for (let i = 0; i < 6; i += 1) {
        if (i < placed.length) {
          terraces.featuredGlowMat.uniforms.pPos.value[i].set(placed[i].x, placed[i].z);
          terraces.featuredGlowMat.uniforms.pCol.value[i].copy(hexToVec3(placed[i].color));
        } else {
          terraces.featuredGlowMat.uniforms.pCol.value[i].set(0, 0, 0);
        }
      }
    }
    if (ctrl && typeof ctrl.invalidateShadows === 'function') {
      ctrl.invalidateShadows();
    }
    return slotsGroup;
  }

  function createFireflies(mats) {
    const count = 300;
    const pos = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const warm = new THREE.Color('#ffd084');
    const gold = new THREE.Color('#ffaa60');
    const cyan = new THREE.Color('#7ef4ff');
    const emerald = new THREE.Color('#6ef7be');

    for (let i = 0; i < count; i += 1) {
      const a = seededHash(i * 17.3) * Math.PI * 2;
      if (i >= 240) {
        const r = 1.8 + seededHash(i * 31.3) * 9.5;
        pos[i * 3] = FEATURED_CENTER_X + Math.cos(a) * r;
        pos[i * 3 + 1] = 0.6 + seededHash(i * 43.9) * 6.8;
        pos[i * 3 + 2] = Math.sin(a) * r;
        const c = i % 3 === 0 ? emerald : i % 2 === 0 ? warm : gold;
        cols[i * 3] = c.r;
        cols[i * 3 + 1] = c.g;
        cols[i * 3 + 2] = c.b;
      } else if (i >= 155) {
        const r = 1.8 + seededHash(i * 29.1) * 9.5;
        pos[i * 3] = Math.cos(a) * r;
        pos[i * 3 + 1] = 0.6 + seededHash(i * 41.7) * 6.8;
        pos[i * 3 + 2] = AVATAR_CENTER_Z + Math.sin(a) * r;
        const c = i % 3 === 0 ? warm : cyan;
        cols[i * 3] = c.r;
        cols[i * 3 + 1] = c.g;
        cols[i * 3 + 2] = c.b;
      } else {
        const r = 2.6 + seededHash(i * 23.7) * 12.2;
        pos[i * 3] = Math.cos(a) * r;
        pos[i * 3 + 1] = 0.6 + seededHash(i * 37.9) * 6.8;
        pos[i * 3 + 2] = Math.sin(a) * r;
        const c = i % 4 === 0 ? gold : i % 7 === 0 ? cyan : warm;
        cols[i * 3] = c.r;
        cols[i * 3 + 1] = c.g;
        cols[i * 3 + 2] = c.b;
      }
      phases[i] = seededHash(i * 53.3) * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));

    const points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size: 0.14,
        map: mats.warmGlowSprite,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );

    return { points, phases, count };
  }

  function constrainWalkPoint(to, out) {
    let nx = to.x;
    let nz = to.z;

    const inMain = nx * nx + nz * nz <= WALK_MAIN_RADIUS * WALK_MAIN_RADIUS;
    const inNorthProm = Math.abs(nx) <= PROM_HALF_W && nz >= PROM_Z_MIN && nz <= PROM_Z_MAX;
    const dzA = nz - AVATAR_CENTER_Z;
    const inAvatar = nx * nx + dzA * dzA <= WALK_AVATAR_RADIUS * WALK_AVATAR_RADIUS;
    const inEastProm = Math.abs(nz) <= PROM_HALF_W && nx >= FEATURED_PROM_X_MIN && nx <= FEATURED_PROM_X_MAX;
    const dxF = nx - FEATURED_CENTER_X;
    const inFeatured = dxF * dxF + nz * nz <= WALK_FEATURED_RADIUS * WALK_FEATURED_RADIUS;

    if (!inMain && !inNorthProm && !inAvatar && !inEastProm && !inFeatured) {
      const lenMain = Math.hypot(nx, nz) || 1;
      const c1x = (nx / lenMain) * WALK_MAIN_RADIUS;
      const c1z = (nz / lenMain) * WALK_MAIN_RADIUS;

      const c2x = clamp(nx, -PROM_HALF_W, PROM_HALF_W);
      const c2z = clamp(nz, PROM_Z_MIN, PROM_Z_MAX);

      const lenAv = Math.hypot(nx, dzA) || 1;
      const c3x = (nx / lenAv) * WALK_AVATAR_RADIUS;
      const c3z = AVATAR_CENTER_Z + (dzA / lenAv) * WALK_AVATAR_RADIUS;

      const c4x = clamp(nx, FEATURED_PROM_X_MIN, FEATURED_PROM_X_MAX);
      const c4z = clamp(nz, -PROM_HALF_W, PROM_HALF_W);

      const lenF = Math.hypot(dxF, nz) || 1;
      const c5x = FEATURED_CENTER_X + (dxF / lenF) * WALK_FEATURED_RADIUS;
      const c5z = (nz / lenF) * WALK_FEATURED_RADIUS;

      const candidates = [
        [c1x, c1z],
        [c2x, c2z],
        [c3x, c3z],
        [c4x, c4z],
        [c5x, c5z]
      ];
      let bestD = Infinity;
      let bestX = c1x;
      let bestZ = c1z;
      for (let i = 0; i < candidates.length; i += 1) {
        const cx = candidates[i][0];
        const cz = candidates[i][1];
        const d = (nx - cx) * (nx - cx) + (nz - cz) * (nz - cz);
        if (d < bestD) {
          bestD = d;
          bestX = cx;
          bestZ = cz;
        }
      }
      nx = bestX;
      nz = bestZ;
    }

    const rFountain = Math.hypot(nx, nz);
    if (rFountain < FOUNTAIN_COLLIDE_R) {
      if (rFountain < 0.0001) {
        nx = 0;
        nz = FOUNTAIN_COLLIDE_R;
      } else {
        nx = (nx / rFountain) * FOUNTAIN_COLLIDE_R;
        nz = (nz / rFountain) * FOUNTAIN_COLLIDE_R;
      }
    }

    const ny = Math.max(0, Number.isFinite(to.y) ? to.y : 0);
    return out.set(nx, ny, nz);
  }

  function validatePortalPlacement(pt) {
    if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y) || !Number.isFinite(pt.z)) {
      return false;
    }
    const x = pt.x;
    const y = pt.y;
    const z = pt.z;
    if (Math.abs(y) >= 0.5) return false;

    const inMain = Math.hypot(x, z) <= 12.6;
    const inNorthProm = Math.abs(x) <= 3.6 && z >= PROM_Z_MIN && z <= PROM_Z_MAX;
    const inAvatar = Math.hypot(x, z - AVATAR_CENTER_Z) <= 8.8;
    const inEastProm = Math.abs(z) <= 3.6 && x >= FEATURED_PROM_X_MIN && x <= FEATURED_PROM_X_MAX;
    const inFeatured = Math.hypot(x - FEATURED_CENTER_X, z) <= 8.8;
    if (!inMain && !inNorthProm && !inAvatar && !inEastProm && !inFeatured) return false;

    if (Math.hypot(x, z) < 3.9) return false;
    if (Math.hypot(x - MAIN_SPAWN.x, z - MAIN_SPAWN.z) < 2.3) return false;
    if (Math.hypot(x - AVATAR_SPAWN.x, z - AVATAR_SPAWN.z) < 2.3) return false;
    if (Math.hypot(x - FEATURED_SPAWN.x, z - FEATURED_SPAWN.z) < 2.3) return false;
    if (Math.hypot(x - MIRROR_POS.x, z - MIRROR_POS.z) < 2.2) return false;

    for (let i = 0; i < ALL_STATIC_PORTALS.length; i += 1) {
      const sp = ALL_STATIC_PORTALS[i];
      if (Math.hypot(sp.x - x, sp.z - z) < 2.2) return false;
    }
    for (let i = 0; i < activeFeaturedPortals.length; i += 1) {
      const fp = activeFeaturedPortals[i];
      if (Math.hypot(fp.x - x, fp.z - z) < 2.2) return false;
    }
    return true;
  }

  function applyHashSpawn(sceneEl) {
    const hash = window.location.hash;
    let target;
    let yawRad;
    if (hash === '#avatars') {
      target = AVATAR_SPAWN;
      yawRad = 0;
    } else if (hash === '#featured') {
      target = FEATURED_SPAWN;
      yawRad = -Math.PI * 0.5;
    } else {
      return;
    }
    const rig = sceneEl.querySelector('#rig');
    if (!rig) return;
    rig.setAttribute('position', `${target.x} 0 ${target.z}`);
    rig.setAttribute('rotation', '0 0 0');
    if (rig.object3D) {
      rig.object3D.position.set(target.x, 0, target.z);
      rig.object3D.rotation.set(0, 0, 0);
      rig.object3D.updateMatrixWorld(true);
    }
    const cam = rig.querySelector('#camera');
    const look = cam && cam.components && cam.components['look-controls'];
    if (look) {
      if (look.yawObject) look.yawObject.rotation.y = yawRad;
      if (look.pitchObject) look.pitchObject.rotation.x = 0;
    }
  }

  AFRAME.registerComponent('town-square-world', {
    init() {
      const sceneEl = this.el.sceneEl;
      const root = this.el.object3D;
      const G = window.AWorldsGraphics;
      const constrainOut = new THREE.Vector3();
      let built = false;

      const hookControls = () => {
        const rig = sceneEl.querySelector('#rig');
        if (!rig) return;
        const bindConstrain = () => {
          const c = rig.components && rig.components['aw-controls'];
          if (!c) return false;
          c.constrain = (_from, to) => constrainWalkPoint(to, constrainOut);
          return true;
        };
        if (!bindConstrain()) {
          rig.addEventListener('componentinitialized', (ev) => {
            if (ev.detail && ev.detail.name === 'aw-controls') bindConstrain();
          });
        }
      };

      const hookPortals = () => {
        const portals = sceneEl.components && sceneEl.components['aw-portals'];
        if (!portals) return;
        portals.validate = validatePortalPlacement;
      };

      const buildWorld = (ctrl) => {
        if (built) return;
        built = true;
        this.gfxCtrl = ctrl;

        ctrl.setEnvironment({
          zenith: '#0a1026',
          horizon: '#3c4068',
          nadir: '#11131e',
          sunColor: '#ffbe76',
          sunDir: [-14, 11, 9],
          sunPower: 28,
          sunIntensity: 2.3,
          intensity: 0.85,
          probeIntensity: 0.34,
          lights: [
            { position: [-13, 4.2, 8.5], scale: [7.5, 3.4, 0.5], color: '#ffa45c', intensity: 1.65 },
            { position: [0, 5.8, -13], scale: [9, 3.6, 0.5], color: '#58dcff', intensity: 1.65 },
            { position: [9, 6.8, 8], scale: [5.5, 2.5, 0.5], color: '#6492ee', intensity: 1.05 },
            { position: [0, 3.5, 11], scale: [5.5, 1.1, 0.5], color: '#ffc474', intensity: 1.25 }
          ]
        });

        ctrl.createShadowRig({
          direction: SUN_DIR,
          distance: 34,
          color: '#ffca88',
          intensity: 2.35,
          halfSize: 22,
          near: 2,
          far: 80,
          bias: -0.00035,
          normalBias: 0.024,
          radius: 2.4,
          followTarget: '#rig',
          anchor: [0, 0, 0]
        });

        const mats = createMaterialLibrary(G, ctrl);
        const geos = createSharedGeometries();
        const merger = createStaticMerger();
        const batcher = G.createInstanceBatcher();
        const contactAo = G.createContactShadowBatch({ opacity: 0.44 });
        const halos = createHaloBatcher(mats.warmGlowSprite, mats.cyanGlowSprite);
        const volWarmGeos = [];
        const volCyanGeos = [];

        this.sky = createSkyDome();
        this.terraces = createTerracesAndFloors(G, ctrl, mats, merger);
        this.fountain = createFountain(ctrl, mats, geos, merger, contactAo);
        this.fireflies = createFireflies(mats);

        if (typeof ctrl.registerDynamicShadowCaster === 'function') {
          ctrl.registerDynamicShadowCaster([
            this.fountain.armillary,
            this.fountain.ringOuter,
            this.fountain.ringMid,
            this.fountain.ringInner
          ]);
        }

        root.add(this.sky.mesh);
        root.add(createDistantHorizon(mats, geos, batcher));
        root.add(this.terraces.group);
        root.add(this.fountain.group);

        populateMainPortalArchways(merger, batcher, halos, volWarmGeos, volCyanGeos, contactAo, mats, geos);
        populateMainPlazaFurnishings(merger, batcher, halos, volWarmGeos, volCyanGeos, contactAo, mats, geos);
        root.add(populateNorthPromenade(ctrl, merger, halos, volWarmGeos, volCyanGeos, contactAo, mats, geos));
        root.add(populateAvatarQuarter(ctrl, merger, batcher, halos, volWarmGeos, volCyanGeos, contactAo, mats, geos));
        root.add(populateEastPromenade(ctrl, merger, halos, volWarmGeos, volCyanGeos, contactAo, mats, geos));
        populateFeaturedWing(merger, batcher, halos, volWarmGeos, volCyanGeos, contactAo, mats, geos);

        this._featuredReady = loadFeaturedSites().then((sites) => {
          if (!sceneEl || !sceneEl.isConnected) return;
          this.featuredSlotsGroup = populateFeaturedPortals(sceneEl, root, ctrl, mats, geos, this.terraces, sites);
        });

        merger.build(root);
        batcher.build(root);
        contactAo.build(root);
        halos.build(root);

        const mergedVolWarm = mergeStaticGeometries(volWarmGeos, false);
        if (mergedVolWarm) {
          const warmVolMesh = new THREE.Mesh(mergedVolWarm, G.createVolumetricBeamMaterial('#ffcf86', 0.095));
          warmVolMesh.castShadow = false;
          warmVolMesh.receiveShadow = false;
          warmVolMesh.renderOrder = 2;
          root.add(warmVolMesh);
          ctrl.registerVolumetric(warmVolMesh, 0.095);
          for (let i = 0; i < volWarmGeos.length; i += 1) volWarmGeos[i].dispose();
        }

        const mergedVolCyan = mergeStaticGeometries(volCyanGeos, false);
        if (mergedVolCyan) {
          const cyanVolMesh = new THREE.Mesh(mergedVolCyan, G.createVolumetricBeamMaterial('#72ecff', 0.105));
          cyanVolMesh.castShadow = false;
          cyanVolMesh.receiveShadow = false;
          cyanVolMesh.renderOrder = 2;
          root.add(cyanVolMesh);
          ctrl.registerVolumetric(cyanVolMesh, 0.105);
          for (let i = 0; i < volCyanGeos.length; i += 1) volCyanGeos[i].dispose();
        }

        root.add(this.fireflies.points);
        ctrl.registerParticles(this.fireflies.points, this.fireflies.count);

        ctrl.applyAll();
        ctrl.refreshMirrors();
      };

      const tryBuild = () => {
        if (built) return true;
        const comp = sceneEl.components && sceneEl.components['aw-graphics'];
        if (comp && comp.controller) {
          buildWorld(comp.controller);
          return true;
        }
        return false;
      };

      const onReady = () => {
        if (!tryBuild()) {
          const ctrl =
            G.getController(sceneEl) ||
            G.attach(sceneEl, {
              quality: 'auto',
              toneMapping: 'agx',
              exposure: 1.06,
              envIntensity: 1.15
            });
          buildWorld(ctrl);
        }
        hookControls();
        hookPortals();
        applyHashSpawn(sceneEl);
        if (this.gfxCtrl) {
          this.gfxCtrl.applyAll();
          this.gfxCtrl.refreshMirrors();
        }
      };

      hookControls();
      hookPortals();
      applyHashSpawn(sceneEl);

      if (!tryBuild()) {
        this._onGfxInit = (ev) => {
          if (ev.detail && ev.detail.name === 'aw-graphics') tryBuild();
        };
        sceneEl.addEventListener('componentinitialized', this._onGfxInit);
      }

      if (sceneEl.hasLoaded) {
        onReady();
      } else {
        sceneEl.addEventListener('loaded', onReady, { once: true });
      }

      this._onHashChange = () => applyHashSpawn(sceneEl);
      window.addEventListener('hashchange', this._onHashChange);
    },

    remove() {
      if (this._onHashChange) {
        window.removeEventListener('hashchange', this._onHashChange);
        this._onHashChange = null;
      }
      if (this._onGfxInit && this.el && this.el.sceneEl) {
        this.el.sceneEl.removeEventListener('componentinitialized', this._onGfxInit);
        this._onGfxInit = null;
      }
    },

    tick(t, dt) {
      const sec = t * 0.001;
      const step = Math.min(dt, 100) * 0.001;

      if (this.sky) {
        this.sky.mat.uniforms.time.value = sec;
      }
      if (this.terraces) {
        this.terraces.mainGlowMat.uniforms.time.value = sec;
        this.terraces.avatarGlowMat.uniforms.time.value = sec;
        this.terraces.featuredGlowMat.uniforms.time.value = sec;
        this.terraces.guideMat.uniforms.time.value = sec;
        this.terraces.featuredGuideMat.uniforms.time.value = sec;
      }
      if (this.fountain) {
        this.fountain.ringOuter.rotation.y = sec * 0.24;
        this.fountain.ringMid.rotation.x = 0.5 + sec * 0.34;
        this.fountain.ringMid.rotation.z = -sec * 0.2;
        this.fountain.ringInner.rotation.y = -sec * 0.48;
        this.fountain.ringInner.rotation.z = sec * 0.3;
        this.fountain.crystal.rotation.y = sec * 0.72;
        this.fountain.crystal.rotation.x = Math.sin(sec * 0.8) * 0.22;
        this.fountain.beadsGroup.rotation.y = -sec * 0.52;
        const haloScale = 1.55 + Math.sin(sec * 2.1) * 0.14;
        this.fountain.crystalHalo.scale.set(haloScale, haloScale, 1);

        for (let i = 0; i < this.fountain.mistRings.length; i += 1) {
          const mr = this.fountain.mistRings[i];
          const p = (sec * 0.32 + mr.phase) % 1;
          mr.mesh.position.y = 0.72 + p * 1.45;
          const sc = 0.8 + p * 0.9;
          mr.mesh.scale.set(sc, sc, 1);
          mr.mat.opacity = Math.sin(p * Math.PI) * 0.34;
        }
      }
      if (this.fireflies) {
        const geo = this.fireflies.points.geometry;
        const attr = geo.attributes.position;
        const phases = this.fireflies.phases;
        const dr = geo.drawRange && Number.isFinite(geo.drawRange.count) ? geo.drawRange.count : attr.count;
        const lim = Math.min(attr.count, dr);
        for (let i = 0; i < lim; i += 1) {
          let y = attr.getY(i) + step * (0.12 + (i % 5) * 0.025);
          if (y > 7.4) y = 0.6;
          attr.setY(i, y);
          attr.setX(i, attr.getX(i) + Math.sin(sec * 0.65 + phases[i]) * step * 0.06);
        }
        attr.needsUpdate = true;
      }
    }
  });
})();
