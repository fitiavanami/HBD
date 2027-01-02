import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { createPlushAlien } from "./stitch.js";

// ====== À PERSONNALISER ======
// Photos dans /public/photos. Chaque entrée = une double page (photo à gauche, vœu à droite).
const CONFIG = {
  name: "Mendrika Rasolofomanana",
  age: 30, // mets 0 pour cacher la carte
  pages: [
    {
      photo: "/photos/1.jpg",
      label: "Notre belle tribu",
      wish: "Que cette nouvelle année t’offre encore mille fous rires, de beaux moments en famille et des souvenirs à chérir.",
    },
    {
      photo: "/photos/2.jpg",
      label: "À la découverte du monde",
      wish: "Continue de découvrir le monde avec curiosité : chaque aventure à tes côtés devient un souvenir précieux.",
    },
    {
      photo: "/photos/3.jpg",
      label: "Notre escapade au soleil",
      wish: "Je te souhaite une année aussi lumineuse que cette journée, remplie de voyages, de douceur et de bonheur partagé.",
    },
    {
      photo: "/photos/4.jpg",
      label: "Des instants qui nous ressemblent",
      wish: "Que l’amour, la complicité et les petites aventures continuent d’illuminer chacune de tes années.",
    },
    {
      photo: "/photos/5.jpg",
      label: "La magie d’un soir d’été",
      wish: "Joyeux anniversaire ! Merci pour tous ces beaux souvenirs ; que la suite de ton histoire soit encore plus belle.",
    },
  ],
};
// =============================

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const m = CONFIG.pages.length;
const loadingStarted = performance.now();

/* ---------- Pages de l'album (canvas) ---------- */
const PW = 512,
  PH = 692;
function wrap(g, text, x, y, maxW, lh) {
  let line = "";
  for (const w of text.split(" ")) {
    const t = line ? line + " " + w : w;
    if (g.measureText(t).width > maxW && line) {
      g.fillText(line, x, y);
      y += lh;
      line = w;
    } else line = t;
  }
  g.fillText(line, x, y);
}
function drawFace(g, kind, d, side, i, img) {
  g.fillStyle = "#fbf4e4";
  g.fillRect(0, 0, PW, PH);
  g.textAlign = "center";
  if (kind === "photo") {
    const x = 46,
      y = 80,
      w = 420,
      h = 430;
    g.save();
    g.shadowColor = "rgba(40,30,10,.3)";
    g.shadowBlur = 16;
    g.shadowOffsetY = 6;
    g.fillStyle = "#fff";
    g.fillRect(x - 12, y - 12, w + 24, h + 24);
    g.restore();
    if (img) {
      const s = Math.min(w / img.width, h / img.height);
      const dw = img.width * s,
        dh = img.height * s;
      g.fillStyle = "#eee6d8";
      g.fillRect(x, y, w, h);
      g.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    } else {
      const gr = g.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, "#a9d8f2");
      gr.addColorStop(1, "#4a87e2");
      g.fillStyle = gr;
      g.fillRect(x, y, w, h);
      g.fillStyle = "#fff";
      g.font = "500 26px Outfit, sans-serif";
      g.fillText("Ajoute public" + d.photo, PW / 2, y + h / 2);
    }
    g.fillStyle = "rgba(227,169,207,.75)";
    for (const [tx, ty, r] of [
      [x + 10, y - 6, -0.6],
      [x + w - 10, y - 6, 0.6],
    ]) {
      g.save();
      g.translate(tx, ty);
      g.rotate(r);
      g.fillRect(-36, -12, 72, 24);
      g.restore();
    }
    g.fillStyle = "#16335f";
    g.font = "500 42px Caveat, cursive";
    g.fillText(d.label || "", PW / 2, 590);
    g.font = "400 20px Outfit, sans-serif";
    g.fillStyle = "#9aa3bd";
    g.fillText(String(i + 1), PW / 2, PH - 28);
  } else if (kind === "wish") {
    g.fillStyle = "#e0705a";
    g.font = '400 34px "Bodoni Moda", serif';
    g.fillText("Mon vœu", PW / 2, 120);
    g.font = "400 40px Outfit, sans-serif";
    g.fillText("♥", PW / 2, 175);
    g.fillStyle = "#16335f";
    g.font = "500 46px Caveat, cursive";
    wrap(g, d.wish || "", PW / 2, 270, 400, 60);
    g.font = "400 20px Outfit, sans-serif";
    g.fillStyle = "#9aa3bd";
    g.fillText(String(i + 1), PW / 2, PH - 28);
  } else {
    g.fillStyle = "#254aa8";
    g.font = '400 40px "Bodoni Moda", serif';
    wrap(g, CONFIG.name, PW / 2, 300, 440, 48);
    g.fillStyle = "#16335f";
    g.font = "500 46px Caveat, cursive";
    wrap(g, "veut dire famille. Personne n’est oublié.", PW / 2, 380, 380, 58);
  }
  const sg =
    side === "L"
      ? g.createLinearGradient(PW, 0, PW - 80, 0)
      : g.createLinearGradient(0, 0, 80, 0);
  sg.addColorStop(0, "rgba(60,50,30,.2)");
  sg.addColorStop(1, "rgba(60,50,30,0)");
  g.fillStyle = sg;
  g.fillRect(0, 0, PW, PH);
}
function faceTex(kind, d, side, i) {
  const c = document.createElement("canvas");
  c.width = PW;
  c.height = PH;
  const g = c.getContext("2d"),
    tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const draw = (img) => {
    drawFace(g, kind, d, side, i, img);
    tex.needsUpdate = true;
  };
  draw(null);
  if (kind === "photo" && d.photo) {
    const im = new Image();
    im.onload = () => draw(im);
    im.src = d.photo;
  }
  return tex;
}

