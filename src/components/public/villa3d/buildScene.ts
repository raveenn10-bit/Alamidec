import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mx, mz, PX, ROOMS, ROOF_FOOTPRINTS, WALLS, type Rect } from './plan';

/* ────────── Procedural material textures (painted, not vector art) ────────── */

function canvasTex(w: number, h: number, paint: (c: CanvasRenderingContext2D, w: number, h: number) => void, repeat: [number, number]) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d')!;
  paint(c, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

function mottled(base: string, spots: string[], count: number, size: number, seed: number) {
  return (c: CanvasRenderingContext2D, w: number, h: number) => {
    const r = rng(seed);
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < count; i++) {
      const x = r() * w;
      const y = r() * h;
      const rad = size * (0.3 + r());
      const g = c.createRadialGradient(x, y, 0, x, y, rad);
      const col = spots[Math.floor(r() * spots.length)];
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  };
}

function teakPaint(c: CanvasRenderingContext2D, w: number, h: number) {
  const r = rng(7);
  const planks = 8;
  const ph = h / planks;
  for (let p = 0; p < planks; p++) {
    const tone = 0.85 + r() * 0.3;
    c.fillStyle = `rgb(${Math.round(150 * tone)},${Math.round(98 * tone)},${Math.round(58 * tone)})`;
    c.fillRect(0, p * ph, w, ph);
    for (let g = 0; g < 14; g++) {
      c.strokeStyle = `rgba(70,40,18,${0.08 + r() * 0.12})`;
      c.lineWidth = 0.6 + r() * 1.4;
      c.beginPath();
      const y = p * ph + r() * ph;
      c.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) c.lineTo(x, y + Math.sin(x * 0.02 + g) * 2.2);
      c.stroke();
    }
    c.fillStyle = 'rgba(40,22,10,0.55)';
    c.fillRect(0, p * ph, w, 1.5);
    const joint = r() * w;
    c.fillRect(joint, p * ph, 1.5, ph);
  }
}

function stonePaint(c: CanvasRenderingContext2D, w: number, h: number) {
  const r = rng(21);
  c.fillStyle = '#2b2d30';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 170; i++) {
    const cx = r() * w;
    const cy = r() * h;
    const rad = 16 + r() * 30;
    const sides = 5 + Math.floor(r() * 3);
    const shade = 70 + Math.floor(r() * 45);
    c.fillStyle = `rgb(${shade},${shade + 3},${shade + 7})`;
    c.beginPath();
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2 + r() * 0.5;
      const rr = rad * (0.7 + r() * 0.35);
      const px = cx + Math.cos(a) * rr;
      const py = cy + Math.sin(a) * rr * 0.8;
      if (s === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(20,20,22,0.9)';
    c.lineWidth = 2.5;
    c.stroke();
  }
}

