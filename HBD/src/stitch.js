// Créature extraterrestre originale en peluche, sans modèle externe.
import * as THREE from 'three';

const C = {
  blue: 0x3f86d8,
  blueDark: 0x2f629f,
  cyan: 0x63c9c4,
  earInner: 0x9781ce,
  nose: 0x182338,
  pad: 0x356486,
  black: 0x111b2b,
  line: 0x284b70,
  muzzle: 0xa6e2d5,
  iris: 0xf2bd65,
};

/* ---------- Texture de poils très légère (effet peluche) ---------- */
function makeFurTexture(size = 256) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#808080';
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 7000; i++) {
    const x = Math.random() * size, y = Math.random() * size;
    const l = 3 + Math.random() * 5, a = Math.random() * Math.PI;
    const v = 100 + Math.random() * 90;
    g.strokeStyle = `rgba(${v},${v},${v},0.5)`;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 3);
  return t;
}

/* ---------- Utilitaires ---------- */
const SPHERE = new THREE.SphereGeometry(1, 48, 32);
const OUTLINE = new THREE.MeshBasicMaterial({ color: C.line, side: THREE.BackSide });

// Ellipsoïde (+ contour noir "dessin animé" optionnel)
function blob(mat, [sx, sy, sz], [x, y, z] = [0, 0, 0], outline = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const m = new THREE.Mesh(SPHERE, mat);
  m.scale.set(sx, sy, sz);
  g.add(m);
  if (outline) {
    const o = new THREE.Mesh(SPHERE, OUTLINE);
    o.scale.set(sx + outline, sy + outline, sz + outline);
    g.add(o);
  }
  return g;
}

function cone(mat, radius, height, pos, rot = [0, 0, 0]) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 12), mat);
  m.position.set(...pos);
  m.rotation.set(...rot);
  return m;
}

// Oreille : s'élargit vers le bout, bout arrondi. t0/t1 = portion du profil (pour l'intérieur rose)
function earGeometry(length, t0 = 0, t1 = 1, k = 1) {
  const radius = (t) => 0.18 + 0.36 * Math.pow(t, 0.7);
  const pts = [new THREE.Vector2(0, t0 * length)];
  const n = 30;
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n;
    const u = i / n;
    const cap = u > 0.88 ? Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.88) / 0.12, 2))) : 1;
    pts.push(new THREE.Vector2(Math.max(radius(t) * k * cap, 0.0001), t * length));
  }
  return new THREE.LatheGeometry(pts, 32);
}

const HEAD = [1.25, 0.95, 0.95]; // rayons de la tête
function onHead(x, y, off = 0.012) {
  const z = HEAD[2] * Math.sqrt(Math.max(0, 1 - (x / HEAD[0]) ** 2 - (y / HEAD[1]) ** 2));
  return new THREE.Vector3(x, y, z + off);
}
function tube(points, radius, mat) {
  return new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 48, radius, 8), mat);
}