/* ---------- Scène ---------- */
function init() {
  const container = document.getElementById("scene");
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  camera.position.set(0, 0.9, 10);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.3, 0);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.minDistance = 6;
  controls.maxDistance = 15;
  controls.minPolarAngle = 1.1;
  controls.maxPolarAngle = 1.85;
  controls.minAzimuthAngle = -0.8;
  controls.maxAzimuthAngle = 0.8;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9fc3e0, 1.1));
  const key = new THREE.DirectionalLight(0xfff4e6, 2.2);
  key.position.set(3, 5, 6);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xbcd8ff, 0.7);
  fill.position.set(-4, 2, 4);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xcfe8ff, 1.4);
  rim.position.set(0, 3, -5);
  scene.add(rim);

  const rig = new THREE.Group();
  scene.add(rig);
  const PWB = 0.85,
    PHB = 1.15;
  const alien = createPlushAlien({ holdingBook: true });
  alien.scale.setScalar(0.8);
  alien.position.y = -1.25;
  rig.add(alien);

  /* ---------- Album ---------- */
  const book = new THREE.Group();
  book.rotation.x = -0.12;
  book.position.z = 0.55;
  alien.userData.handAnchor.add(book);
  const paper = (map) =>
    new THREE.MeshStandardMaterial({
      map,
      color: map ? 0xffffff : 0xfbf4e4,
      roughness: 1,
    });
  const cover = new THREE.Mesh(
    new THREE.BoxGeometry(PWB * 2 + 0.14, PHB + 0.14, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xe0705a, roughness: 0.7 }),
  );
  cover.position.z = -0.04;
  book.add(cover);
  const spine = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, PHB + 0.14, 0.07),
    new THREE.MeshStandardMaterial({ color: 0xb4513d, roughness: 0.7 }),
  );
  spine.position.z = -0.03;
  book.add(spine);
  const pg = new THREE.PlaneGeometry(PWB, PHB);
  const geoR = pg.clone().translate(PWB / 2, 0, 0);
  const geoB = pg
    .clone()
    .rotateY(Math.PI)
    .translate(PWB / 2, 0, 0);
  const baseL = new THREE.Mesh(
    pg.clone().translate(-PWB / 2, 0, 0),
    paper(faceTex("photo", CONFIG.pages[0], "L", 0)),
  );
  book.add(baseL);
  book.add(new THREE.Mesh(geoR, paper(null)));
  const leaves = CONFIG.pages.map((p, j) => {
    const g = new THREE.Group();
    book.add(g);
    const back =
      j + 1 < m
        ? faceTex("photo", CONFIG.pages[j + 1], "L", j + 1)
        : faceTex("end", {}, "L", 0);
    g.add(
      new THREE.Mesh(geoR, paper(faceTex("wish", p, "R", j))),
      new THREE.Mesh(geoB, paper(back)),
    );
    return { g, j, t: 0, target: 0 };
  });

  const giftVideos = [
    {
      url: "/videos/video1.mp4",
      color: 0xec7894,
      ribbon: 0xffe8a3,
      size: 0.5,
      position: [-2.55, 1.1, 0.95],
      mobilePosition: [1.15, 2.4, 0.95],
    },
    {
      url: "/videos/video2.mp4",
      color: 0x7d8ee8,
      ribbon: 0xffd66b,
      size: 0.43,
      position: [-3.15, 1.45, 0.7],
      mobilePosition: [1.35, 1.85, 0.7],
    },
    {
      url: "/videos/video3.mp4", // Vérifie si le fichier s'appelle vraiment video.mp4 ou video3.mp4
      color: 0x61bca9,
      ribbon: 0xffe8a3,
      size: 0.46,
      position: [-3.55, 0.9, 0.9],
      mobilePosition: [1.15, 1.25, 0.9],
    },
    {
      url: "/videos/video.mp4", // À adapter selon ton vrai nom de fichier
      color: 0x61bca9,
      ribbon: 0xffe8a3,
      size: 0.46,
      position: [-4.1, 0.5, 0.5],
      mobilePosition: [0.85, 0.85, 0.9],
    },
  ];
  const gifts = giftVideos.map((gift, i) => {
    const box = new THREE.Group();
    const size = gift.size;
    const boxMaterial = new THREE.MeshStandardMaterial({
      color: gift.color,
      roughness: 0.55,
    });
    const ribbonMaterial = new THREE.MeshStandardMaterial({
      color: gift.ribbon,
      roughness: 0.4,
      metalness: 0.08,
    });
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(size, size, size),
      boxMaterial,
    );
    body.position.y = size / 2;
    box.add(body);
    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(size * 1.18, size * 0.18, size * 1.18),
      boxMaterial,
    );
    lid.position.y = size * 1.08;
    box.add(lid);
    const verticalRibbon = new THREE.Mesh(
      new THREE.BoxGeometry(size * 0.15, size * 1.2, size * 1.03),
      ribbonMaterial,
    );
    verticalRibbon.position.y = size * 0.56;
    box.add(verticalRibbon);
    const horizontalRibbon = new THREE.Mesh(
      new THREE.BoxGeometry(size * 1.03, size * 0.13, size * 1.03),
      ribbonMaterial,
    );
    horizontalRibbon.position.y = size * 0.56;
    box.add(horizontalRibbon);
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(
        new THREE.TorusGeometry(size * 0.16, size * 0.05, 8, 16),
        ribbonMaterial,
      );
      loop.position.set(side * size * 0.13, size * 1.27, 0);
      box.add(loop);
    }
    box.position.set(...gift.position);
    box.rotation.y = (i - 1) * 0.18;
    box.userData.videoUrl = gift.url;
    box.userData.baseY = gift.position[1];
    box.userData.phase = i * 1.7;
    box.userData.guideOffset = new THREE.Vector3(0, size * 0.55, 0);
    box.userData.desktopPosition = gift.position;
    box.userData.mobilePosition = gift.mobilePosition;
    rig.add(box);
    return box;
  });

  /* ---------- Interface ---------- */
  let idx = 0;
  const $ = (s) => document.getElementById(s);
  const albumDialog = $("albumDialog");
  let albumPage = 0;
  const updateAlbumReader = () => {
    const page = CONFIG.pages[albumPage];
    $("albumPhoto").src = page.photo;
    $("albumPhoto").alt = page.label;
    $("albumCaption").textContent = CONFIG.age
      ? `${CONFIG.name} · ${CONFIG.age} ans`
      : CONFIG.name;
    $("albumTitle").textContent = page.label;
    $("albumWish").textContent = page.wish;
    $("albumPageCount").textContent = `${albumPage + 1} / ${m}`;
    $("albumPrev").disabled = albumPage === 0;
    $("albumNext").disabled = albumPage === m - 1;
  };
  const openAlbum = () => {
    albumPage = Math.min(idx, m - 1);
    updateAlbumReader();
    albumDialog.showModal();
    $("albumClose").focus();
  };
  $("albumClose").onclick = () => albumDialog.close();
  $("albumPrev").onclick = () => {
    if (albumPage > 0) {
      albumPage--;
      updateAlbumReader();
    }
  };
  $("albumNext").onclick = () => {
    if (albumPage < m - 1) {
      albumPage++;
      updateAlbumReader();
    }
  };
  albumDialog.addEventListener("click", (e) => {
    if (e.target === albumDialog) albumDialog.close();
  });
  const ghost = $("ghost"),
    ghostName = CONFIG.name.toUpperCase();
  ghost.replaceChildren(
    ...Array.from({ length: 3 }, () => {
      const copy = document.createElement("span");
      copy.textContent = ghostName;
      return copy;
    }),
  );
  ghost.style.fontSize = `min(${(150 / CONFIG.name.length).toFixed(1)}vw, 19rem)`;
  $("tag").textContent = CONFIG.age
    ? `${CONFIG.name} · ${CONFIG.age} ans`
    : CONFIG.name;
  $("cPhotos").textContent = `${m} photos`;
  if (CONFIG.age) $("cAge").querySelector("strong").textContent = CONFIG.age;
  else $("cAge").style.display = "none";
  const ui = () => {
    $("prev").disabled = idx === 0;
    $("next").disabled = idx === m;
    $("cPage").textContent = `Page ${idx + 1} sur ${m + 1}`;
    $("cTitle").textContent = idx < m ? CONFIG.pages[idx].label : CONFIG.name;
    $("cWish").textContent =
      idx < m ? CONFIG.pages[idx].wish : "Personne n’est oublié.";
  };
  const next = () => {
    if (idx < m) {
      leaves[idx].target = 1;
      idx++;
      ui();
    }
  };
  const prev = () => {
    if (idx > 0) {
      idx--;
      leaves[idx].target = 0;
      ui();
    }
  };
  $("next").onclick = next;
  $("prev").onclick = prev;
  addEventListener("keydown", (e) => {
    if (albumDialog.open) {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        $("albumNext").click();
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        $("albumPrev").click();
      }
      return;
    }
    if (e.key === "ArrowRight") next();
    if (e.key === "ArrowLeft") prev();
  });
  ui();

  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let down = null,
    clickTimer = null;
  const setPointerRay = (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1,
    );
    ray.setFromCamera(pointer, camera);
  };
  const interactionArrows = $("interactionArrows");
  const bookArrow = $("bookArrow");
  const giftArrow = $("giftArrow");
  const bookHint = document.querySelector(".album-hint");
  const giftHint = $("giftHint");
  const projectedPosition = (object, bounds, offset) => {
    const position = offset
      ? object.localToWorld(offset.clone())
      : object.getWorldPosition(new THREE.Vector3());
    const point = position.project(camera);
    return {
      x: ((point.x + 1) * bounds.width) / 2,
      y: ((1 - point.y) * bounds.height) / 2,
    };
  };
  const drawGuideArrow = (path, label, object, bounds, offset) => {
    const labelBounds = label.getBoundingClientRect();
    const startX = labelBounds.left + labelBounds.width / 2 - bounds.left;
    const startY = labelBounds.top + labelBounds.height / 2 - bounds.top;
    const end = projectedPosition(object, bounds, offset);
    const bend = -Math.min(76, Math.abs(end.x - startX) * 0.16);
    const dx = end.x - startX;
    path.setAttribute(
      "d",
      `M ${startX} ${startY} C ${startX + dx * 0.35} ${startY + bend}, ${startX + dx * 0.72} ${end.y + bend * 0.35}, ${end.x} ${end.y}`,
    );
  };
  const updateInteractionArrows = () => {
    const bounds = container.getBoundingClientRect();
    interactionArrows.setAttribute(
      "viewBox",
      `0 0 ${bounds.width} ${bounds.height}`,
    );
    drawGuideArrow(bookArrow, bookHint, book, bounds);
    drawGuideArrow(
      giftArrow,
      giftHint,
      gifts[1],
      bounds,
      gifts[1].userData.guideOffset,
    );
  };
  renderer.domElement.addEventListener("pointerdown", (e) => {
    down = [e.clientX, e.clientY];
  });
  renderer.domElement.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) {
      down = null;
      return;
    }
    down = null;
    setPointerRay(e);
    const clickedGift = gifts.find(
      (gift) => ray.intersectObject(gift, true).length > 0,
    );
    if (clickedGift) {
      const videoWindow = window.open(clickedGift.userData.videoUrl, "_blank");
      if (videoWindow) videoWindow.opener = null;
      else
        console.error(
          "Impossible d’ouvrir la vidéo. Autorisez les fenêtres pop-up pour ce site.",
        );
      return;
    }
    if (ray.intersectObject(book, true).length === 0) return;
    if (clickTimer) {
      clearTimeout(clickTimer);
      clickTimer = null;
      openAlbum();
      return;
    }
    clickTimer = setTimeout(() => {
      clickTimer = null;
      next();
    }, 350);
  });

  const resize = () => {
    const w = container.clientWidth,
      h = container.clientHeight,
      a = w / h;
    renderer.setSize(w, h);
    camera.aspect = a;
    camera.position.z = a < 0.8 ? 15 : a < 1.2 ? 12 : 10;
    camera.updateProjectionMatrix();
    gifts.forEach((gift) => {
      const position =
        a < 0.8 ? gift.userData.mobilePosition : gift.userData.desktopPosition;
      gift.position.set(...position);
      gift.userData.baseY = position[1];
    });
  };
  new ResizeObserver(resize).observe(container);
  resize();

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = clock.getDelta(),
      t = clock.elapsedTime;
    if (!reduceMotion) {
      rig.position.y = Math.sin(t * 1.6) * 0.04;
      rig.rotation.y = Math.sin(t * 0.5) * 0.07;
    }
    alien.userData.update(reduceMotion ? 0 : t);
    if (!reduceMotion) {
      for (const gift of gifts) {
        gift.position.y =
          gift.userData.baseY + Math.sin(t * 1.3 + gift.userData.phase) * 0.035;
      }
    }
    for (const L of leaves) {
      L.t += (L.target - L.t) * Math.min(1, dt * 5);
      if (Math.abs(L.target - L.t) < 0.003) L.t = L.target;
      L.g.rotation.y = -Math.PI * L.t;
      L.g.position.z = THREE.MathUtils.lerp(
        0.004 * (m - L.j),
        0.004 * (L.j + 1),
        THREE.MathUtils.smoothstep(L.t, 0.25, 0.75),
      );
    }
    controls.update();
    updateInteractionArrows();
    renderer.render(scene, camera);
  });
}

function hideLoadingScreen() {
  document.body.classList.add("is-ready");
  document.querySelector(".frame").inert = false;
  document.getElementById("loading").classList.add("is-hidden");
}

function showLoadingError(error) {
  console.error("Impossible de préparer l’album.", error);
  const loading = document.getElementById("loading");
  loading.classList.add("has-error");
  loading.setAttribute("role", "alert");
  loading.querySelector(".loading-title").textContent =
    "Le chargement a échoué";
  document.getElementById("loadingMessage").textContent =
    "Actualisez la page pour réessayer.";
}

Promise.all(
  ['400 30px "Bodoni Moda"', "500 30px Caveat", "400 20px Outfit"].map((f) =>
    document.fonts.load(f),
  ),
)
  .catch(() => {})
  .then(() => {
    init();
    const remaining = Math.max(0, 1800 - (performance.now() - loadingStarted));
    return new Promise((resolve) => setTimeout(resolve, remaining));
  })
  .then(hideLoadingScreen)
  .catch(showLoadingError);
