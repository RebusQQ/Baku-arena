function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.onload = res; s.onerror = rej;
    document.head.appendChild(s);
  });
}

const ATTRIBUTES = {
  Pyrus:    { name: 'Пайрус',   color: 0xff3b1f, hex: '#ff3b1f', glow: 0xff7847 },
  Darkus:   { name: 'Даркус',   color: 0x9333ea, hex: '#a855f7', glow: 0xc084fc },
  Ventus:   { name: 'Вентус',   color: 0x10b981, hex: '#10b981', glow: 0x6ee7b7 },
  Haos:     { name: 'Хаос',     color: 0xfacc15, hex: '#facc15', glow: 0xfef08a },
  Aquos:    { name: 'Аквос',    color: 0x0ea5e9, hex: '#38bdf8', glow: 0x7dd3fc },
  Subterra: { name: 'Сабтерра', color: 0xd97706, hex: '#f59e0b', glow: 0xfcd34d }
};

const ALL_BAKUGANS = [
  { id: 'drago',     name: 'Драгоноид', attr: 'Pyrus',    baseG: 400, shape: 'dragon' },
  { id: 'hydranoid', name: 'Гидраноид', attr: 'Darkus',   baseG: 410, shape: 'hydra' },
  { id: 'skyress',   name: 'Скайресс',  attr: 'Ventus',   baseG: 380, shape: 'phoenix' },
  { id: 'tigrerra',  name: 'Тигрерра',  attr: 'Haos',     baseG: 390, shape: 'tiger' },
  { id: 'preyas',    name: 'Прейяс',    attr: 'Aquos',    baseG: 370, shape: 'warrior' },
  { id: 'gorem',     name: 'Горем',     attr: 'Subterra', baseG: 400, shape: 'golem' }
];

let PLAYER_DECK = [];
let ENEMY_DECK = [];
const pickedIds = new Set(['drago', 'skyress', 'tigrerra']);