function makeMaterials() {
  const cement = canvasTex(512, 512, mottled('#d3cbbe', ['rgba(185,176,162,0.16)', 'rgba(232,227,218,0.2)', 'rgba(170,162,150,0.1)'], 200, 70, 3), [2, 2]);
  const wallTex = canvasTex(512, 512, mottled('#e4ddd1', ['rgba(200,191,178,0.14)', 'rgba(244,240,233,0.18)'], 160, 80, 5), [1, 1]);
  const niche = canvasTex(512, 512, mottled('#7f7b73', ['rgba(100,96,90,0.3)', 'rgba(140,136,126,0.25)'], 220, 55, 9), [1, 1]);
  const teak = canvasTex(512, 512, teakPaint, [1.5, 1.5]);
  const stone = canvasTex(512, 512, stonePaint, [3, 1]);
  const grass = canvasTex(256, 256, mottled('#7c8c5e', ['rgba(98,114,74,0.35)', 'rgba(140,152,104,0.3)'], 300, 18, 11), [6, 6]);
  const paver = canvasTex(256, 256, mottled('#c9c2b6', ['rgba(175,168,156,0.45)', 'rgba(215,210,200,0.5)'], 160, 30, 13), [3, 3]);
  const jute = canvasTex(256, 256, mottled('#b8986a', ['rgba(150,120,80,0.6)', 'rgba(205,180,140,0.5)'], 500, 6, 17), [2, 2]);

  return {
    cement: new THREE.MeshStandardMaterial({ map: cement, roughness: 0.82 }),
    wall: new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.92 }),
    feature: new THREE.MeshStandardMaterial({ map: niche, roughness: 0.9 }),
    teak: new THREE.MeshStandardMaterial({ map: teak, roughness: 0.62 }),
    darkTeak: new THREE.MeshStandardMaterial({ map: teak, color: '#8a6a50', roughness: 0.6 }),
    stone: new THREE.MeshStandardMaterial({ map: stone, roughness: 0.95 }),
    grass: new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }),
    paver: new THREE.MeshStandardMaterial({ map: paver, roughness: 0.88 }),
    jute: new THREE.MeshStandardMaterial({ map: jute, roughness: 1 }),
    linen: new THREE.MeshStandardMaterial({ color: '#f3efe7', roughness: 0.95 }),
    cushion: new THREE.MeshStandardMaterial({ color: '#c9c6c0', roughness: 0.95 }),
    charcoal: new THREE.MeshStandardMaterial({ color: '#3a3936', roughness: 0.9 }),
    ceramic: new THREE.MeshStandardMaterial({ color: '#f4f2ee', roughness: 0.25 }),
    brass: new THREE.MeshStandardMaterial({ color: '#b8995e', roughness: 0.3, metalness: 0.9 }),
    steel: new THREE.MeshStandardMaterial({ color: '#b9bcbf', roughness: 0.3, metalness: 0.8 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#dfece9', roughness: 0.05, transmission: 0.9, transparent: true, opacity: 0.28, thickness: 0.05 }),
    water: new THREE.MeshPhysicalMaterial({ color: '#2fb6cf', roughness: 0.08, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.9 }),
    poolShell: new THREE.MeshStandardMaterial({ color: '#7fc8d6', roughness: 0.6 }),
    leaf: new THREE.MeshStandardMaterial({ color: '#5d7048', roughness: 0.9 }),
    leafLight: new THREE.MeshStandardMaterial({ color: '#7d8c5c', roughness: 0.9 }),
    trunk: new THREE.MeshStandardMaterial({ color: '#7b6650', roughness: 1 }),
    roof: new THREE.MeshStandardMaterial({ color: '#efe8dc', roughness: 0.9, transparent: true }),
    rattan: new THREE.MeshStandardMaterial({ color: '#c79f63', roughness: 0.8 }),
    glow: new THREE.MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffb860', emissiveIntensity: 1.6 }),
  };
}

type Mats = ReturnType<typeof makeMaterials>;

/* ────────── Helpers ────────── */

function rbox(w: number, h: number, d: number, mat: THREE.Material, r = 0.04) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function place(o: THREE.Object3D, x: number, y: number, z: number, ry = 0) {
  o.position.set(x, y, z);
  o.rotation.y = ry;
  return o;
}

const cx = (r: Rect) => (mx(r[0]) + mx(r[2])) / 2;
const cz = (r: Rect) => (mz(r[1]) + mz(r[3])) / 2;
const w = (r: Rect) => (r[2] - r[0]) * PX;
const d = (r: Rect) => (r[3] - r[1]) * PX;

/* ────────── Furniture ────────── */

function bed(m: Mats) {
  const g = new THREE.Group();
  g.add(place(rbox(1.9, 0.28, 2.15, m.teak), 0, 0.14, 0));
  g.add(place(rbox(1.8, 0.24, 2.0, m.linen, 0.08), 0, 0.4, 0.04));
  g.add(place(rbox(1.82, 0.08, 1.2, m.cushion, 0.04), 0, 0.53, 0.42));
  g.add(place(rbox(0.7, 0.16, 0.42, m.linen, 0.07), -0.45, 0.58, -0.72));
  g.add(place(rbox(0.7, 0.16, 0.42, m.linen, 0.07), 0.45, 0.58, -0.72));
  g.add(place(rbox(2.0, 1.0, 0.1, m.teak), 0, 0.5, -1.1));
  return g;
}