/* ---------- Le personnage ---------- */
export function createPlushAlien({ holdingBook = false } = {}) {
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig); // les pieds touchent y ≈ 0

  const fur = makeFurTexture();
  const furMat = (color) => new THREE.MeshStandardMaterial({
    color, roughness: 0.95, bumpMap: fur, bumpScale: fur ? 0.35 : 0,
  });
  const smooth = (color, r = 0.3) => new THREE.MeshStandardMaterial({ color, roughness: r });

  const skin = furMat(C.blue);
  const skinDark = furMat(C.blueDark);
  const cyan = furMat(C.cyan);
  const muzzle = furMat(C.muzzle);
  const earIn = furMat(C.earInner);
  const lineMat = new THREE.MeshStandardMaterial({ color: C.line, roughness: 0.6 });
  const irisMat = smooth(C.iris, 0.24);

  /* ----- Torse : corps bleu + bande claire au centre de la poitrine ----- */
  const torso = new THREE.Group();
  rig.add(torso);
  torso.add(blob(skin, [1.05, 1.2, 0.85], [0, 1.15, -0.05]));
  torso.add(blob(cyan, [0.52, 0.65, 0.3], [0, 1.25, 0.6]));
  // petite touffe de poils sombres sur le poitrail
  torso.add(cone(skinDark, 0.04, 0.26, [0, 1.72, 0.9], [0.35, 0, 0]));
  torso.add(cone(skinDark, 0.035, 0.22, [-0.07, 1.68, 0.9], [0.3, 0, 0.5]));
  torso.add(cone(skinDark, 0.035, 0.22, [0.07, 1.68, 0.9], [0.3, 0, -0.5]));
  torso.add(blob(skin, [0.22, 0.22, 0.5], [0, 0.35, -0.95])); // queue

  /* ----- Tête ----- */
  const head = new THREE.Group();
  head.position.set(0, 2.9, 0.1);
  rig.add(head);
  head.add(blob(skin, HEAD, [0, 0, 0], 0.035));
  head.add(blob(muzzle, [0.82, 0.5, 0.5], [0, -0.78, 0.48]));

  const noseMat = smooth(C.nose, 0.25);
  head.add(cone(noseMat, 0.22, 0.3, [0, -0.12, 0.88], [Math.PI, 0, 0]));
  head.add(blob(smooth(0x879db0, 0.18), [0.06, 0.035, 0.025], [-0.07, -0.02, 1.17]));

  // Sourire courbé et taches de rousseur pour une expression distincte.
  const smile = [];
  for (let i = 0; i <= 18; i++) {
    const x = -0.68 + (1.36 * i) / 18;
    const y = -0.72 + 0.13 * Math.pow(x / 0.68, 4);
    const q = 1 - (x / 0.82) ** 2 - ((y + 0.78) / 0.5) ** 2;
    smile.push(new THREE.Vector3(x, y, 0.48 + 0.5 * Math.sqrt(Math.max(0, q)) + 0.025));
  }
  head.add(tube(smile, 0.018, lineMat));
  const freckles = furMat(C.blueDark);
  for (const s of [-1, 1]) {
    for (const [x, y] of [[0.52, -0.69], [0.62, -0.74], [0.53, -0.84]]) {
      const q = 1 - (x / 0.82) ** 2 - ((y + 0.78) / 0.5) ** 2;
      const z = 0.48 + 0.5 * Math.sqrt(Math.max(0, q)) + 0.03;
      head.add(blob(freckles, [0.025, 0.025, 0.025], [s * x, y, z]));
    }
  }

  // Iris ambrés et pupilles verticales pour un regard original.
  const eyes = [];
  const eyeMat = smooth(C.black, 0.12);
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const s of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(s * 0.72, 0.06, 0.7);
    eye.rotation.set(0, s * 0.55, s * -0.12);
    eye.add(blob(cyan, [0.4, 0.5, 0.1], [0, 0, 0], 0.02));
    eye.add(blob(irisMat, [0.27, 0.35, 0.1], [0, -0.01, 0.045]));
    eye.add(blob(eyeMat, [0.16, 0.26, 0.08], [0, -0.02, 0.12]));
    const hl = blob(white, [0.075, 0.075, 0.03], [-s * 0.1, 0.13, 0.2]);
    eye.add(hl);
    head.add(eye);
    eyes.push(eye);
    // sourcil
    const brow = [];
    for (let i = 0; i <= 8; i++) {
      const x = s * (0.3 + (0.62 * i) / 8);
      const y = 0.68 + 0.05 * Math.sin((i / 8) * Math.PI) - 0.04 * (i / 8);
      brow.push(onHead(x, y, 0.015));
    }
    head.add(tube(brow, 0.012, lineMat));
  }

  const antenna = [
    new THREE.Vector3(-0.12, 0.88, 0.08),
    new THREE.Vector3(-0.16, 1.16, 0.12),
    new THREE.Vector3(0.02, 1.38, 0.15),
    new THREE.Vector3(0.2, 1.42, 0.18),
  ];
  head.add(tube(antenna, 0.045, skinDark));
  head.add(blob(irisMat, [0.13, 0.13, 0.13], [0.2, 1.42, 0.18]));

  // Oreilles asymétriques pour donner au personnage sa propre silhouette.
  const ears = [];
  for (const s of [-1, 1]) {
    const length = s < 0 ? 2.3 : 1.85;
    const pivot = new THREE.Group();
    pivot.position.set(s * 1.1, -0.18, -0.1);
    const base = { z: s < 0 ? 0.62 : -0.88, x: s < 0 ? -0.08 : 0.04 };
    pivot.rotation.set(base.x, 0, base.z);
    const outerGeo = earGeometry(length);
    const innerGeo = earGeometry(length, 0.3, 0.92, 0.8);
    const outer = new THREE.Mesh(outerGeo, skin);
    outer.scale.set(1, 1, 0.3);
    const rim = new THREE.Mesh(outerGeo, OUTLINE);
    rim.scale.set(1.05, 1.01, 0.34);
    const inner = new THREE.Mesh(innerGeo, earIn);
    inner.scale.set(1, 1, 0.34);
    inner.position.z = 0.055;
    pivot.add(outer, rim, inner);
    head.add(pivot);
    ears.push({ pivot, base, s });
  }

  /* ----- Bras : gros, le long de la poitrine, bout arrondi sous le menton ----- */
  const arms = [];
  const clawMat = furMat(C.blueDark);
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(s * (holdingBook ? 0.86 : 0.66), 2.0, 0.6);
    const limb = new THREE.Group();
    limb.position.y = -0.85;
    limb.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 1.0, 10, 24), skin));
    const ol = new THREE.Mesh(new THREE.CapsuleGeometry(0.385, 1.0, 10, 24), OUTLINE);
    limb.add(ol);
    shoulder.add(limb);
    // main + griffes (visibles seulement quand il tient l'album)
    const hand = new THREE.Group();
    hand.position.set(0, -1.65, 0.12);
    hand.add(blob(skin, [0.3, 0.3, 0.3]));
    for (let i = -1; i <= 1; i++) {
      hand.add(cone(clawMat, 0.045, 0.22, [i * 0.12, -0.3, 0.08], [0.3, 0, i * 0.2]));
    }
    hand.visible = false;
    shoulder.add(hand);
    rig.add(shoulder);
    arms.push({ pivot: shoulder, hand, s });
  }

  /* ----- Jambes et pieds : plantes vers nous, coussinets foncés ----- */
  const padMat = smooth(C.pad, 0.5);
  for (const s of [-1, 1]) {
    rig.add(blob(skin, [0.55, 0.5, 0.8], [s * 1.05, 0.6, 0.3], 0.03));
    const foot = new THREE.Group();
    foot.position.set(s * 1.18, 0.42, 1.0);
    foot.rotation.set(-0.15, s * 0.15, 0);
    foot.add(blob(skin, [0.52, 0.44, 0.46], [0, 0, 0], 0.03));
    foot.add(blob(padMat, [0.3, 0.22, 0.06], [0, -0.1, 0.42], 0.015));   // grand coussinet
    foot.add(blob(padMat, [0.1, 0.1, 0.05], [-0.27, 0.2, 0.4], 0.012));  // orteils
    foot.add(blob(padMat, [0.1, 0.1, 0.05], [0, 0.27, 0.41], 0.012));
    foot.add(blob(padMat, [0.1, 0.1, 0.05], [0.27, 0.2, 0.4], 0.012));
    rig.add(foot);
  }

  /* ----- Album : point d'accroche devant les mains ----- */
  const handAnchor = new THREE.Object3D();
  handAnchor.position.set(0, 1.2, 2.05);
  rig.add(handAnchor);

  function setPose(name) {
    for (const { pivot, hand, s } of arms) {
      if (name === 'book') {
        pivot.rotation.set(-1.0, 0, -s * 0.1);
        hand.visible = true;
      } else {
        pivot.rotation.set(0, 0, 0);
        hand.visible = false;
      }
    }
  }
  setPose(holdingBook ? 'book' : 'rest');

  root.traverse((o) => { if (o.isMesh && o.material !== OUTLINE) { o.castShadow = true; o.receiveShadow = true; } });

  /* ----- Animation : respiration, clignement, oreilles, regard ----- */
  root.userData = {
    handAnchor,
    setPose, // 'rest' | 'book'
    update(t) {
      torso.scale.y = 1 + 0.012 * Math.sin(t * 1.8);
      head.rotation.y = Math.sin(t * 0.4) * 0.1;
      head.rotation.z = Math.sin(t * 0.6) * 0.03;
      for (const { pivot, base, s } of ears) {
        pivot.rotation.z = base.z + Math.sin(t * 1.3 + s) * 0.035;
        pivot.rotation.x = base.x + Math.sin(t * 0.9 + s * 2) * 0.025;
      }
      const ph = t % 4.2;
      const k = ph < 0.16 ? Math.max(0.08, Math.abs(ph - 0.08) / 0.08) : 1;
      for (const e of eyes) e.scale.y = k;
    },
  };
  return root;
}