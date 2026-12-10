const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;

/* ---------------- Footer year ---------------- */
document.getElementById('year').textContent = new Date().getFullYear();

/* ---------------- Nav: scrolled state, mobile menu, active link ---------------- */
const nav = document.getElementById('nav');
const menuToggle = document.getElementById('menuToggle');
const navLinks = document.getElementById('navLinks');

const onScrollNav = () => nav.classList.toggle('scrolled', window.scrollY > 40);
window.addEventListener('scroll', onScrollNav, { passive: true });
onScrollNav();

menuToggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
});
navLinks.querySelectorAll('a').forEach((a) =>
  a.addEventListener('click', () => {
    nav.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  })
);

const linkFor = {};
navLinks.querySelectorAll('a[href^="#"]').forEach((a) => (linkFor[a.getAttribute('href').slice(1)] = a));
const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      Object.values(linkFor).forEach((a) => a.classList.remove('active'));
      linkFor[e.target.id]?.classList.add('active');
    });
  },
  { rootMargin: '-45% 0px -50% 0px' }
);
document.querySelectorAll('main section[id]').forEach((s) => sectionObserver.observe(s));

/* ---------------- Reveal on scroll ---------------- */
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        revealObserver.unobserve(e.target);
      }
    });
  },
  { threshold: 0.12 }
);
document.querySelectorAll('.reveal').forEach((el, i) => {
  el.style.transitionDelay = `${(i % 4) * 70}ms`;
  revealObserver.observe(el);
});

/* ---------------- Rotating role words ---------------- */
const rotator = document.getElementById('rotator');
const words = ['scalable web apps', 'REST APIs', 'real-time systems', 'cloud deployments', 'microservices'];
if (!reduceMotion) {
  let w = 0, c = words[0].length, deleting = true;
  const tick = () => {
    if (deleting) {
      c--;
      if (c === 0) { deleting = false; w = (w + 1) % words.length; }
    } else {
      c++;
    }
    rotator.textContent = words[w].slice(0, c) || ' ';
    let delay = deleting ? 45 : 85;
    if (!deleting && c === words[w].length) { deleting = true; delay = 2000; }
    setTimeout(tick, delay);
  };
  setTimeout(tick, 2200);
}

/* ---------------- 3D tilt cards ---------------- */
if (finePointer && !reduceMotion) {
  document.querySelectorAll('.tilt').forEach((card) => {
    const max = card.classList.contains('quote-card') ? 8 : 10;
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      card.classList.add('tilting');
      card.style.setProperty('--ry', `${(x - 0.5) * max}deg`);
      card.style.setProperty('--rx', `${-(y - 0.5) * max}deg`);
      card.style.setProperty('--mx', `${x * 100}%`);
      card.style.setProperty('--my', `${y * 100}%`);
    });
    card.addEventListener('pointerleave', () => {
      card.classList.remove('tilting');
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  });
}

/* ---------------- Cursor glow ---------------- */
const glow = document.querySelector('.cursor-glow');
if (finePointer) {
  window.addEventListener('pointermove', (e) => {
    glow.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
  }, { passive: true });
}