function chair(m: Mats) {
  const g = new THREE.Group();
  g.add(place(rbox(0.62, 0.1, 0.62, m.teak), 0, 0.38, 0));
  g.add(place(rbox(0.56, 0.1, 0.56, m.cushion, 0.05), 0, 0.47, 0.02));
  g.add(place(rbox(0.62, 0.5, 0.08, m.rattan), 0, 0.7, -0.28));
  for (const [x, z] of [[-0.26, -0.26], [0.26, -0.26], [-0.26, 0.26], [0.26, 0.26]])
    g.add(place(rbox(0.05, 0.38, 0.05, m.teak, 0.01), x, 0.19, z));
  return g;
}

function stool(m: Mats) {
  const g = new THREE.Group();
  g.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 20), m.rattan), 0, 0.75, 0));
  g.add(place(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.75, 8), m.teak), 0, 0.37, 0));
  g.traverse((o) => ((o as THREE.Mesh).castShadow = true));
  return g;
}

function plant(m: Mats, scale = 1, seed = 1) {
  const r = rng(seed * 97 + 3);
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.42, 18), m.rattan);
  pot.position.y = 0.21;
  pot.castShadow = true;
  g.add(pot);
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 8), r() > 0.5 ? m.leaf : m.leafLight);
    leaf.scale.set(0.45, 1.25, 0.12);
    const a = (i / 7) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 0.22, 0.95 + r() * 0.4, Math.sin(a) * 0.22);
    leaf.rotation.set(Math.sin(a) * 0.6, -a, Math.cos(a) * 0.6);
    leaf.castShadow = true;
    g.add(leaf);
  }
  g.scale.setScalar(scale);
  return g;
}

function palm(m: Mats, h: number, seed: number) {
  const r = rng(seed);
  const g = new THREE.Group();
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.2, h, 10, 8);
  const pos = trunkGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / h + 0.5;
    pos.setX(i, pos.getX(i) + Math.sin(y * 2.2) * 0.35 * y);
  }
  trunkGeo.computeVertexNormals();
  const trunk = new THREE.Mesh(trunkGeo, m.trunk);
  trunk.position.y = h / 2;
  trunk.castShadow = true;
  g.add(trunk);
  const top = new THREE.Vector3(Math.sin(2.2) * 0.35, h, 0);
  for (let i = 0; i < 11; i++) {
    const frond = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 6), i % 2 ? m.leaf : m.leafLight);
    frond.scale.set(1.5, 0.05, 0.26);
    const a = (i / 11) * Math.PI * 2 + r() * 0.3;
    frond.position.set(top.x + Math.cos(a) * 1.2, top.y - 0.3 - r() * 0.25, Math.sin(a) * 1.2);
    frond.rotation.set(0, -a, -0.45 - r() * 0.2);
    frond.castShadow = true;
    g.add(frond);
  }
  return g;
}

function hedge(m: Mats, x0: number, z0: number, x1: number, z1: number, seed: number) {
  const r = rng(seed);
  const g = new THREE.Group();
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(2, Math.round(len / 0.5));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38 + r() * 0.22, 1), r() > 0.4 ? m.leaf : m.leafLight);
    s.position.set(x0 + (x1 - x0) * t + (r() - 0.5) * 0.2, 0.35 + r() * 0.25, z0 + (z1 - z0) * t + (r() - 0.5) * 0.2);
    s.scale.y = 0.9 + r() * 0.5;
    s.castShadow = true;
    s.receiveShadow = true;
    g.add(s);
  }
  return g;
}

/* ────────── Scene ────────── */

export interface VillaScene {
  scene: THREE.Scene;
  roof: THREE.Group;
  walls: THREE.Group;
  roomMeshes: THREE.Mesh[];
  highlight: (id: string | null) => void;
  update: (t: number) => void;
}