function renderSetup() {
  const grid = document.getElementById('setup-grid');
  const btn = document.getElementById('btn-start');
  document.getElementById('pick-count').textContent = pickedIds.size;
  btn.disabled = pickedIds.size !== 3;
  grid.innerHTML = '';

  ALL_BAKUGANS.forEach(b => {
    const attr = ATTRIBUTES[b.attr];
    const isPicked = pickedIds.has(b.id);
    const card = document.createElement('div');
    card.className = 'pick-card' + (isPicked ? ' picked' : '');
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;">
        <span style="color:${attr.hex}">${attr.name}</span>
        <span style="color:#fbbf24">${isPicked ? 'ВЫБРАН' : ''}</span>
      </div>
      <div style="font-size:18px;font-weight:800;margin:6px 0;">${b.name}</div>
      <div style="font-size:15px;font-weight:700;color:#38bdf8;">Сила: ${b.baseG}G</div>
    `;
    card.onclick = () => {
      if (pickedIds.has(b.id)) pickedIds.delete(b.id);
      else if (pickedIds.size < 3) pickedIds.add(b.id);
      renderSetup();
    };
    grid.appendChild(card);
  });
}
renderSetup();

document.getElementById('btn-start').onclick = async () => {
  PLAYER_DECK = ALL_BAKUGANS.filter(b => pickedIds.has(b.id));
  ENEMY_DECK = ALL_BAKUGANS.filter(b => !pickedIds.has(b.id));
  document.getElementById('setup-screen').classList.remove('active');
  document.getElementById('status-text').textContent = 'Загрузка 3D-арены...';

  const cdn = 'https://cdn.' + 'jsdelivr.net/npm/three@0.128.0';
  await loadScript(cdn + '/build/three.min.js');
  await loadScript(cdn + '/examples/js/controls/OrbitControls.js');
  initGame();
};
function initGame() {
  const GATE_CARD_POOL = [
    {
      title: 'Пылающий вулкан', desc: 'Бакуган стихии Пайрус получает +150G', accent: '#ff3b1f',
      apply: (p, e) => { if (p.attr === 'Pyrus') p.currentG += 150; if (e.attr === 'Pyrus') e.currentG += 150; }
    },
    {
      title: 'Бездна Даркуса', desc: 'Бакуган стихии Даркус получает +150G', accent: '#a855f7',
      apply: (p, e) => { if (p.attr === 'Darkus') p.currentG += 150; if (e.attr === 'Darkus') e.currentG += 150; }
    },
    {
      title: 'Штормовой вихрь', desc: 'Бакуганы Вентуса и Аквоса +140G', accent: '#10b981',
      apply: (p, e) => {
        if (p.attr === 'Ventus' || p.attr === 'Aquos') p.currentG += 140;
        if (e.attr === 'Ventus' || e.attr === 'Aquos') e.currentG += 140;
      }
    },
    {
      title: 'Сияние Хаоса', desc: 'Бакуганы Хаоса и Сабтерры +140G', accent: '#facc15',
      apply: (p, e) => {
        if (p.attr === 'Haos' || p.attr === 'Subterra') p.currentG += 140;
        if (e.attr === 'Haos' || e.attr === 'Subterra') e.currentG += 140;
      }
    },
    {
      title: 'Обмен силой', desc: 'Бойцы меняются уровнем G', accent: '#38bdf8',
      apply: (p, e) => { const t = p.currentG; p.currentG = e.currentG; e.currentG = t; }
    },
    {
      title: 'Поле инверсии', desc: 'Побеждает бакуган с МЕНЬШИМ G!', accent: '#f43f5e',
      invertWinner: true, apply: () => {}
    },
    {
      title: 'Поглотитель энергии', desc: 'Забирает 100G у пришедшего последним', accent: '#f59e0b',
      apply: (p, e, last) => {
        if (last === 'enemy') { const d = Math.min(100, e.currentG); e.currentG -= d; p.currentG += d; }
        else { const d = Math.min(100, p.currentG); p.currentG -= d; e.currentG += d; }
      }
    }
  ];

  const container = document.getElementById('canvas-container');
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x070913, 0.015);

  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 200);
  camera.position.set(0, 17, 21);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI / 2.15;
  controls.minDistance = 10;
  controls.maxDistance = 36;

  scene.add(new THREE.AmbientLight(0x94a3b8, 0.95));
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
  dirLight.position.set(10, 22, 12);
  scene.add(dirLight);

  const floorMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(16, 16.5, 0.8, 64),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.25 })
  );
  floorMesh.position.y = -0.4;
  scene.add(floorMesh);

  const ringMesh = new THREE.Mesh(
    new THREE.RingGeometry(15.2, 15.7, 64),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.02;
  scene.add(ringMesh);

  function createCardBackTexture() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 720;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 512, 720);
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 18; ctx.strokeRect(20, 20, 472, 680);
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 6; ctx.strokeRect(42, 42, 428, 636);
    ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 44px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('GATE CARD', 256, 350);
    ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 28px sans-serif';
    ctx.fillText('BAKUGAN ARENA', 256, 395);
    return new THREE.CanvasTexture(c);
  }

  function createCardFrontTexture(card) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 720;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, 512, 720);
    ctx.strokeStyle = card.accent; ctx.lineWidth = 22; ctx.strokeRect(18, 18, 476, 684);
    ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('GATE CARD OPEN', 256, 110);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 38px sans-serif';
    ctx.fillText(card.title.toUpperCase(), 256, 220);
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 28px sans-serif';
    const words = card.desc.split(' ');
    let line = '', y = 340;
    words.forEach((w, i) => {
      const test = line + w + ' ';
      if (ctx.measureText(test).width > 390 && i > 0) { ctx.fillText(line, 256, y); line = w + ' '; y += 42; }
      else line = test;
    });
    ctx.fillText(line, 256, y);
    return new THREE.CanvasTexture(c);
  }

  const cardBackTex = createCardBackTexture();

  function createSphereMesh(attrKey) {
    const cfg = ATTRIBUTES[attrKey];
    const g = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 32, 32),
      new THREE.MeshStandardMaterial({ color: cfg.color, metalness: 0.5, roughness: 0.25 })
    );
    g.add(core);
    const bMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85 });
    const b1 = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.04, 16, 48), bMat);
    const b2 = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.04, 16, 48), bMat);
    b2.rotation.y = Math.PI / 2;
    g.add(b1, b2);
    return g;
  }

  function createOpenedBakuganMesh(attrKey) {
    const cfg = ATTRIBUTES[attrKey];
    const g = new THREE.Group();
    const bMat = new THREE.MeshStandardMaterial({ color: cfg.color, metalness: 0.55 });
    const tMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.8 });
    const base = new THREE.Mesh(
      new THREE.SphereGeometry(0.75, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), bMat
    );
    base.position.y = 0.75; g.add(base);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.85, 0.65), bMat);
    torso.position.y = 1.05; g.add(torso);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.65, 6), tMat);
    head.rotation.x = Math.PI / 2.4; head.position.set(0, 1.55, 0.25); g.add(head);
    const wGeo = new THREE.BoxGeometry(1.1, 0.14, 0.55);
    const lW = new THREE.Mesh(wGeo, bMat); lW.position.set(-0.85, 1.25, -0.05); lW.rotation.z = 0.45;
    const rW = new THREE.Mesh(wGeo, bMat); rW.position.set(0.85, 1.25, -0.05); rW.rotation.z = -0.45;
    g.add(lW, rW);
    return g;
  }

  function createSpiritMesh(bakuData) {
    const cfg = ATTRIBUTES[bakuData.attr];
    const g = new THREE.Group();
    const sMat = new THREE.MeshPhysicalMaterial({
      color: cfg.color, emissive: cfg.color, emissiveIntensity: 0.45,
      roughness: 0.15, transparent: true, opacity: 0.92
    });
    const eMat = new THREE.MeshBasicMaterial({ color: cfg.glow, transparent: true, opacity: 0.85 });
    const aura = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.08, 24, 64), eMat);
    aura.rotation.x = Math.PI / 2; aura.position.y = 0.12; g.add(aura);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 1.8, 32), sMat);
    torso.position.y = 2.1; g.add(torso);

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 3), eMat);
    core.position.set(0, 2.35, 0.52); g.add(core);

    let offsets = new Array(1);
    offsets[0] = 0;
    if (bakuData.shape === 'hydra') {
      offsets = new Array(-0.65, 0, 0.65);
    }

    offsets.forEach((ox, idx) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ox * 0.4, 2.8, 0),
        new THREE.Vector3(ox * 1.1, 3.6 + (idx === 1 ? 0.35 : 0), 0.35),
        new THREE.Vector3(ox * 1.2, 4.1 + (idx === 1 ? 0.4 : 0), 0.95)
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.22, 20), sMat));
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 24), eMat);
      head.rotation.x = Math.PI / 2.2;
      head.position.set(ox * 1.2, 4.1 + (idx === 1 ? 0.4 : 0), 1.15);
      g.add(head);
    });

    [-1, 1].forEach(side => {
      const wCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.4, 2.6, -0.2),
        new THREE.Vector3(side * 1.8, 3.7, -0.5),
        new THREE.Vector3(side * 3.1, 3.1, -0.2),
        new THREE.Vector3(side * 2.4, 1.6, 0.1)
      ]);
      const wTube = new THREE.Mesh(new THREE.TubeGeometry(wCurve, 40, 0.2, 20), sMat);
      const wMem = new THREE.Mesh(new THREE.SphereGeometry(1.35, 32, 24), eMat);
      wMem.scale.set(1.2, 0.85, 0.08);
      wMem.position.set(side * 1.85, 2.75, -0.35);
      wMem.rotation.y = side * -0.25;
      g.add(wTube, wMem);
    });
    return g;
  }
  let playerScore = 0, enemyScore = 0, selectedBakuIndex = 0, isBusy = false;
  const gateCards = [];
  const CARD_POSITIONS = [new THREE.Vector3(-4.6, 0.06, 0), new THREE.Vector3(4.6, 0.06, 0)];

  function spawnGateCard(slotIndex) {
    const template = GATE_CARD_POOL[Math.floor(Math.random() * GATE_CARD_POOL.length)];
    const frontTex = createCardFrontTexture(template);
    const geo = new THREE.BoxGeometry(5.6, 0.08, 7.8);
    const sMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8 });
    const mats = [
      sMat, sMat,
      new THREE.MeshStandardMaterial({ map: cardBackTex }),
      new THREE.MeshStandardMaterial({ map: frontTex }),
      sMat, sMat
    ];
    const mesh = new THREE.Mesh(geo, mats);
    mesh.position.copy(CARD_POSITIONS[slotIndex]);
    scene.add(mesh);
    gateCards[slotIndex] = { slotIndex, data: template, mesh, playerFighter: null, enemyFighter: null, lastOwner: null };
  }

  spawnGateCard(0);
  spawnGateCard(1);

  const deckBar = document.getElementById('deck-bar');
  function renderDeck() {
    deckBar.innerHTML = '';
    PLAYER_DECK.forEach((baku, idx) => {
      const attr = ATTRIBUTES[baku.attr];
      const onField = gateCards.some(c => c && c.playerFighter && c.playerFighter.data.id === baku.id);
      const div = document.createElement('div');
      div.className = 'baku-slot' + (selectedBakuIndex === idx ? ' selected' : '') + (onField || isBusy ? ' disabled' : '');
      div.innerHTML = `<div class="slot-top"><span style="color:${attr.hex}">${attr.name}</span><span>${onField ? 'НА ПОЛЕ' : 'ГОТОВ'}</span></div>
        <div class="slot-name">${baku.name}</div><div class="slot-g">${baku.baseG}G</div>`;
      div.onclick = () => { if (!onField && !isBusy) { selectedBakuIndex = idx; renderDeck(); } };
      deckBar.appendChild(div);
    });
  }
  renderDeck();

  const setStatus = t => { document.getElementById('status-text').textContent = t; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  setStatus('Ваш ход: выберите бакугана и кликните на карту ворот');

  function throwBakuganToCard(bakuData, owner, cardObj) {
    return new Promise(resolve => {
      const sphere = createSphereMesh(bakuData.attr);
      const startPos = owner === 'player' ? new THREE.Vector3(0, 1.2, 13.5) : new THREE.Vector3(0, 1.2, -13.5);
      const offsetZ = owner === 'player' ? 1.85 : -1.85;
      const targetPos = new THREE.Vector3(cardObj.mesh.position.x, 0.7, cardObj.mesh.position.z + offsetZ);
      sphere.position.copy(startPos);
      scene.add(sphere);

      const startTime = performance.now();
      function step(now) {
        const t = Math.min(1, (now - startTime) / 650);
        const ease = 1 - Math.pow(1 - t, 3);
        sphere.position.lerpVectors(startPos, targetPos, ease);
        sphere.position.y += Math.sin(t * Math.PI) * 2.6;
        sphere.rotation.x += 0.25;
        if (t < 1) requestAnimationFrame(step);
        else {
          scene.remove(sphere);
          const openedMesh = createOpenedBakuganMesh(bakuData.attr);
          openedMesh.position.set(targetPos.x, 0.08, targetPos.z);
          openedMesh.rotation.y = owner === 'player' ? Math.PI : 0;
          scene.add(openedMesh);
          const fighter = { data: bakuData, attr: bakuData.attr, currentG: bakuData.baseG, openedMesh, spiritMesh: null };
          if (owner === 'player') cardObj.playerFighter = fighter; else cardObj.enemyFighter = fighter;
          cardObj.lastOwner = owner;
          resolve();
        }
      }
      requestAnimationFrame(step);
    });
  }

  function flipGateCard(cardObj) {
    return new Promise(resolve => {
      const startTime = performance.now();
      function step(now) {
        const t = Math.min(1, (now - startTime) / 500);
        cardObj.mesh.rotation.z = t * Math.PI;
        cardObj.mesh.position.y = 0.06 + Math.sin(t * Math.PI) * 1.4;
        if (t < 1) requestAnimationFrame(step); else resolve();
      }
      requestAnimationFrame(step);
    });
  }

  async function resolveBattle(cardObj) {
    const p = cardObj.playerFighter, e = cardObj.enemyFighter;
    setStatus('Столкновение! Открытие карты ворот...');
    await flipGateCard(cardObj);

    scene.remove(p.openedMesh);
    scene.remove(e.openedMesh);

    p.spiritMesh = createSpiritMesh(p.data);
    p.spiritMesh.position.set(cardObj.mesh.position.x, 0.1, cardObj.mesh.position.z + 2.1);
    p.spiritMesh.rotation.y = Math.PI;
    scene.add(p.spiritMesh);

    e.spiritMesh = createSpiritMesh(e.data);
    e.spiritMesh.position.set(cardObj.mesh.position.x, 0.1, cardObj.mesh.position.z - 2.1);
    scene.add(e.spiritMesh);

    const banner = document.getElementById('gate-banner');
    document.getElementById('gate-title').textContent = cardObj.data.title;
    document.getElementById('gate-desc').textContent = cardObj.data.desc;
    banner.classList.add('active');

    const overlay = document.getElementById('battle-overlay');
    document.getElementById('p-b-name').textContent = p.data.name;
    document.getElementById('p-b-attr').textContent = ATTRIBUTES[p.data.attr].name;
    document.getElementById('p-b-attr').style.color = ATTRIBUTES[p.data.attr].hex;
    document.getElementById('p-b-g').textContent = p.currentG + 'G';

    document.getElementById('e-b-name').textContent = e.data.name;
    document.getElementById('e-b-attr').textContent = ATTRIBUTES[e.data.attr].name;
    document.getElementById('e-b-attr').style.color = ATTRIBUTES[e.data.attr].hex;
    document.getElementById('e-b-g').textContent = e.currentG + 'G';
    overlay.classList.add('active');

    await wait(1100);
    cardObj.data.apply(p, e, cardObj.lastOwner);
    document.getElementById('p-b-g').textContent = p.currentG + 'G';
    document.getElementById('e-b-g').textContent = e.currentG + 'G';
    await wait(1600);

    let playerWins = cardObj.data.invertWinner ? (p.currentG <= e.currentG) : (p.currentG >= e.currentG);
    if (playerWins) {
      playerScore++; document.getElementById('player-score').textContent = playerScore;
      setStatus(`Победа! ${p.data.name} (${p.currentG}G) победил!`);
    } else {
      enemyScore++; document.getElementById('enemy-score').textContent = enemyScore;
      setStatus(`Поражение! ${e.data.name} (${e.currentG}G) оказался сильнее!`);
    }

    await wait(1400);
    banner.classList.remove('active');
    overlay.classList.remove('active');
    scene.remove(p.spiritMesh);
    scene.remove(e.spiritMesh);
    scene.remove(cardObj.mesh);

    if (playerScore >= 3 || enemyScore >= 3) {
      document.getElementById('end-title').textContent = playerScore >= 3 ? 'ПОБЕДА В МАТЧЕ!' : 'ПОРАЖЕНИЕ';
      document.getElementById('end-desc').textContent = `Счёт: ${playerScore} : ${enemyScore}`;
      document.getElementById('modal-end').classList.add('active');
      return;
    }
    spawnGateCard(cardObj.slotIndex);
  }

  async function enemyTurn() {
    setStatus('Ход соперника...');
    await wait(700);
    const avail = ENEMY_DECK.filter(b => !gateCards.some(c => c && c.enemyFighter && c.enemyFighter.data.id === b.id));
    const chosen = avail[Math.floor(Math.random() * avail.length)];
    const valid = gateCards.filter(c => !c.enemyFighter);
    const target = valid.find(c => c.playerFighter) || valid[Math.floor(Math.random() * valid.length)];
    await throwBakuganToCard(chosen, 'enemy', target);
    if (target.playerFighter && target.enemyFighter) await resolveBattle(target);
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = { x: 0, y: 0 };

  renderer.domElement.addEventListener('pointerdown', e => { downPos = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener('pointerup', async e => {
    if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6 || isBusy) return;
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const hits = raycaster.intersectObjects(gateCards.map(c => c.mesh));
    if (hits.length === 0) return;
    const hitCard = gateCards.find(c => c.mesh === hits.at(0).object);
    if (!hitCard || hitCard.playerFighter) { setStatus('На этой карте уже ваш бакуган!'); return; }

    const chosen = PLAYER_DECK[selectedBakuIndex];
    if (gateCards.some(c => c.playerFighter && c.playerFighter.data.id === chosen.id)) {
      setStatus('Этот бакуган уже на арене!'); return;
    }

    isBusy = true;
    renderDeck();
    await throwBakuganToCard(chosen, 'player', hitCard);
    if (hitCard.playerFighter && hitCard.enemyFighter) await resolveBattle(hitCard);
    else await enemyTurn();

    const nextFree = PLAYER_DECK.findIndex(b => !gateCards.some(c => c.playerFighter && c.playerFighter.data.id === b.id));
    if (nextFree !== -1) selectedBakuIndex = nextFree;
    isBusy = false;
    renderDeck();
    setStatus('Ваш ход: выберите бакугана и кликните на карту ворот');
  });

  function animate() {
    requestAnimationFrame(animate);
    controls.update();
    const t = performance.now() * 0.003;
    gateCards.forEach(c => {
      if (c && c.playerFighter && c.playerFighter.spiritMesh) c.playerFighter.spiritMesh.position.y = 0.1 + Math.sin(t) * 0.12;
      if (c && c.enemyFighter && c.enemyFighter.spiritMesh) c.enemyFighter.spiritMesh.position.y = 0.1 + Math.cos(t) * 0.12;
    });
    renderer.render(scene, camera);
  }
  animate();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}