/* ---------------- 3D skill tag sphere ---------------- */
(function tagSphere() {
  const sphere = document.getElementById('tagSphere');
  const tags = [...sphere.children];
  const n = tags.length;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const pts = tags.map((_, i) => {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const phi = i * golden;
    return { x: Math.cos(phi) * r, y, z: Math.sin(phi) * r };
  });

  let radius = sphere.clientWidth * 0.4;
  new ResizeObserver(() => (radius = sphere.clientWidth * 0.4)).observe(sphere);

  let vx = 0.003, vy = 0.004;          // rotation speed (rad / frame)
  let targetVx = vx, targetVy = vy;
  let dragging = false, lastX = 0, lastY = 0;
  let visible = false;

  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(sphere);

  sphere.addEventListener('pointermove', (e) => {
    const r = sphere.getBoundingClientRect();
    if (dragging) {
      targetVy = (e.clientX - lastX) * 0.004;
      targetVx = -(e.clientY - lastY) * 0.004;
      lastX = e.clientX; lastY = e.clientY;
    } else if (e.pointerType === 'mouse') {
      targetVy = ((e.clientX - r.left) / r.width - 0.5) * 0.02;
      targetVx = -((e.clientY - r.top) / r.height - 0.5) * 0.02;
    }
  });
  sphere.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
  window.addEventListener('pointerup', () => { dragging = false; });
  sphere.addEventListener('pointerleave', () => { targetVx = 0.003; targetVy = 0.004; });

  const render = () => {
    vx += (targetVx - vx) * 0.06;
    vy += (targetVy - vy) * 0.06;
    const cx = Math.cos(vx), sx = Math.sin(vx), cy = Math.cos(vy), sy = Math.sin(vy);
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      // rotate around X
      let y = p.y * cx - p.z * sx;
      let z = p.y * sx + p.z * cx;
      // rotate around Y
      const x = p.x * cy + z * sy;
      z = -p.x * sy + z * cy;
      p.x = x; p.y = y; p.z = z;

      const depth = (z + 1) / 2;               // 0 (back) .. 1 (front)
      const scale = 0.6 + depth * 0.6;
      const t = tags[i];
      t.style.transform = `translate(-50%, -50%) translate3d(${x * radius}px, ${y * radius}px, 0) scale(${scale})`;
      t.style.opacity = (0.25 + depth * 0.75).toFixed(2);
      t.style.zIndex = Math.round(depth * 100);
      t.style.filter = depth < 0.35 ? 'blur(1px)' : 'none';
    }
  };

  const loop = () => {
    if (visible || !sphere.dataset.init) { render(); sphere.dataset.init = '1'; }
    if (!reduceMotion) requestAnimationFrame(loop);
  };
  loop();
})();

/* ---------------- Three.js background scene ---------------- */
import('three')
  .then((THREE) => initScene(THREE))
  .catch(() => document.getElementById('bg').remove());