export function buildVilla(quality: 'high' | 'low'): VillaScene {
  const m = makeMaterials();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#efe7da');
  scene.fog = new THREE.Fog('#efe7da', 40, 90);

  // Light: warm late-afternoon sun + sky bounce
  scene.add(new THREE.HemisphereLight('#fff6e6', '#8c7a62', 1.15));
  const sun = new THREE.DirectionalLight('#ffe2b8', 2.6);
  sun.position.set(-14, 22, 12);
  sun.castShadow = true;
  const sz = quality === 'high' ? 2048 : 1024;
  sun.shadow.mapSize.set(sz, sz);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 12, bottom: -12, near: 1, far: 60 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  scene.add(sun);

  // Ground plinth
  const ground = new THREE.Mesh(new THREE.CylinderGeometry(19, 19.6, 0.6, 96), new THREE.MeshStandardMaterial({ color: '#e2d8c8', roughness: 1 }));
  ground.position.y = -0.32;
  ground.receiveShadow = true;
  scene.add(ground);

  // Floors (also the click targets)
  const floorMat: Record<string, THREE.Material> = { cement: m.cement, teak: m.teak, grass: m.grass, paver: m.paver, deck: m.teak };
  const roomMeshes: THREE.Mesh[] = [];
  const order = ['parking', 'garden', 'pool', 'terrace', 'entrance', 'living', 'kitchen', 'master', 'bath1', 'dressing', 'bath2', 'garden-room', 'shower'];
  order.forEach((id, i) => {
    const room = ROOMS.find((r) => r.id === id)!;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w(room.rect), 0.12, d(room.rect)), floorMat[room.floor]);
    mesh.position.set(cx(room.rect), 0.06 + i * 0.0015, cz(room.rect));
    mesh.receiveShadow = true;
    mesh.userData.roomId = id;
    if (id === 'shower') mesh.visible = false;
    scene.add(mesh);
    roomMeshes.push(mesh);
  });

  // Teak sun deck south of the pool
  const deckR: Rect = [60, 330, 445, 482];
  scene.add(place(rbox(w(deckR), 0.1, d(deckR), m.teak, 0.01), cx(deckR), 0.16, cz(deckR)));

  // Pool: stone coping, shell, water
  const poolR: Rect = [62, 118, 445, 318];
  const coping = rbox(w(poolR) + 0.5, 0.22, d(poolR) + 0.5, m.paver, 0.03);
  place(coping, cx(poolR), 0.12, cz(poolR));
  scene.add(coping);
  const shell = new THREE.Mesh(new THREE.BoxGeometry(w(poolR), 0.2, d(poolR)), m.poolShell);
  place(shell, cx(poolR), 0.14, cz(poolR));
  scene.add(shell);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(w(poolR), d(poolR), 40, 20), m.water);
  water.rotation.x = -Math.PI / 2;
  place(water, cx(poolR), 0.25, cz(poolR));
  water.rotation.x = -Math.PI / 2;
  scene.add(water);
  for (let s = 0; s < 3; s++) {
    const step = rbox(0.9 - s * 0.25, 0.1, d(poolR) * 0.32, m.paver, 0.02);
    place(step, mx(445) - 0.45 + s * 0.12, 0.2 + s * 0.02, mz(135) + d(poolR) * 0.16);
    scene.add(step);
  }

  // Walls
  const walls = new THREE.Group();
  for (const [x0, y0, x1, y1, kind] of WALLS) {
    const ax = mx(x0), az = mz(y0), bx = mx(x1), bz = mz(y1);
    const len = Math.hypot(bx - ax, bz - az);
    const h = kind === 'stone' ? 3.6 : kind === 'low' ? 1.5 : kind === 'glass' ? 2.7 : 2.9;
    const t = kind === 'stone' ? 0.42 : kind === 'low' ? 0.25 : kind === 'glass' ? 0.06 : 0.18;
    let mat: THREE.Material = kind === 'glass' ? m.glass : m.wall;
    if (kind === 'stone') {
      const sm = m.stone.clone();
      sm.map = m.stone.map!.clone();
      sm.map.repeat.set(len / 3, 1);
      sm.map.needsUpdate = true;
      mat = sm;
    }
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len + (kind === 'glass' ? 0 : t), h, t), mat);
    mesh.position.set((ax + bx) / 2, h / 2 + 0.12, (az + bz) / 2);
    mesh.rotation.y = -Math.atan2(bz - az, bx - ax);
    mesh.castShadow = kind !== 'glass';
    mesh.userData.cut = kind === 'wall' || kind === 'glass';
    mesh.userData.h = h;
    mesh.receiveShadow = true;
    walls.add(mesh);
    if (kind === 'glass') {
      // Teak frames for sliding doors
      const frames = Math.max(2, Math.round(len / 1.4));
      for (let i = 0; i <= frames; i++) {
        const f = rbox(0.08, 2.7, 0.1, m.darkTeak, 0.01);
        const tt = i / frames;
        f.position.set(ax + (bx - ax) * tt, 1.47, az + (bz - az) * tt);
        f.userData.cut = true;
        f.userData.h = 2.7;
        walls.add(f);
      }
    }
  }
  scene.add(walls);

  // Feature wall with lit arched niches (living room, east side)
  const feat = new THREE.Group();
  const fx = mx(1168);
  feat.add(place(rbox(0.12, 2.6, 4.2, m.feature, 0.02), fx, 1.42, mz(660)));
  for (let i = 0; i < 3; i++) {
    const z = mz(600) + i * 0.95;
    const nicheShape = new THREE.Shape();
    nicheShape.moveTo(-0.22, 0);
    nicheShape.lineTo(-0.22, 0.75);
    nicheShape.absarc(0, 0.75, 0.22, Math.PI, 0, true);
    nicheShape.lineTo(0.22, 0);
    const ng = new THREE.Mesh(new THREE.ShapeGeometry(nicheShape), m.glow);
    ng.position.set(fx - 0.07, 1.55, z);
    ng.rotation.y = -Math.PI / 2;
    feat.add(ng);
  }
  walls.add(feat);
  feat.userData.cutGroup = true;
  const lamp = new THREE.PointLight('#ffb868', 6, 5, 2);
  lamp.position.set(fx - 0.8, 2, mz(660));
  scene.add(lamp);

  /* Furniture, placed per plan */
  const F = new THREE.Group();
  // Master bedroom bed (head against north wall)
  F.add(place(bed(m), mx(752), 0.12, mz(205)));
  F.add(place(plant(m, 0.9, 2), mx(640), 0.12, mz(110)));
  // Garden room bed (head against east wall)
  F.add(place(bed(m), mx(1395), 0.12, mz(635), -Math.PI / 2));
  F.add(place(plant(m, 0.9, 3), mx(1470), 0.12, mz(780)));
  // Living: lounge sofa along feature wall, dining table, rugs
  const sofa = new THREE.Group();
  sofa.add(place(rbox(0.9, 0.42, 3.9, m.cement), 0, 0.21, 0));
  sofa.add(place(rbox(0.8, 0.16, 3.8, m.linen, 0.07), 0.02, 0.5, 0));
  for (let i = 0; i < 5; i++) sofa.add(place(rbox(0.16, 0.42, 0.42, m.charcoal, 0.08), 0.32, 0.72, -1.5 + i * 0.75, 0));
  F.add(place(sofa, mx(1128), 0.12, mz(650)));
  const rug1 = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.02, 48), m.jute);
  F.add(place(rug1, mx(1040), 0.135, mz(660)));
  rug1.receiveShadow = true;
  for (const dz of [-0.35, 0.35]) {
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.33, 0.42, 20), m.teak);
    tbl.castShadow = true;
    F.add(place(tbl, mx(1035), 0.33, mz(660) + dz));
  }
  const dining = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.07, 40), m.teak);
  top.position.y = 0.76;
  top.castShadow = true;
  dining.add(top);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.74, 20), m.teak);
  ped.position.y = 0.37;
  ped.castShadow = true;
  dining.add(ped);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const c = chair(m);
    c.position.set(Math.cos(a) * 1.15, 0, Math.sin(a) * 1.15);
    c.rotation.y = -a - Math.PI / 2;
    dining.add(c);
  }
  F.add(place(dining, mx(895), 0.12, mz(635)));
  F.add(place(plant(m, 1, 4), mx(1150), 0.12, mz(540)));
  F.add(place(plant(m, 1, 5), mx(1150), 0.12, mz(790)));
  // Kitchen: L-shaped counter, hob, sink, fridge
  const k = new THREE.Group();
  k.add(place(rbox(0.6, 0.9, 2.7, m.wall, 0.02), mx(615), 0.57, mz(615)));
  k.add(place(rbox(0.66, 0.05, 2.76, m.charcoal, 0.01), mx(615), 1.04, mz(615)));
  k.add(place(rbox(1.3, 0.9, 0.6, m.wall, 0.02), mx(645), 0.57, mz(680)));
  k.add(place(rbox(1.36, 0.05, 0.66, m.charcoal, 0.01), mx(645), 1.04, mz(680)));
  k.add(place(rbox(0.7, 1.85, 0.7, m.steel, 0.04), mx(668), 1.05, mz(520)));
  k.add(place(rbox(0.45, 0.02, 0.5, m.steel, 0.01), mx(615), 1.07, mz(650)));
  F.add(k);
  // Bathrooms: WC, vanity, glass shower
  const bathroom = (wcX: number, wcZ: number, vX: number, vZ: number, sX: number, sZ: number) => {
    const b = new THREE.Group();
    b.add(place(rbox(0.4, 0.42, 0.6, m.ceramic, 0.12), mx(wcX), 0.33, mz(wcZ)));
    b.add(place(rbox(0.6, 0.12, 1.1, m.teak, 0.02), mx(vX), 0.95, mz(vZ)));
    b.add(place(rbox(0.42, 0.12, 0.42, m.ceramic, 0.12), mx(vX), 1.06, mz(vZ)));
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.1, 8), m.brass);
    b.add(place(pipe, mx(sX), 1.17, mz(sZ)));
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 20), m.brass);
    b.add(place(head, mx(sX) + 0.15, 2.2, mz(sZ)));
    return b;
  };
  F.add(bathroom(975, 290, 955, 400, 905, 160));
  F.add(bathroom(1470, 320, 1210, 135, 1340, 175));
  // Dressing: wardrobe
  F.add(place(rbox(0.6, 2.2, 1.6, m.teak, 0.02), mx(1150), 1.22, mz(170)));
  F.add(place(rbox(0.5, 0.8, 0.9, m.teak, 0.02), mx(1060), 0.52, mz(440)));
  // Terrace: bar counter, stools, lounge chairs, low table
  F.add(place(rbox(1.7, 1.05, 0.55, m.teak, 0.02), mx(522), 0.65, mz(100)));
  F.add(place(stool(m), mx(478), 0.12, mz(150)));
  F.add(place(stool(m), mx(545), 0.12, mz(150)));
  const loungeA = chair(m);
  loungeA.scale.setScalar(1.15);
  F.add(place(loungeA, mx(475), 0.12, mz(235), 0.6));
  const loungeB = chair(m);
  loungeB.scale.setScalar(1.15);
  F.add(place(loungeB, mx(555), 0.12, mz(235), -0.6));
  const loungeC = chair(m);
  loungeC.scale.setScalar(1.15);
  F.add(place(loungeC, mx(480), 0.12, mz(300), 2.4));
  const loungeD = chair(m);
  loungeD.scale.setScalar(1.15);
  F.add(place(loungeD, mx(550), 0.12, mz(300), -2.4));
  const ctable = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.38, 0.4, 24), m.teak);
  ctable.castShadow = true;
  F.add(place(ctable, mx(512), 0.32, mz(265)));
  // Daybed on the deck
  const daybed = new THREE.Group();
  daybed.add(place(rbox(1.5, 0.3, 2.0, m.cement, 0.04), 0, 0.15, 0));
  daybed.add(place(rbox(1.4, 0.16, 1.9, m.linen, 0.07), 0, 0.38, 0));
  daybed.add(place(rbox(0.55, 0.14, 0.32, m.cushion, 0.06), -0.33, 0.52, 0.7));
  daybed.add(place(rbox(0.55, 0.14, 0.32, m.cushion, 0.06), 0.33, 0.52, 0.7));
  F.add(place(daybed, mx(250), 0.2, mz(408)));
  // Open shower (brass, against stone pillar)
  const os = new THREE.Group();
  os.add(place(rbox(0.5, 2.6, 0.32, m.feature, 0.02), 0, 1.3, 0));
  const op = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 8), m.brass);
  os.add(place(op, 0.3, 1.2, 0.2));
  const oarm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 8), m.brass);
  oarm.rotation.z = Math.PI / 2;
  os.add(place(oarm, 0.55, 2.4, 0.2));
  const ohead = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 24), m.brass);
  os.add(place(ohead, 0.8, 2.36, 0.2));
  F.add(place(os, mx(75), 0.12, mz(455)));
  // Parking: a gravel drive strip, roller door slats
  const drive = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.03, 5.6), m.paver);
  drive.receiveShadow = true;
  F.add(place(drive, mx(250), 0.135, mz(720)));
  const roller = rbox(0.18, 2.2, 3.6, m.steel, 0.01);
  F.add(place(roller, mx(30), 1.22, mz(700)));
  scene.add(F);

  // Planting: palms, hedges, garden beds
  const P = new THREE.Group();
  [
    [mx(60), mz(110), 5.2, 1],
    [mx(70), mz(940), 4.6, 6],
  ].forEach(([x, z, h, s]) => P.add(place(palm(m, h, s), x, 0.12, z)));
  P.add(hedge(m, mx(45), mz(100), mx(45), mz(470), 31));
  P.add(hedge(m, mx(90), mz(96), mx(430), mz(96), 32));
  P.add(hedge(m, mx(45), mz(500), mx(495), mz(500), 33));
  P.add(hedge(m, mx(495), mz(510), mx(495), mz(840), 34));
  P.add(hedge(m, mx(800), mz(920), mx(1490), mz(920), 35));
  P.add(hedge(m, mx(60), mz(960), mx(500), mz(960), 36));
  P.add(hedge(m, mx(300), mz(478), mx(440), mz(478), 37));
  scene.add(P);

  // Roof (lifts away during the tour)
  const roof = new THREE.Group();
  for (const r of ROOF_FOOTPRINTS) {
    const slab = rbox(w(r), 0.22, d(r), m.roof, 0.05);
    slab.position.set(cx(r), 3.15, cz(r));
    roof.add(slab);
  }
  scene.add(roof);

  // Room highlight overlay
  const hlMat = new THREE.MeshBasicMaterial({ color: '#b99a65', transparent: true, opacity: 0, depthWrite: false });
  const hl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), hlMat);
  hl.rotation.x = -Math.PI / 2;
  hl.renderOrder = 2;
  scene.add(hl);
  let hlTarget = 0;

  const highlight = (id: string | null) => {
    const room = id ? ROOMS.find((r) => r.id === id) : null;
    if (!room) {
      hlTarget = 0;
      return;
    }
    hl.scale.set(w(room.rect), d(room.rect), 1);
    hl.position.set(cx(room.rect), 0.2, cz(room.rect));
    hlTarget = 0.28;
  };

  const basePos = water.geometry.attributes.position.array.slice() as Float32Array;
  const update = (t: number) => {
    // Gentle water movement
    const p = water.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = basePos[i * 3];
      const y = basePos[i * 3 + 1];
      p.setZ(i, Math.sin(x * 1.6 + t * 1.2) * 0.015 + Math.cos(y * 2.1 + t) * 0.015);
    }
    p.needsUpdate = true;
    water.geometry.computeVertexNormals();
    hlMat.opacity += (hlTarget - hlMat.opacity) * 0.12;
  };

  return { scene, roof, walls, roomMeshes, highlight, update };
}
