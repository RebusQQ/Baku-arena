function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = res;
    s.onerror = rej;
    document.head.appendChild(s);
  });
}

const ATTRIBUTES = {
  Pyrus:    { name: 'Пайрус',   color: 0xff3b1f, hex: '#ff3b1f', glow: 0xff7847 },
  Darkus:   { name: 'Даркус',   color: 0x9333ea, hex: '#a855f7', glow: 0xc084fc },
  Ventus:   { name: 'Вентус',   color: 0x10b981, hex: '#10b981', glow: 0x6ee7b7 },
  Haos:     { name: 'Хаос',     color: 0xfacc15, hex: '#facc15', glow: 0xfef08a },
  Aquos:    { name: 'Аквос',    color: 0x0ea5e9, hex: '#38bdf8', glow: 0x7dd3fc },
  Subterra: { name: 'Сабтерра', color: 0xd97706, hex: '#f59e0b', glow: 0xfcd34d },
  Ice:      { name: 'Лёд',      color: 0x67e8f9, hex: '#67e8f9', glow: 0xcffafe }
};

const ALL_BAKUGANS = [
  { id: 'dark_golem',  name: 'Тёмный голем',   attr: 'Darkus',   baseG: 250, trait: '' },
  { id: 'imp',         name: 'Чёрт',           attr: 'Pyrus',    baseG: 250, trait: '' },
  { id: 'light_snake', name: 'Змея света',     attr: 'Haos',     baseG: 270, trait: '' },
  { id: 'water_snake', name: 'Змея воды',      attr: 'Aquos',    baseG: 270, trait: '' },
  { id: 'fire_mage',   name: 'Огненный маг',   attr: 'Pyrus',    baseG: 270, trait: '1-й бой: -100G врагу' },
  { id: 'earth_worm',  name: 'Червь земли',    attr: 'Subterra', baseG: 300, trait: '' },
  { id: 'dark_snake',  name: 'Змея тьмы',      attr: 'Darkus',   baseG: 270, trait: '' },
  { id: 'butterfly',   name: 'Бабочка',        attr: 'Ventus',   baseG: 240, trait: '1 раз: перелёт' },
  { id: 'medusa',      name: 'Медуза',         attr: 'Aquos',    baseG: 280, trait: '' },
  { id: 'raven',       name: 'Ворон',          attr: 'Ventus',   baseG: 290, trait: '' },
  { id: 'angel',       name: 'Ангел',          attr: 'Haos',     baseG: 280, trait: '' },
  { id: 'earth_golem', name: 'Земляной голем', attr: 'Subterra', baseG: 250, trait: '+50G против Вентуса' },
  { id: 'snowman',     name: 'Снеговик',       attr: 'Ice',      baseG: 270, trait: '+50G против Аквоса' },
  { id: 'ice_golem',   name: 'Ледяной голем',  attr: 'Ice',      baseG: 260, trait: '-50G против Пайруса' }
];
let PLAYER_DECK = [];
let ENEMY_DECK = [];
const pickedIds = new Set(['fire_mage', 'butterfly', 'snowman', 'angel']);