function initScene(THREE) {
  const canvas = document.getElementById('bg');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    canvas.remove();
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x07070b, 0.045);
  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 9);

  const GOLD = 0xf5b84a, GOLD_LIGHT = 0xffd98a, BLUE = 0x6ea8ff;

  // Lights
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  const key = new THREE.PointLight(GOLD_LIGHT, 60, 30);
  key.position.set(4, 3, 5);
  scene.add(key);
  const rim = new THREE.PointLight(BLUE, 40, 30);
  rim.position.set(-5, -2, 2);
  scene.add(rim);

  // Hero object group
  const group = new THREE.Group();
  scene.add(group);

  // Faceted core
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.25, 0),
    new THREE.MeshStandardMaterial({ color: 0x1b1509, metalness: 0.9, roughness: 0.22, flatShading: true, emissive: 0x2a1a04, emissiveIntensity: 0.4 })
  );
  group.add(core);

  // Wireframe shell
  const shell = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.85, 1)),
    new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.55 })
  );
  group.add(shell);

  // Glowing vertex points on the shell
  const shellPoints = new THREE.Points(
    new THREE.IcosahedronGeometry(1.85, 1),
    new THREE.PointsMaterial({ color: GOLD_LIGHT, size: 0.07, transparent: true, opacity: 0.9 })
  );
  group.add(shellPoints);

  // Orbit rings
  const ringA = new THREE.Mesh(
    new THREE.TorusGeometry(2.7, 0.012, 12, 220),
    new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.6 })
  );
  ringA.rotation.x = Math.PI / 2.4;
  group.add(ringA);
  const ringB = new THREE.Mesh(
    new THREE.TorusGeometry(3.2, 0.008, 12, 220),
    new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0.45 })
  );
  ringB.rotation.set(Math.PI / 3, Math.PI / 5, 0);
  group.add(ringB);

  // Orbiting nodes (think: machines/services connected to one backend)
  const nodes = [];
  const nodeGeo = new THREE.OctahedronGeometry(0.11, 0);
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(
      nodeGeo,
      new THREE.MeshStandardMaterial({ color: i % 2 ? BLUE : GOLD_LIGHT, emissive: i % 2 ? BLUE : GOLD, emissiveIntensity: 0.8, metalness: 0.5, roughness: 0.3 })
    );
    m.userData = { r: 2.3 + Math.random() * 1.2, speed: 0.25 + Math.random() * 0.35, phase: (i / 7) * Math.PI * 2, tilt: (Math.random() - 0.5) * 1.4 };
    nodes.push(m);
    group.add(m);
  }
  // Lines from core to nodes
  const linkGeo = new THREE.BufferGeometry();
  const linkPos = new Float32Array(nodes.length * 6);
  linkGeo.setAttribute('position', new THREE.BufferAttribute(linkPos, 3));
  const links = new THREE.LineSegments(linkGeo, new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.18 }));
  group.add(links);

  // Star / dust field
  const STARS = window.innerWidth < 760 ? 900 : 1800;
  const starPos = new Float32Array(STARS * 3);
  for (let i = 0; i < STARS; i++) {
    const r = 6 + Math.random() * 22;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    starPos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
    starPos[i * 3 + 2] = r * Math.cos(ph) - 6;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe9dcc0, size: 0.035, transparent: true, opacity: 0.7, sizeAttenuation: true }));
  scene.add(stars);

  // Layout per screen size
  let baseX = 2.6, baseY = 0, baseScale = 1;
  const layout = () => {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (w < 760) { baseX = 0; baseY = 1.7; baseScale = 0.62; }
    else if (w < 1100) { baseX = 2.1; baseY = 0.2; baseScale = 0.8; }
    else { baseX = 2.6; baseY = 0; baseScale = 1; }
  };
  layout();
  window.addEventListener('resize', layout);

  // Input
  const mouse = { x: 0, y: 0 }, smooth = { x: 0, y: 0 };
  window.addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  let scrollP = 0;
  const onScroll = () => { scrollP = Math.min(window.scrollY / window.innerHeight, 1.6); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const clock = new THREE.Clock();
  const tmp = new THREE.Vector3();

  const frame = () => {
    const t = clock.getElapsedTime();
    smooth.x += (mouse.x - smooth.x) * 0.05;
    smooth.y += (mouse.y - smooth.y) * 0.05;

    const p = Math.min(scrollP, 1);
    // After the hero, the object drifts back and centres, becoming a quiet backdrop
    group.position.set(baseX * (1 - p * 0.9), baseY + Math.sin(t * 0.8) * 0.12 + p * 0.6, -p * 4);
    group.scale.setScalar(baseScale);
    group.rotation.y = t * 0.15 + smooth.x * 0.5 + scrollP * 1.4;
    group.rotation.x = smooth.y * 0.3 + scrollP * 0.5;

    core.rotation.y = -t * 0.4;
    core.rotation.z = t * 0.2;
    shell.rotation.y = shellPoints.rotation.y = t * 0.1;
    ringA.rotation.z = t * 0.25;
    ringB.rotation.z = -t * 0.18;

    nodes.forEach((m, i) => {
      const d = m.userData;
      const a = t * d.speed + d.phase;
      m.position.set(Math.cos(a) * d.r, Math.sin(a * 1.3) * d.tilt, Math.sin(a) * d.r);
      m.rotation.x = m.rotation.y = t * 1.5;
      tmp.copy(m.position);
      linkPos.set([0, 0, 0, tmp.x, tmp.y, tmp.z], i * 6);
    });
    linkGeo.attributes.position.needsUpdate = true;

    stars.rotation.y = t * 0.01 + smooth.x * 0.05;
    stars.rotation.x = smooth.y * 0.03;

    camera.position.x += (smooth.x * 0.6 - camera.position.x) * 0.05;
    camera.position.y += (-smooth.y * 0.4 - camera.position.y) * 0.05;
    camera.lookAt(0, 0, 0);

    canvas.style.opacity = String(1 - Math.min(scrollP, 1) * 0.55);
    renderer.render(scene, camera);
  };

  if (reduceMotion) {
    frame();
    window.addEventListener('resize', frame);
    window.addEventListener('scroll', frame, { passive: true });
  } else {
    renderer.setAnimationLoop(frame);
  }
}