function renderSetup() {
  const grid = document.getElementById('setup-grid');
  const btn = document.getElementById('btn-start');
  const sub = document.querySelector('.setup-sub');
  if (sub) {
    sub.innerHTML = 'Выберите 4 бойцов в команду (<span id="pick-count">' + pickedIds.size + '</span>/4)';
  }
  btn.disabled = pickedIds.size !== 4;
  grid.style.maxHeight = '60vh';
  grid.style.overflowY = 'auto';
  grid.innerHTML = '';

  ALL_BAKUGANS.forEach(b => {
    const attr = ATTRIBUTES[b.attr];
    const isPicked = pickedIds.has(b.id);
    const card = document.createElement('div');
    card.className = 'pick-card' + (isPicked ? ' picked' : '');
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;">
        <span style="color:${attr.hex}">${attr.name}</span>
        <span style="color:#fbbf24">${isPicked ? 'ВЫБРАН' : ''}</span>
      </div>
      <div style="font-size:15px;font-weight:800;margin:4px 0;">${b.name}</div>
      <div style="font-size:13px;font-weight:700;color:#38bdf8;">${b.baseG}G</div>
      <div style="font-size:11px;color:#94a3b8;margin-top:2px;">${b.trait || 'Обычный боец'}</div>
    `;
    card.onclick = () => {
      if (pickedIds.has(b.id)) pickedIds.delete(b.id);
      else if (pickedIds.size < 4) pickedIds.add(b.id);
      renderSetup();
    };
    grid.appendChild(card);
  });
}
renderSetup();

document.getElementById('btn-start').onclick = async () => {
  PLAYER_DECK = ALL_BAKUGANS.filter(b => pickedIds.has(b.id)).map(b => ({
    ...b, usedAbility: false, defeated: false
  }));
  const pool = ALL_BAKUGANS.filter(b => !pickedIds.has(b.id)).sort(() => Math.random() - 0.5);
  ENEMY_DECK = pool.slice(0, 4).map(b => ({
    ...b, usedAbility: false, defeated: false
  }));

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
      id: 'darkness', title: 'Абсолютный мрак',
      desc: 'Все бакуганы Даркуса получают +100G',
      accent: '#a855f7',
      apply: (pList, eList) => {
        pList.forEach(f => { if (f.data.attr === 'Darkus') f.currentG += 100; });
        eList.forEach(f => { if (f.data.attr === 'Darkus') f.currentG += 100; });
      }
    },
    {
      id: 'forbid', title: 'Запрет',
      desc: 'Блокирует карты способностей пока открыта',
      accent: '#94a3b8',
      apply: () => {}
    },
    {
      id: 'swap', title: 'Обмен сил',
      desc: 'Твой бакуган меняется силой с врагом',
      accent: '#38bdf8',
      apply: (pList, eList) => {
        if (pList.length && eList.length) {
          const tmp = pList.at(0).currentG;
          pList.at(0).currentG = eList.at(0).currentG;
          eList.at(0).currentG = tmp;
        }
      }
    },
    {
      id: 'underwater', title: 'Подводный вулкан',
      desc: 'Даёт +50G Пайрусу и +50G Аквосу',
      accent: '#ff3b1f',
      apply: (pList, eList) => {
        [...pList, ...eList].forEach(f => {
          if (f.data.attr === 'Pyrus' || f.data.attr === 'Aquos') f.currentG += 50;
        });
      }
    },
    {
      id: 'yinyang', title: 'Инь-ян',
      desc: 'Даёт +50G Даркусу и +50G Хаосу',
      accent: '#facc15',
      apply: (pList, eList) => {
        [...pList, ...eList].forEach(f => {
          if (f.data.attr === 'Darkus' || f.data.attr === 'Haos') f.currentG += 50;
        });
      }
    },
    {
      id: 'magnet', title: 'Магнит',
      desc: 'Притягивает всех бакуганов на эту карту!',
      accent: '#ec4899',
      special: 'magnet',
      apply: () => {}
    },
    {
      id: 'tornado', title: 'Пустынное торнадо',
      desc: 'Даёт +50G Сабтерре и +50G Вентусу',
      accent: '#10b981',
      apply: (pList, eList) => {
        [...pList, ...eList].forEach(f => {
          if (f.data.attr === 'Subterra' || f.data.attr === 'Ventus') f.currentG += 50;
        });
      }
    },
    {
      id: 'quake', title: 'Землетрясение',
      desc: 'Возвращает др. карты ворот и даёт +50G Сабтерре',
      accent: '#d97706',
      special: 'quake',
      apply: (pList, eList) => {
        [...pList, ...eList].forEach(f => {
          if (f.data.attr === 'Subterra') f.currentG += 50;
        });
      }
    },
    {
      id: 'quad', title: 'Четверная битва',
      desc: 'Оба игрока бросают сюда ещё по 1 бакугану!',
      accent: '#67e8f9',
      special: 'quad',
      apply: () => {}
    }
  ];
  const hoverTip = document.createElement('div');
  hoverTip.style.cssText = 'position:fixed;z-index:25;pointer-events:none;display:none;background:rgba(10,15,28,0.95);border:2px solid #38bdf8;border-radius:12px;padding:10px 14px;max-width:240px;box-shadow:0 8px 24px rgba(0,0,0,0.7);';
  document.body.appendChild(hoverTip);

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
  controls.enablePan = false;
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

  function createCardBackTexture(owner) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 720;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 512, 720);
    ctx.strokeStyle = owner === 'player' ? '#38bdf8' : '#f43f5e';
    ctx.lineWidth = 20; ctx.strokeRect(20, 20, 472, 680);
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 6; ctx.strokeRect(42, 42, 428, 636);
    ctx.fillStyle = owner === 'player' ? '#38bdf8' : '#fb7185';
    ctx.font = 'bold 42px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('GATE CARD', 256, 335);
    ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 26px sans-serif';
    ctx.fillText(owner === 'player' ? 'ВАША КАРТА' : 'КАРТА СОПЕРНИКА', 256, 390);
    return new THREE.CanvasTexture(c);
  }

  function createCardFrontTexture(card) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 720;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#090d16'; ctx.fillRect(0, 0, 512, 720);
    ctx.strokeStyle = card.accent; ctx.lineWidth = 22; ctx.strokeRect(18, 18, 476, 684);
    ctx.fillStyle = '#fbbf24'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('GATE CARD OPEN', 256, 110);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 34px sans-serif';
    ctx.fillText(card.title.toUpperCase(), 256, 210);
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 26px sans-serif';
    const words = card.desc.split(' ');
    let line = '', y = 320;
    words.forEach((w, i) => {
      const test = line + w + ' ';
      if (ctx.measureText(test).width > 390 && i > 0) {
        ctx.fillText(line, 256, y); line = w + ' '; y += 40;
      } else { line = test; }
    });
    ctx.fillText(line, 256, y);
    return new THREE.CanvasTexture(c);
  }

  const playerBackTex = createCardBackTexture('player');
  const enemyBackTex = createCardBackTexture('enemy');
    function createSphereMesh(attrKey) {
    const cfg = ATTRIBUTES[attrKey];
    const g = new THREE.Group();

    // Базовый материал корпуса (глянцевый пластик)
    const mainMat = new THREE.MeshStandardMaterial({ 
      color: cfg.color, metalness: 0.35, roughness: 0.25 
    });
    // Вторичный акцентный материал (металл/серебро/золото)
    const accentColor = (attrKey === 'Pyrus' || attrKey === 'Darkus') ? 0xfacc15 : 0xe2e8f0;
    const accentMat = new THREE.MeshStandardMaterial({ 
      color: accentColor, metalness: 0.85, roughness: 0.2 
    });
    // Тёмный материал для глубоких швов раскрытия
    const seamMat = new THREE.MeshBasicMaterial({ color: 0x050811 });

    // 1. Основное ядро сферы
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.68, 32, 32), mainMat);
    g.add(core);

    // 2. Тёмные прорези (швы, по которым бакуган раскрывается)
    const mainSeam = new THREE.Mesh(new THREE.TorusGeometry(0.682, 0.025, 12, 48), seamMat);
    mainSeam.rotation.y = Math.PI / 2;
    g.add(mainSeam);

    const crossSeam = new THREE.Mesh(new THREE.TorusGeometry(0.682, 0.02, 12, 48), seamMat);
    crossSeam.rotation.x = Math.PI / 3;
    g.add(crossSeam);

    // 3. Боковые шарниры-крылья (складные элементы по бокам сферы)
    const hingeGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.14, 16);
    hingeGeo.rotateZ(Math.PI / 2);
    
    const leftHinge = new THREE.Mesh(hingeGeo, accentMat);
    leftHinge.position.set(-0.64, 0, 0);
    const rightHinge = new THREE.Mesh(hingeGeo, accentMat);
    rightHinge.position.set(0.64, 0, 0);
    g.add(leftHinge, rightHinge);

    // Декоративные рельефные накладки на бока
    const sidePlateGeo = new THREE.BoxGeometry(0.12, 0.45, 0.35);
    const leftPlate = new THREE.Mesh(sidePlateGeo, mainMat);
    leftPlate.position.set(-0.67, 0.05, -0.05);
    const rightPlate = new THREE.Mesh(sidePlateGeo, mainMat);
    rightPlate.position.set(0.67, 0.05, -0.05);
    g.add(leftPlate, rightPlate);

    // 4. Верхний гребень (сложенная голова/рог)
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.75), accentMat);
    crest.position.set(0, 0.64, -0.05);
    g.add(crest);

    // 5. Передняя лицевая панель и светящийся глаз стихии
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.15), seamMat);
    visor.position.set(0, 0.08, 0.62);
    g.add(visor);

    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 16), 
      new THREE.MeshBasicMaterial({ color: cfg.glow })
    );
    eye.scale.set(1.2, 0.7, 0.5);
    eye.position.set(0, 0.08, 0.67);
    g.add(eye);

    return g;
  }


    function createOpenedBakuganMesh(bakuData) {
    const attrKey = bakuData.attr;
    const id = bakuData.id;
    const cfg = ATTRIBUTES[attrKey];
    const g = new THREE.Group();

    const mainMat = new THREE.MeshStandardMaterial({ color: cfg.color, metalness: 0.45, roughness: 0.25 });
    const accentColor = (attrKey === 'Pyrus' || attrKey === 'Darkus') ? 0xfacc15 : 0xe2e8f0;
    const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, metalness: 0.85, roughness: 0.2 });
    const glowMat = new THREE.MeshBasicMaterial({ color: cfg.glow });

    // 1. Нижнее основание (раскрытые нижние створки сферы)
    const base = new THREE.Mesh(
      new THREE.SphereGeometry(0.75, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mainMat
    );
    base.position.y = 0.75;
    g.add(base);

    // Определяем тип тела по ID бакугана
    const isGolem = id.includes('golem') || id === 'snowman';
    const isSnake = id.includes('snake') || id === 'earth_worm';
    const isWinged = id === 'butterfly' || id === 'raven' || id === 'angel';

    if (isGolem) {
      // Массивный торс, широкие наплечники и тяжелые руки
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.75), mainMat);
      torso.position.y = 1.05; g.add(torso);
      
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), accentMat);
      head.position.set(0, 1.65, 0.15); g.add(head);

      [-1, 1].forEach(side => {
        const shoulder = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.65, 0.6), accentMat);
        shoulder.position.set(side * 0.72, 1.35, 0);
        shoulder.rotation.z = side * -0.2;
        const fist = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.55, 0.45), mainMat);
        fist.position.set(side * 0.85, 0.85, 0.25);
        g.add(shoulder, fist);
      });
    } else if (isSnake) {
      // Изогнутая шея-пружина и капюшон змеи
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.6, -0.1),
        new THREE.Vector3(0, 1.1, -0.35),
        new THREE.Vector3(0, 1.65, 0.15),
        new THREE.Vector3(0, 1.85, 0.55)
      ]);
      const bodyTube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.26, 16), mainMat);
      g.add(bodyTube);

      const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.25, 0.65, 16), accentMat);
      hood.scale.set(1.2, 1, 0.25);
      hood.rotation.x = 0.4;
      hood.position.set(0, 1.65, 0.2);
      g.add(hood);
    } else if (isWinged) {
      // Изящный корпус и двойные/резные крылья
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.38, 0.9, 16), mainMat);
      torso.position.y = 1.05; g.add(torso);

      const head = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.6, 8), accentMat);
      head.rotation.x = Math.PI / 2.2; head.position.set(0, 1.6, 0.25); g.add(head);

      [-1, 1].forEach(side => {
        const topWing = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.6), mainMat);
        topWing.position.set(side * 0.95, 1.45, -0.1);
        topWing.rotation.z = side * 0.45;
        g.add(topWing);

        if (id === 'butterfly' || id === 'angel') {
          const lowWing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.45), accentMat);
          lowWing.position.set(side * 0.75, 1.05, -0.12);
          lowWing.rotation.z = side * -0.25;
          g.add(lowWing);
        }
      });
    } else {
      // Гуманоидные/демонические (Огненный маг, Чёрт, Медуза)
      const torso = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.1, 16), mainMat);
      torso.position.y = 1.1; g.add(torso);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), accentMat);
      head.position.set(0, 1.72, 0.1); g.add(head);

      // Рога или змеи на голове
      [-1, 1].forEach(side => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.45, 8), glowMat);
        horn.position.set(side * 0.24, 1.98, 0.1);
        horn.rotation.z = side * -0.35;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 0.25), mainMat);
        arm.position.set(side * 0.65, 1.3, 0.1);
        arm.rotation.z = side * 0.3;
        g.add(horn, arm);
      });
    }

    // Светящееся ядро в груди у всех
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), glowMat);
    core.position.set(0, 1.25, 0.36);
    g.add(core);

    return g;
  }

    function createSpiritMesh(bakuData) {
    const id = bakuData.id;
    const cfg = ATTRIBUTES[bakuData.attr];
    const g = new THREE.Group();

    const sMat = new THREE.MeshPhysicalMaterial({
      color: cfg.color, emissive: cfg.color, emissiveIntensity: 0.45,
      roughness: 0.15, transparent: true, opacity: 0.92
    });
    const eMat = new THREE.MeshBasicMaterial({ color: cfg.glow, transparent: true, opacity: 0.88 });

    // Энергетический вихрь под духом
    const aura = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.09, 24, 64), eMat);
    aura.rotation.x = Math.PI / 2; aura.position.y = 0.12; g.add(aura);

    const isGolem = id.includes('golem') || id === 'snowman';
    const isSnake = id.includes('snake') || id === 'earth_worm';
    const isWinged = id === 'butterfly' || id === 'raven' || id === 'angel';

    if (isGolem) {
      // Исполинский голем / Снеговик
      const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2, 2), sMat);
      torso.scale.set(1.15, 1.3, 0.9);
      torso.position.y = 2.4; g.add(torso);

      const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 2), eMat);
      head.position.set(0, 4.1, 0.25); g.add(head);

      // Огромные парящие кулаки и кристаллы на плечах
      [-1, 1].forEach(side => {
        const shoulder = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 1), eMat);
        shoulder.position.set(side * 1.65, 3.3, 0);
        const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 1), sMat);
        fist.position.set(side * 1.9, 1.6, 0.6);
        g.add(shoulder, fist);
      });
    } else if (isSnake) {
      // Гигантский змей / червь, обвивающий пространство
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.9, 0.4, -0.8),
        new THREE.Vector3(1.1, 1.5, -0.3),
        new THREE.Vector3(-0.8, 2.7, 0.2),
        new THREE.Vector3(0.4, 3.8, 0.5),
        new THREE.Vector3(0, 4.5, 1.2)
      ]);
      const snakeBody = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.52, 24), sMat);
      g.add(snakeBody);

      const head = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.4, 24), eMat);
      head.rotation.x = Math.PI / 2.1;
      head.position.set(0, 4.5, 1.5);
      g.add(head);

      // Энергетический капюшон для змей
      if (id !== 'earth_worm') {
        const hood = new THREE.Mesh(new THREE.SphereGeometry(1.35, 32, 24), eMat);
        hood.scale.set(1.2, 1.3, 0.15);
        hood.position.set(0, 4.0, 0.65);
        hood.rotation.x = 0.25;
        g.add(hood);
      }
    } else if (isWinged) {
      // Величественный крылатый дух (Ворон, Бабочка, Ангел)
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 2.0, 32), sMat);
      torso.position.y = 2.3; g.add(torso);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 24), eMat);
      head.position.set(0, 3.7, 0.2); g.add(head);

      // Нимб для Ангела
      if (id === 'angel') {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.06, 16, 48), eMat);
        halo.rotation.x = Math.PI / 2;
        halo.position.set(0, 4.45, 0.15);
        g.add(halo);
      }

      // Огромные составные крылья
      [-1, 1].forEach(side => {
        const topWing = new THREE.Mesh(new THREE.SphereGeometry(1.8, 32, 24), eMat);
        topWing.scale.set(1.4, 0.7, 0.08);
        topWing.position.set(side * 2.2, 3.3, -0.3);
        topWing.rotation.z = side * 0.35;
        g.add(topWing);

        if (id === 'butterfly' || id === 'angel') {
          const botWing = new THREE.Mesh(new THREE.SphereGeometry(1.3, 24, 24), sMat);
          botWing.scale.set(1.2, 0.7, 0.08);
          botWing.position.set(side * 1.7, 1.9, -0.35);
          botWing.rotation.z = side * -0.3;
          g.add(botWing);
        }
      });
    } else {
      // Маг, Чёрт, Медуза (гуманоиды с аурой и деталями)
      const robe = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.6, 32), sMat);
      robe.position.y = 1.8; g.add(robe);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 24), eMat);
      head.position.set(0, 3.5, 0.15); g.add(head);

      if (id === 'medusa') {
        // 7 извивающихся змей вместо волос
        for (let i = 0; i < 7; i++) {
          const angle = (i / 6 - 0.5) * Math.PI * 0.85;
          const sCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(Math.sin(angle)*0.3, 3.7, 0),
            new THREE.Vector3(Math.sin(angle)*1.1, 4.4, -0.2),
            new THREE.Vector3(Math.sin(angle)*1.4, 4.8, 0.4)
          ]);
          g.add(new THREE.Mesh(new THREE.TubeGeometry(sCurve, 16, 0.09, 12), eMat));
        }
      } else {
        // Изогнутые рога для Чёрта и корона пламени для Огненного мага
        [-1, 1].forEach(side => {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.1, 16), eMat);
          horn.position.set(side * 0.45, 4.1, 0.15);
          horn.rotation.z = side * -0.45;
          g.add(horn);
        });
      }
    }

    return g;
  }

  function drawGateDeck() {
    const shuffled = [...GATE_CARD_POOL].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 4);
  }
  const playerGateHand = drawGateDeck();
  const enemyGateHand = drawGateDeck();

  let playerScore = 0, enemyScore = 0, selectedBakuIndex = 0, isBusy = false;
  let inBattlePause = false;
  let activeBattleCard = null;
  const btnEndTurn = document.getElementById('btn-end-turn');

  const gateCards = [null, null];
  const CARD_POSITIONS = [new THREE.Vector3(-4.6, 0.06, 0), new THREE.Vector3(4.6, 0.06, 0)];

  function spawnGateCard(slotIndex) {
    if (gateCards.at(slotIndex)) scene.remove(gateCards.at(slotIndex).mesh);
    const owner = slotIndex === 0 ? 'player' : 'enemy';
    const hand = owner === 'player' ? playerGateHand : enemyGateHand;
    const template = hand.length
      ? hand.shift()
      : GATE_CARD_POOL[Math.floor(Math.random() * GATE_CARD_POOL.length)];

    const frontTex = createCardFrontTexture(template);
    const backTex = owner === 'player' ? playerBackTex : enemyBackTex;
    const geo = new THREE.BoxGeometry(5.6, 0.08, 7.8);
    const sMat = new THREE.MeshStandardMaterial({ color: owner === 'player' ? 0x38bdf8 : 0xf43f5e });
    const mats = [
      sMat, sMat,
      new THREE.MeshStandardMaterial({ map: backTex }),
      new THREE.MeshStandardMaterial({ map: frontTex }),
      sMat, sMat
    ];
    const mesh = new THREE.Mesh(geo, mats);
    mesh.position.copy(CARD_POSITIONS.at(slotIndex));
    scene.add(mesh);
    gateCards[slotIndex] = {
      slotIndex, owner, data: template, mesh,
      playerFighters: [], enemyFighters: []
    };
  }

  spawnGateCard(0);
  spawnGateCard(1);

  const deckBar = document.getElementById('deck-bar');
  function renderDeck() {
    const bar = document.getElementById('deck-bar');
    if (!bar) return;
    bar.innerHTML = '';
    PLAYER_DECK.forEach((baku, idx) => {
      const attr = ATTRIBUTES[baku.attr];
      const cardOn = gateCards.find(c => c && c.playerFighters.some(f => f.data.id === baku.id));
      const isDefeated = baku.defeated;

      const div = document.createElement('div');
      div.className = 'baku-slot' +
        (isDefeated ? ' defeated' : '') +
        (selectedBakuIndex === idx && !isDefeated ? ' selected' : '') +
        ((cardOn || isBusy || isDefeated) ? ' disabled' : '');

      div.innerHTML = `
        <div class="slot-top">
          <span style="color:${attr.hex}">${attr.name}</span>
          <span>${isDefeated ? 'ВЫБЫЛ' : (cardOn ? 'НА ПОЛЕ' : 'ГОТОВ')}</span>
        </div>
        <div class="slot-name">${baku.name}</div>
        <div class="slot-g">${baku.baseG}G</div>
        ${isDefeated ? '<div class="defeated-stamp">ПОВЕРЖЕН</div>' : ''}
      `;
      div.onclick = () => {
        if (!isDefeated && !cardOn && !isBusy) {
          selectedBakuIndex = idx;
          renderDeck();
        }
      };
      bar.appendChild(div);
    });
  }

  function useButterflyFly(baku, fromCard, toCard) {
    if (!toCard || toCard.playerFighters.length > 0) {
      setStatus('На соседней карте уже есть ваш бакуган!');
      return;
    }
    baku.usedAbility = true;

    const idx = fromCard.playerFighters.findIndex(f => f.data.id === baku.id);
    if (idx === -1) return;
    const fighter = fromCard.playerFighters.splice(idx, 1)[0];

    // 1. Жёстко удаляем старого духа и старую фигурку напрямую со сцены
    if (fighter.spiritMesh) {
      scene.remove(fighter.spiritMesh);
      fighter.spiritMesh = null;
    }
    if (fighter.openedMesh) {
      scene.remove(fighter.openedMesh);
      fighter.openedMesh = null;
    }
    
    // Страховка: ищем и удаляем любого зависшего духа на старой карте
    for (let i = scene.children.length - 1; i >= 0; i--) {
      const obj = scene.children[i];
      if (obj.userData && obj.userData.isSpirit && obj.userData.ownerId === baku.id) {
        scene.remove(obj);
      }
    }

    // 2. Создаём новую раскрытую фигурку на новой карте (с защитой от типа аргумента)
    let toy;
    try {
      toy = createOpenedBakuganMesh(baku);
    } catch (e) {
      toy = createOpenedBakuganMesh(baku.attr);
    }
    
    toy.position.set(toCard.mesh.position.x, 0.08, toCard.mesh.position.z + 1.85);
    toy.rotation.y = Math.PI;
    scene.add(toy);

    fighter.openedMesh = toy;
    toCard.playerFighters.push(fighter);

    // 3. Обновляем плашку силы G в текущей битве
    if (inBattlePause && activeBattleCard) {
      const sumG = list => list.reduce((acc, f) => acc + f.currentG, 0);
      const pList = activeBattleCard.playerFighters;
      document.getElementById('p-b-name').textContent = pList.length ? pList.map(f => f.data.name).join(' + ') : 'Нет бойцов';
      if (pList.length) document.getElementById('p-b-attr').style.color = ATTRIBUTES[pList[0].data.attr].hex;
      document.getElementById('p-b-g').textContent = sumG(pList) + 'G';
    }

    setStatus('Бабочка перелетела на соседнюю карту ворот!');
    renderDeck();
  }

  renderDeck();
  setTimeout(renderDeck, 100);
  
  const setStatus = t => { document.getElementById('status-text').textContent = t; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  setStatus('Ваш ход: выберите бакугана и кликните на карту ворот');

  async function useButterflyFly(baku, fromCard) {
    const otherSlot = fromCard.slotIndex === 0 ? 1 : 0;
    const toCard = gateCards.at(otherSlot);
    if (!toCard || toCard.playerFighters.length > 0) {
      setStatus('На соседней карте уже есть ваш бакуган!');
      return;
    }
    isBusy = true;
    baku.usedAbility = true;
    const fighter = fromCard.playerFighters.pop();
    fighter.openedMesh.position.set(toCard.mesh.position.x, 0.08, toCard.mesh.position.z + 1.85);
    toCard.playerFighters.push(fighter);
    setStatus('Бабочка перелетела на соседнюю карту ворот!');
    renderDeck();
    if (toCard.playerFighters.length && toCard.enemyFighters.length) await resolveBattle(toCard);
    isBusy = false;
    renderDeck();
  }
  function throwBakuganToCard(bakuData, owner, cardObj, extraIndex = 0) {
    return new Promise(resolve => {
      const sphere = createSphereMesh(bakuData.attr);
      const startPos = owner === 'player' ? new THREE.Vector3(0, 1.2, 13.5) : new THREE.Vector3(0, 1.2, -13.5);
      const offsetZ = owner === 'player' ? 1.85 : -1.85;
      const offsetX = extraIndex === 0 ? 0 : (extraIndex === 1 ? 1.55 : -1.55);
      const targetPos = new THREE.Vector3(cardObj.mesh.position.x + offsetX, 0.7, cardObj.mesh.position.z + offsetZ);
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
          const openedMesh = createOpenedBakuganMesh(bakuData);
          openedMesh.position.set(targetPos.x, 0.08, targetPos.z);
          openedMesh.rotation.y = owner === 'player' ? Math.PI : 0;
          scene.add(openedMesh);
          const fighter = { data: bakuData, currentG: bakuData.baseG, openedMesh, spiritMesh: null };
          if (owner === 'player') cardObj.playerFighters.push(fighter);
          else cardObj.enemyFighters.push(fighter);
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

  function applyBakuganTraits(pList, eList) {
    pList.forEach(p => {
      const eAttrs = eList.map(e => e.data.attr);
      if (p.data.id === 'earth_golem' && eAttrs.includes('Ventus')) p.currentG += 50;
      if (p.data.id === 'snowman' && eAttrs.includes('Aquos')) p.currentG += 50;
      if (p.data.id === 'ice_golem' && eAttrs.includes('Pyrus')) p.currentG -= 50;
      if (p.data.id === 'fire_mage' && !p.data.usedAbility && eList.length) {
        p.data.usedAbility = true;
        eList.at(0).data.baseG = Math.max(0, eList.at(0).data.baseG - 100);
        eList.at(0).currentG = Math.max(0, eList.at(0).currentG - 100);
      }
    });
    eList.forEach(e => {
      const pAttrs = pList.map(p => p.data.attr);
      if (e.data.id === 'earth_golem' && pAttrs.includes('Ventus')) e.currentG += 50;
      if (e.data.id === 'snowman' && pAttrs.includes('Aquos')) e.currentG += 50;
      if (e.data.id === 'ice_golem' && pAttrs.includes('Pyrus')) e.currentG -= 50;
      if (e.data.id === 'fire_mage' && !e.data.usedAbility && pList.length) {
        e.data.usedAbility = true;
        pList.at(0).data.baseG = Math.max(0, pList.at(0).data.baseG - 100);
        pList.at(0).currentG = Math.max(0, pList.at(0).currentG - 100);
      }
    });
  }

  async function resolveBattle(cardObj) {
    hoverTip.style.display = 'none';
    setStatus('Столкновение! Открытие карты ворот...');
    await flipGateCard(cardObj);

    const banner = document.getElementById('gate-banner');
    document.getElementById('gate-title').textContent = cardObj.data.title;
    document.getElementById('gate-desc').textContent = cardObj.data.desc;
    banner.classList.add('active');

    if (cardObj.data.special === 'magnet') {
      const other = gateCards.at(cardObj.slotIndex === 0 ? 1 : 0);
      if (other) {
        while (other.playerFighters.length) cardObj.playerFighters.push(other.playerFighters.pop());
        while (other.enemyFighters.length) cardObj.enemyFighters.push(other.enemyFighters.pop());
      }
    } else if (cardObj.data.special === 'quake') {
      const otherIdx = cardObj.slotIndex === 0 ? 1 : 0;
      const other = gateCards.at(otherIdx);
      if (other) {
        other.playerFighters.forEach(f => scene.remove(f.openedMesh));
        other.enemyFighters.forEach(f => scene.remove(f.openedMesh));
        if (other.owner === 'player') playerGateHand.push(other.data);
        else enemyGateHand.push(other.data);
        spawnGateCard(otherIdx);
      }
    } else if (cardObj.data.special === 'quad') {
      const pFree = PLAYER_DECK.find(b => !b.defeated && !gateCards.some(c => c && c.playerFighters.some(f => f.data.id === b.id)));
      const eFree = ENEMY_DECK.find(b => !b.defeated && !gateCards.some(c => c && c.enemyFighters.some(f => f.data.id === b.id)));
      if (pFree) await throwBakuganToCard(pFree, 'player', cardObj, 1);
      if (eFree) await throwBakuganToCard(eFree, 'enemy', cardObj, 1);
    }
    const pList = cardObj.playerFighters;
    const eList = cardObj.enemyFighters;

    pList.forEach((p, i) => {
      scene.remove(p.openedMesh);
      p.spiritMesh = createSpiritMesh(p.data);
      p.spiritMesh.userData = { isSpirit: true, ownerId: p.data.id };
      p.spiritMesh.position.set(cardObj.mesh.position.x + (i * 1.8 - (pList.length - 1) * 0.9), 0.1, cardObj.mesh.position.z + 2.2);
      p.spiritMesh.rotation.y = Math.PI;
      scene.add(p.spiritMesh);
    });
    eList.forEach((e, i) => {
      scene.remove(e.openedMesh);
      e.spiritMesh = createSpiritMesh(e.data);
      e.spiritMesh.position.set(cardObj.mesh.position.x + (i * 1.8 - (eList.length - 1) * 0.9), 0.1, cardObj.mesh.position.z - 2.2);
      scene.add(e.spiritMesh);
    });

    const sumG = list => list.reduce((acc, f) => acc + f.currentG, 0);
    const overlay = document.getElementById('battle-overlay');
    document.getElementById('p-b-name').textContent = pList.map(f => f.data.name).join(' + ');
    document.getElementById('p-b-attr').textContent = pList.map(f => ATTRIBUTES[f.data.attr].name).join(' / ');
    if (pList.length) document.getElementById('p-b-attr').style.color = ATTRIBUTES[pList.at(0).data.attr].hex;
    document.getElementById('p-b-g').textContent = sumG(pList) + 'G';

    document.getElementById('e-b-name').textContent = eList.map(f => f.data.name).join(' + ');
    document.getElementById('e-b-attr').textContent = eList.map(f => ATTRIBUTES[f.data.attr].name).join(' / ');
    document.getElementById('e-b-attr').style.color = ATTRIBUTES[eList.at(0).data.attr].hex;
    document.getElementById('e-b-g').textContent = sumG(eList) + 'G';
    overlay.classList.add('active');

    await wait(1100);
    applyBakuganTraits(pList, eList);
    cardObj.data.apply(pList, eList);
    const pTotal = sumG(pList);
    const eTotal = sumG(eList);
    document.getElementById('p-b-g').textContent = pTotal + 'G';
    document.getElementById('e-b-g').textContent = eTotal + 'G';
        // Ставим битву на паузу и ждём нажатия кнопки «Закончить ход»
    inBattlePause = true;
    activeBattleCard = cardObj;
    btnEndTurn.style.display = 'block';
    renderDeck();
    setStatus('Пауза боя: примените способности или нажмите «Закончить ход»');

    await new Promise(resolve => {
      btnEndTurn.onclick = () => {
        btnEndTurn.style.display = 'none';
        inBattlePause = false;
        activeBattleCard = null;
        renderDeck();
        resolve();
      };
    });


    if (pTotal >= eTotal) {
      playerScore++;
      document.getElementById('player-score').textContent = playerScore;
      eList.forEach(e => { e.data.defeated = true; });
      setStatus(`Победа в раунде! (${pTotal}G против ${eTotal}G)`);
    } else {
      enemyScore++;
      document.getElementById('enemy-score').textContent = enemyScore;
      pList.forEach(p => { p.data.defeated = true; });
      setStatus(`Поражение в раунде! (${eTotal}G против ${pTotal}G)`);
    }

    renderDeck();
    await wait(1400);
    banner.classList.remove('active');
    overlay.classList.remove('active');
    pList.forEach(p => { if (p.spiritMesh) scene.remove(p.spiritMesh); p.spiritMesh = null; });
    eList.forEach(e => { if (e.spiritMesh) scene.remove(e.spiritMesh); e.spiritMesh = null; });
    scene.remove(cardObj.mesh);

    const playerAlive = PLAYER_DECK.some(b => !b.defeated);
    const enemyAlive = ENEMY_DECK.some(b => !b.defeated);

    if (playerScore >= 4 || enemyScore >= 4 || !playerAlive || !enemyAlive) {
      const won = playerScore >= 4 || !enemyAlive;
      document.getElementById('end-title').textContent = won ? 'ПОБЕДА В МАТЧЕ!' : 'ПОРАЖЕНИЕ';
      document.getElementById('end-desc').textContent = `Счёт: ${playerScore} : ${enemyScore}`;
      document.getElementById('modal-end').classList.add('active');
      return;
    }
    spawnGateCard(cardObj.slotIndex);
  }

  async function enemyTurn() {
    setStatus('Ход соперника...');
    await wait(700);
    const avail = ENEMY_DECK.filter(b => !b.defeated && !gateCards.some(c => c && c.enemyFighters.some(f => f.data.id === b.id)));
    if (!avail.length) return;
    const chosen = avail[Math.floor(Math.random() * avail.length)];
    const valid = gateCards.filter(c => c && c.enemyFighters.length === 0);
    const target = valid.find(c => c.playerFighters.length > 0) || valid[Math.floor(Math.random() * valid.length)];
    if (!target) return;
    await throwBakuganToCard(chosen, 'enemy', target);
    if (target.playerFighters.length && target.enemyFighters.length) await resolveBattle(target);
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = { x: 0, y: 0 };

  renderer.domElement.addEventListener('pointermove', e => {
    if (isBusy) { hoverTip.style.display = 'none'; return; }
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const hits = raycaster.intersectObjects(gateCards.filter(Boolean).map(c => c.mesh));
    if (hits.length > 0) {
      const hovered = gateCards.find(c => c && c.mesh === hits.at(0).object);
      if (hovered && hovered.owner === 'player') {
        hoverTip.innerHTML = `<div style="font-size:11px;color:#38bdf8;font-weight:700;">ВАША КАРТА ВОРОТ</div>
          <div style="font-size:15px;font-weight:800;color:#fff;margin:2px 0;">${hovered.data.title}</div>
          <div style="font-size:12px;color:#cbd5e1;">${hovered.data.desc}</div>`;
        hoverTip.style.left = (e.clientX + 14) + 'px';
        hoverTip.style.top = (e.clientY + 14) + 'px';
        hoverTip.style.display = 'block';
        return;
      }
    }
    hoverTip.style.display = 'none';
  });

  renderer.domElement.addEventListener('pointerdown', e => { downPos = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener('pointerup', async e => {
    if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;

    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    const hits = raycaster.intersectObjects(gateCards.filter(Boolean).map(c => c.mesh));
    if (hits.length === 0) return;
    const hitCard = gateCards.find(c => c && c.mesh === hits.at(0).object);
    if (!hitCard) return;

    // Если сейчас пауза боя — проверяем, можно ли перелететь Бабочкой на кликнутую карту
    if (inBattlePause && activeBattleCard) {
      if (hitCard.slotIndex !== activeBattleCard.slotIndex) {
        const butterflyFighter = activeBattleCard.playerFighters.find(
          f => f.data.id === 'butterfly' && !f.data.usedAbility
        );
        if (butterflyFighter) {
          useButterflyFly(butterflyFighter.data, activeBattleCard, hitCard);
          return;
        }
      }
      return;
    }

    if (isBusy) return;
    if (hitCard.playerFighters.length > 0) {
      setStatus('На этой карте уже ваш бакуган!');
      return;
    }

    const chosen = PLAYER_DECK.at(selectedBakuIndex);
    if (!chosen || chosen.defeated || gateCards.some(c => c && c.playerFighters.some(f => f.data.id === chosen.id))) {
      setStatus('Выберите доступного бакугана внизу!');
      return;
    }

    isBusy = true;
    hoverTip.style.display = 'none';
    renderDeck();
    await throwBakuganToCard(chosen, 'player', hitCard);
    if (hitCard.playerFighters.length && hitCard.enemyFighters.length) await resolveBattle(hitCard);
    else await enemyTurn();

    const nextFree = PLAYER_DECK.findIndex(b => !b.defeated && !gateCards.some(c => c && c.playerFighters.some(f => f.data.id === b.id)));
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
      if (!c) return;
      c.playerFighters.forEach(f => { if (f.spiritMesh) f.spiritMesh.position.y = 0.1 + Math.sin(t) * 0.12; });
      c.enemyFighters.forEach(f => { if (f.spiritMesh) f.spiritMesh.position.y = 0.1 + Math.cos(t) * 0.12; });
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
