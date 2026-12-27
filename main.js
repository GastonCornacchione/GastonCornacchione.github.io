{
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Pipeline: simulated run of CI + CD ---------- */
const STAGES = [
  { g: 'CI · cada Pull Request' },
  { n: 'Build · 6 servicios', s: 0, d: 2.4 },
  { n: 'Gitleaks · secretos', s: 0, d: 1.1 },
  { n: 'Semgrep · SAST', s: 0, d: 1.7 },
  { n: 'Trivy · imágenes', s: 2.4, d: 1.3 },
  { n: 'SonarCloud · calidad', s: 1.7, d: 1.6 },
  { n: 'Newman · compra e2e', s: 3.7, d: 1.6 },
  { g: 'CD · merge a main' },
  { n: 'Publicar en ECR', s: 5.5, d: 1.2 },
  { n: 'Deploy dev', s: 6.7, d: 1.1 },
  { n: 'Deploy test', s: 7.8, d: 1.1 },
  { n: 'Aprobación manual', s: 8.9, d: 1.6, wait: true },
  { n: 'Deploy prod', s: 10.5, d: 1.3 }
];
const END = 11.8, HOLD = 4.5, SCALE = 32; // 1 s of animation ≈ 32 s of "pipeline time"
const COMMITS = [
  'ci: promoción dev → test → prod con la misma imagen',
  'infra: RDS, Redis y secretos en Secrets Manager',
  'infra: dashboard, alarmas y runbooks en CloudWatch',
  'test: pruebas de integración con Newman en el CI',
  'fix(seguridad): actualizar http-proxy-middleware',
  'infra: notificaciones por mail con Lambda y SNS'
];
const pipe = document.getElementById('pipe');
const rowsEl = document.getElementById('p-rows');
const clock = document.getElementById('p-clock');
const status = document.getElementById('p-status');
const sha = document.getElementById('p-sha');
const msg = document.getElementById('p-msg');

rowsEl.innerHTML = STAGES.map(st => st.g
  ? `<div class="grp">${st.g}</div>`
  : `<div class="row"><span class="ic"></span><span class="nm">${st.n}</span>
      <span class="trk"><span class="bar" style="left:${st.s / END * 100}%;width:${st.d / END * 100}%"><span class="fill"></span></span></span>
      <span class="dur"></span></div>`).join('');
const jobs = STAGES.filter(st => !st.g);
const rowNodes = [...rowsEl.querySelectorAll('.row')];
jobs.forEach((j, i) => { j.el = rowNodes[i]; j.fill = j.el.querySelector('.fill'); j.dur = j.el.querySelector('.dur'); j.state = ''; });

const fmt = sec => { const s = Math.round(sec * SCALE); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const hex = () => Math.floor(Math.random() * 0xfffffff).toString(16).padStart(7, '0');
let run = 0, t0 = 0, visible = true, raf = 0;

function newRun() {
  sha.textContent = hex();
  msg.textContent = COMMITS[run++ % COMMITS.length];
  jobs.forEach(j => { j.state = ''; j.el.className = 'row'; j.fill.style.transform = 'scaleX(0)'; j.dur.textContent = ''; });
  pipe.className = 'pipe run';
}

function paint(t) {
  let waiting = false, running = 0;
  for (const j of jobs) {
    const p = Math.min(Math.max((t - j.s) / j.d, 0), 1);
    const st = p >= 1 ? 'ok' : p > 0 ? (j.wait ? 'wait' : 'run') : '';
    if (st !== j.state) {
      j.state = st; j.el.className = 'row ' + st;
      if (st === 'ok') j.dur.textContent = j.wait ? 'ok' : fmt(j.d);
    }
    if (st === 'wait') waiting = true;
    if (st === 'run') running++;
    j.fill.style.transform = `scaleX(${p})`;
  }
  const tc = Math.min(t, END);
  clock.textContent = fmt(tc);
  if (t >= END) { pipe.className = 'pipe ok'; status.textContent = 'Desplegado en producción'; }
  else if (waiting) status.textContent = 'Esperando aprobación para prod';
  else status.textContent = t < 5.5 ? `CI en curso · ${running} job${running === 1 ? '' : 's'}` : 'Desplegando';
}

function loop(now) {
  if (!t0) { t0 = now; newRun(); }
  const t = (now - t0) / 1000;
  paint(t);
  if (t > END + HOLD) t0 = 0;
  raf = visible ? requestAnimationFrame(loop) : 0;
}

if (reduce) { newRun(); paint(END); }
else {
  const io = new IntersectionObserver(es => {
    visible = es[0].isIntersecting && !document.hidden;
    if (visible && !raf) { t0 = t0 ? t0 : 0; raf = requestAnimationFrame(loop); }
  });
  io.observe(pipe);
  document.addEventListener('visibilitychange', () => {
    visible = !document.hidden;
    if (visible && !raf) raf = requestAnimationFrame(loop);
  });
}

/* ---------- Architecture diagram ---------- */
const NS = 'http://www.w3.org/2000/svg';
const svg = document.getElementById('arch');
const N = {
  users: [60, 270, 'Usuarios', 'navegador'],
  gha: [60, 60, 'GitHub Actions', 'CD'],
  ecr: [200, 60, 'ECR', 'imágenes'],
  alb: [200, 270, 'ALB público', 'HTTP :80'],
  ui: [350, 200, 'ui', 'Node.js'],
  admin: [350, 340, 'admin', 'Node.js'],
  ialb: [490, 200, 'ALB interno', 'ruteo'],
  catalog: [640, 130, 'catalog', 'Go'],
  carts: [640, 205, 'carts', 'Python'],
  checkout: [640, 280, 'checkout', 'NestJS'],
  orders: [640, 355, 'orders', 'Go'],
  rds: [850, 190, 'RDS', 'PostgreSQL 16'],
  redis: [850, 320, 'ElastiCache', 'Redis'],
  sm: [850, 60, 'Secrets Manager', 'contraseñas'],
  cw: [350, 495, 'CloudWatch', '11 alarmas'],
  sns: [520, 495, 'SNS', 'tero-alertas'],
  lambda: [690, 495, 'Lambda', 'Python 3.12'],
  mail: [850, 495, 'Mail', 'equipo']
};
const W = 118, H = 46;
const box = (x, y, w, h, label) => `<rect class="grp-box" x="${x}" y="${y}" width="${w}" height="${h}" rx="12"/><text class="grp-lbl" x="${x + 12}" y="${y + 20}">${label}</text>`;
svg.innerHTML =
  box(275, 100, 440, 300, 'ECS Fargate · un clúster por ambiente') +
  box(770, 130, 160, 250, 'Subredes privadas') +
  '<g id="edges"></g><g id="nodes"></g><g id="pks"></g>';
const gE = svg.querySelector('#edges'), gN = svg.querySelector('#nodes'), gP = svg.querySelector('#pks');

gN.innerHTML = Object.entries(N).map(([k, [x, y, a, b]]) =>
  `<g class="node" data-k="${k}"><rect x="${x - W / 2}" y="${y - H / 2}" width="${W}" height="${H}" rx="8"/>` +
  `<text x="${x}" y="${y - 2}">${a}</text><text class="s" x="${x}" y="${y + 14}">${b}</text></g>`).join('');

// orthogonal path between node edges
function route(a, b) {
  const [x1, y1] = N[a], [x2, y2] = N[b];
  if (Math.abs(y1 - y2) < 2) { const d = Math.sign(x2 - x1) * W / 2; return `M${x1 + d} ${y1}H${x2 - d}`; }
  if (Math.abs(x1 - x2) < 2) { const d = Math.sign(y2 - y1) * H / 2; return `M${x1} ${y1 + d}V${y2 - d}`; }
  if (b === 'cw') return `M${x1} ${y1 + H / 2}V${y2 - H / 2}`;
  const sx = x1 + Math.sign(x2 - x1) * W / 2, ex = x2 - Math.sign(x2 - x1) * W / 2, mx = (sx + ex) / 2;
  return `M${sx} ${y1}H${mx}V${y2}H${ex}`;
}
const EDGES = [
  ['users', 'alb'], ['alb', 'ui'], ['alb', 'admin'], ['ui', 'ialb'],
  ['ialb', 'catalog'], ['ialb', 'carts'], ['ialb', 'checkout'], ['ialb', 'orders'],
  ['catalog', 'rds'], ['carts', 'rds'], ['orders', 'rds'], ['checkout', 'redis'],
  ['gha', 'ecr'], ['ecr', 'ui'], ['sm', 'catalog'],
  ['admin', 'cw'], ['cw', 'sns'], ['sns', 'lambda'], ['lambda', 'mail']
];
const E = {};
for (const [a, b] of EDGES) {
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', route(a, b)); p.setAttribute('class', 'edge');
  gE.appendChild(p); E[a + '>' + b] = p;
}
// custom path ECR → ECS cluster drops into ui (draw over the top)
E['ecr>ui'].setAttribute('d', `M${200 + W / 2} 60H350V${200 - H / 2}`);
E['sm>catalog'].setAttribute('d', `M${850 - W / 2} 60H640V${130 - H / 2}`);
E['admin>cw'].setAttribute('d', `M350 ${340 + H / 2}V${495 - H / 2}`);

const FLOWS = {
  req: {
    steps: [
      [['users', 'alb'], 'Una compra entra por el ALB público, que reparte el tráfico entre las tareas de ui.'],
      [['alb', 'ui'], 'La ui funciona como puerta de entrada: el navegador nunca habla directo con los servicios.'],
      [['ui', 'ialb'], 'Las llamadas a la API pasan por un ALB interno que no es alcanzable desde internet.'],
      [['ialb', 'carts', 'ialb', 'checkout'], 'El carrito y el checkout se resuelven en servicios separados, cada uno con su propia imagen.'],
      [['carts', 'rds', 'checkout', 'redis'], 'Los datos viven en RDS PostgreSQL y ElastiCache Redis, en subredes privadas sin salida a internet.']
    ]
  },
  dep: {
    steps: [
      [['gha', 'ecr'], 'Tras pasar los gates del CI, GitHub Actions construye cada imagen una sola vez, la escanea con Trivy y la publica en ECR con tag inmutable.'],
      [['ecr', 'ui'], 'ECS toma la nueva versión y reemplaza las tareas sin cortar el servicio. Primero en dev, después en test.'],
      [['sm', 'catalog'], 'Las contraseñas no viajan en el pipeline: cada tarea las lee de Secrets Manager al arrancar.'],
      [[], 'Producción exige una aprobación manual y recibe exactamente la misma imagen que se probó en test.']
    ]
  },
  alr: {
    steps: [
      [['admin', 'cw'], 'Los servicios mandan logs y métricas a CloudWatch, que evalúa 11 alarmas por ambiente: CPU, memoria, errores 5xx, latencia y servicios sin tareas sanas.'],
      [['cw', 'sns'], 'Cuando una alarma se dispara, publica en un tópico SNS compartido entre ambientes.'],
      [['sns', 'lambda'], 'Una Lambda traduce la alarma (o un hallazgo nuevo del escaneo de ECR) a un mensaje legible.'],
      [['lambda', 'mail'], 'El equipo recibe un mail que dice qué falló, en qué ambiente y qué runbook seguir.']
    ]
  }
};
const cap = document.getElementById('a-cap');
const nodeEls = Object.fromEntries([...gN.children].map(g => [g.dataset.k, g]));
let flow = 'req', step = 0, stepT = 0, auto = true, archVisible = false, archRaf = 0, packets = [];

function setStep() {
  const [path, text] = FLOWS[flow].steps[step];
  svg.classList.add('dim');
  cap.textContent = text;
  // light everything from previous steps of the flow + current
  Object.values(E).forEach(e => e.classList.remove('on'));
  Object.values(nodeEls).forEach(n => n.classList.remove('on', 'hit'));
  FLOWS[flow].steps.slice(0, step + 1).forEach(([p]) => {
    for (let i = 0; i < p.length; i += 2) {
      E[p[i] + '>' + p[i + 1]].classList.add('on');
      nodeEls[p[i]].classList.add('on'); nodeEls[p[i + 1]].classList.add('on');
    }
  });
  if (flow === 'dep' && step === FLOWS.dep.steps.length - 1)
    ['ui', 'admin', 'catalog', 'carts', 'checkout', 'orders'].forEach(k => nodeEls[k].classList.add('hit'));
  gP.innerHTML = '';
  packets = [];
  for (let i = 0; i < path.length; i += 2) {
    const e = E[path[i] + '>' + path[i + 1]];
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', 6); c.setAttribute('class', 'pk');
    gP.appendChild(c);
    packets.push({ e, c, len: e.getTotalLength(), to: nodeEls[path[i + 1]] });
  }
  if (reduce) packets.forEach(p => { const pt = p.e.getPointAtLength(p.len); p.c.setAttribute('cx', pt.x); p.c.setAttribute('cy', pt.y); });
}

const STEP_MS = 2600, TRAVEL = 1100;
function archLoop(now) {
  if (!stepT) { stepT = now; setStep(); }
  const el = now - stepT;
  const k = Math.min(el / TRAVEL, 1), ease = 1 - (1 - k) ** 3;
  for (const p of packets) {
    const pt = p.e.getPointAtLength(p.len * ease);
    p.c.setAttribute('cx', pt.x); p.c.setAttribute('cy', pt.y);
    p.c.style.opacity = k >= 1 ? Math.max(0, 1 - (el - TRAVEL) / 500) : 1;
    if (k >= 1) p.to.classList.add('hit');
  }
  if (el > STEP_MS) {
    stepT = 0;
    step++;
    if (step >= FLOWS[flow].steps.length) {
      step = 0;
      if (auto) { const keys = Object.keys(FLOWS); select(keys[(keys.indexOf(flow) + 1) % keys.length], false); }
    }
  }
  archRaf = archVisible ? requestAnimationFrame(archLoop) : 0;
}

const btns = [...document.querySelectorAll('.seg button')];
function select(f, user) {
  flow = f; step = 0; stepT = 0;
  if (user) auto = false;
  btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.flow === f));
  if (reduce) { step = FLOWS[f].steps.length - 1; setStep(); cap.textContent = FLOWS[f].steps.map(s => s[1]).join(' '); }
}
btns.forEach(b => b.addEventListener('click', () => select(b.dataset.flow, true)));

if (reduce) select('req', true);
else {
  const archIo = new IntersectionObserver(es => {
    archVisible = es[0].isIntersecting && !document.hidden;
    if (archVisible && !archRaf) archRaf = requestAnimationFrame(archLoop);
  }, { threshold: 0.25 });
  archIo.observe(svg);
  cap.textContent = FLOWS.req.steps[0][1];
}

/* ---------- Contributions log ---------- */
const PRS = [
  [34, 'docker', 'Dockerfiles multi-stage y sin root para los servicios Node', 'Imágenes finales distroless con usuario nonroot.'],
  [35, 'ci', 'Build de los 6 servicios en cada Pull Request', 'Matriz de GitHub Actions: si un servicio no compila, el PR no entra.'],
  [46, 'ci', 'Análisis de calidad con SonarCloud y quality gate', 'El gate de calidad bloquea el merge.'],
  [53, 'test', 'Pruebas de integración con Newman en el CI', 'Levanta toda la app y recorre el flujo de compra completo.'],
  [55, 'infra', 'Base de datos RDS, Redis y secretos en Secrets Manager', 'Módulos de Terraform en subredes privadas.'],
  [61, 'ci', 'Despliegue automático Dev → Test → Prod con la misma imagen', 'Environments de GitHub con aprobación manual para producción.'],
  [62, 'fix', 'No volver a publicar en ECR una versión que ya existe', 'Hace que el CD sea re-ejecutable con tags inmutables.'],
  [63, 'infra', 'Notificaciones por mail con Lambda, SNS y escaneo de ECR', 'Alarmas y hallazgos de seguridad convertidos en mails legibles.'],
  [64, 'infra', 'Dashboard, alarmas y runbooks de observabilidad en CloudWatch', '11 alarmas por ambiente, cada una con su procedimiento.'],
  [70, 'security', 'Parche de http-proxy-middleware por una CVE nueva', 'Trivy la detectó en el CI de main sin que nadie hubiera tocado el código.'],
  [72, 'docs', 'Planificación, CI/CD y contenedores documentados', 'Tablero, pipelines y evidencia de cada requisito.'],
  [76, 'security', 'Limpieza de excepciones de Trivy ya corregidas', 'Menos ruido en el escaneo, sin excepciones vencidas.']
];
const REPO = 'https://github.com/nicolasaharonian/DevOps-Tero-2026/pull/';
document.getElementById('log').innerHTML = PRS.map(([n, ty, t, d]) =>
  `<li><a href="${REPO}${n}" target="_blank" rel="noopener">#${n}</a><span class="ty">${ty}</span><span class="tt">${t}<small>${d}</small></span></li>`).join('');

/* ---------- Stack ---------- */
const STACK = [
  ['Desarrollo web', 'PHP 8, JavaScript, HTML y CSS, Bootstrap, Node.js para scripts de build'],
  ['Backend y escritorio', 'Java 21, Spring Boot 3, Maven, Lombok, Java Swing; patrones MVP, Fachada, Observer y State'],
  ['Low-code', 'GeneXus: web en .NET y app Android desde un mismo modelo'],
  ['Bases de datos', 'MySQL con PDO, SQLite; RDS PostgreSQL y ElastiCache Redis en AWS'],
  ['Cloud · AWS', 'ECS Fargate, ECR, ALB, RDS, ElastiCache, Lambda, SNS, EventBridge, Secrets Manager, CloudWatch, S3, VPC'],
  ['Infraestructura como código', 'Terraform modular, workspaces por ambiente, variables por ambiente, state remoto en S3'],
  ['CI/CD', 'GitHub Actions: matrices, environments con aprobación, promoción de artefactos, workflows reutilizables'],
  ['Seguridad en el pipeline', 'Trivy (imágenes y dependencias), Gitleaks, Semgrep, SonarCloud, escaneo de ECR'],
  ['Contenedores', 'Docker multi-stage, imágenes distroless sin root, Docker Compose, nginx'],
  ['Pruebas y calidad', 'Postman y Newman, Vitest, quality gates'],
  ['Sistemas y deploy', 'Linux, Bash, SSH, Git y GitHub Flow, Vercel, GitHub Pages']
];
document.getElementById('stack-grid').innerHTML = STACK.map(([h, p]) => `<div class="sg rv"><h3>${h}</h3><p>${p}</p></div>`).join('');

/* ---------- Illustrations ---------- */
const ILLOS = {
  pipe: `<svg viewBox="0 0 320 200" aria-hidden="true"><rect class="f" x="10" y="20" width="300" height="160" rx="12"/>
    <text class="t" x="28" y="50">main · a1b2c3d</text>
    <path class="ln" d="M40 110H280"/>
    ${['build', 'scan', 'test', 'dev', 'test', 'prod'].map((l, i) => `<circle class="st${i === 5 ? ' pr' : ''}" style="animation-delay:${i * 0.55}s" cx="${40 + i * 48}" cy="110" r="11"/><text class="ts" x="${40 + i * 48}" y="146">${l}</text>`).join('')}
  </svg>`,
  shop: `<svg viewBox="0 0 320 200" aria-hidden="true"><rect class="f" x="10" y="10" width="300" height="180" rx="12"/>
    <circle class="m" cx="28" cy="27" r="4"/><circle class="m" cx="41" cy="27" r="4"/><circle class="m" cx="54" cy="27" r="4"/>
    <rect class="m o" x="24" y="44" width="150" height="14" rx="7"/>
    <rect class="a" x="232" y="42" width="64" height="18" rx="9"/><text class="tw" x="264" y="55">nuevo</text>
    ${[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const x = 24 + (i % 4) * 70, y = 72 + Math.floor(i / 4) * 58; return `<g class="pt${i === 7 ? ' nw' : ''}"><rect class="m o" x="${x}" y="${y}" width="60" height="30" rx="5"/><rect class="m" x="${x}" y="${y + 36}" width="44" height="5" rx="2"/><rect class="${i === 7 ? 'a' : 's'}" x="${x}" y="${y + 45}" width="24" height="5" rx="2"/></g>`; }).join('')}
  </svg>`,
  site: `<svg viewBox="0 0 320 200" aria-hidden="true"><rect class="f" x="10" y="10" width="300" height="180" rx="12"/>
    <circle class="m" cx="28" cy="27" r="4"/><circle class="m" cx="41" cy="27" r="4"/><circle class="m" cx="54" cy="27" r="4"/>
    <rect class="m o" x="70" y="21" width="160" height="12" rx="6"/>
    <rect class="a" x="26" y="50" width="30" height="5"/><rect class="m" x="26" y="62" width="120" height="14" rx="3"/><rect class="m o" x="26" y="84" width="150" height="6" rx="3"/><rect class="m o" x="26" y="96" width="130" height="6" rx="3"/>
    <rect class="m o" x="196" y="50" width="98" height="56" rx="6"/>
    ${['tests', 'trivy', 'pages'].map((l, i) => `<g class="ck" style="animation-delay:${i * 0.7}s"><circle class="s" cx="${44 + i * 92}" cy="150" r="10"/><path class="tk2" d="M${39 + i * 92} 150l4 4l7-8"/><text class="tl2" x="${60 + i * 92}" y="155">${l}</text></g>`).join('')}
  </svg>`,
  race: `<svg viewBox="0 0 320 200" aria-hidden="true"><rect class="f" x="10" y="14" width="300" height="172" rx="12"/>
    <text class="t" x="26" y="40">carrera 4 · en curso</text>
    ${[0, 1, 2, 3].map(i => `<path class="ln" d="M26 ${66 + i * 30}H232"/><circle class="${i === 2 ? 'a' : 's'} hr" style="animation-duration:${[5.2, 4.6, 4.1, 5.6][i]}s" cx="34" cy="${66 + i * 30}" r="7"/>`).join('')}
    <path class="fin" d="M232 54V166"/>
    <rect class="m o" x="246" y="56" width="50" height="104" rx="6"/>
    ${['3.2x', '1.8x', '2.5x', '4.0x'].map((o, i) => `<text class="ts" x="271" y="${78 + i * 24}">${o}</text>`).join('')}
  </svg>`,
  kitchen: `<svg viewBox="0 0 320 200" aria-hidden="true"><rect class="f" x="10" y="14" width="300" height="172" rx="12"/>
    ${['pedido', 'en cocina', 'listo'].map((l, i) => `<text class="ts" x="${62 + i * 98}" y="40">${l}</text><rect class="m o" x="${22 + i * 98}" y="50" width="80" height="124" rx="8"/>`).join('')}
    <rect class="m" x="30" y="128" width="64" height="20" rx="4"/><rect class="m" x="128" y="128" width="64" height="20" rx="4"/><rect class="m" x="226" y="64" width="64" height="20" rx="4"/>
    <g class="mv"><rect class="a" x="30" y="64" width="64" height="40" rx="5"/><rect class="pw" x="38" y="74" width="40" height="5" rx="2"/><rect class="pw" x="38" y="86" width="28" height="5" rx="2"/></g>
  </svg>`,
  ticket: `<svg viewBox="0 0 320 200" aria-hidden="true"><rect class="f" x="10" y="14" width="196" height="172" rx="12"/>
    <rect class="m" x="40" y="28" width="136" height="10" rx="5"/><text class="ts" x="108" y="56">escenario</text>
    ${[...Array(30)].map((_, i) => `<rect class="${i === 17 ? 'a seat' : (i % 7 === 3 ? 'm' : 's') + ' o'}" x="${36 + (i % 10) * 15}" y="${70 + Math.floor(i / 10) * 18}" width="11" height="11" rx="2"/>`).join('')}
    <rect class="m o" x="36" y="134" width="70" height="36" rx="6"/><rect class="m o" x="114" y="134" width="70" height="36" rx="6"/>
    <rect class="f" x="226" y="26" width="76" height="150" rx="14"/><rect class="scr" x="234" y="40" width="60" height="112" rx="5"/>
    <rect class="a" x="242" y="96" width="44" height="22" rx="4"/><rect class="m" x="242" y="54" width="44" height="6" rx="3"/><rect class="m" x="242" y="66" width="30" height="6" rx="3"/>
  </svg>`
};
document.querySelectorAll('[data-illo]').forEach(el => { el.innerHTML = ILLOS[el.dataset.illo]; });

/* ---------- Web projects ---------- */
const PROJECTS = [
  { id: 'tecnoshop', illo: 'shop', t: 'TecnoShopUy', k: 'Catálogo online de tecnología',
    d: 'Catálogo de productos con panel de administración y un sitio público rápido, sin base de datos en producción.',
    b: ['Scripts para cargar productos e imágenes en lote y actualizar precios con reglas escalonadas según el costo.',
        '2.358 productos en 93 categorías, con búsqueda, filtros, precio minorista y mayorista y stock.',
        'Panel en PHP y MySQL; el catálogo público se exporta a JSON y se sirve estático en Vercel, sin base de datos en producción.',
        'Scripts de auditoría de precios, limpieza de títulos y backups de la base.'],
    r: [['2.358', 'productos'], ['93', 'categorías'], ['0', 'servidores en producción']],
    s: 'PHP 8 · MySQL · JavaScript · Bootstrap · Vercel', link: ['https://tecnoshopuy.vercel.app', 'Ver el sitio ↗'] },
  { id: 'apuestas', illo: 'race', t: 'Hipódromo MalaPata', k: 'Apuestas a carreras · Java · proyecto individual',
    d: 'Aplicación web donde los jugadores apuestan a carreras de caballos en tiempo real y los administradores gestionan jornadas y carreras: abrir, cerrar, definir ganador y liquidar, desde un tablero con totales, comisiones y balance.',
    b: ['Spring Boot 4 sobre Java 21, con capas de presentación (MVP), fachada y servicios.',
        'Patrones aplicados donde resuelven algo: State para los estados de la carrera, Strategy para las modalidades Simple, Triple y Super, Observer y Command.',
        'Actualización en tiempo real con Server-Sent Events y un frontend en HTML, CSS y JavaScript sin frameworks.',
        '114 tests automatizados con JUnit 5, todos en verde.'],
    r: [['114', 'tests en verde'], ['74', 'clases'], ['26', 'commits']],
    shots: [['img/apuestas-jugador.jpg', 'Tablero del jugador: saldo, apuestas realizadas y nueva apuesta'], ['img/apuestas-admin.jpg', 'Panel de administración: totales de la jornada y próximas carreras']],
    s: 'Java 21 · Spring Boot 4 · Maven · Lombok · Server-Sent Events · JUnit 5', link: ['https://github.com/GastonCornacchione/apuestas-carreras-springboot', 'Ver el código ↗'] },
  { id: 'restaurante', illo: 'kitchen', t: 'Pedidos de restaurante desde la mesa', k: 'Aplicación de escritorio en Java · proyecto individual',
    d: 'Cada mesa tiene un dispositivo para pedir; cocina y bar reciben y despachan los pedidos, se controla el stock de insumos y al cerrar la cuenta se aplica un beneficio según el tipo de cliente.',
    b: ['Estados de pedido, servicio y dispositivo modelados con el patrón State.',
        'Beneficios por tipo de cliente (frecuente, preferencial, de la casa) con Strategy.',
        'MVC con fachada Singleton y Observer para mantener las pantallas sincronizadas.',
        'Es el proyecto anterior al Hipódromo: entre los dos se ve el salto de escritorio a web y a tests automatizados.'],
    r: [['50', 'clases'], ['~2.500', 'líneas de código'], ['26', 'commits']],
    s: 'Java · Swing · NetBeans · Ant', link: ['https://github.com/GastonCornacchione/restaurante-java-swing', 'Ver el código ↗'] },
  { id: 'entradas', illo: 'ticket', t: 'Venta de entradas a espectáculos', k: 'Low-code · proyecto en equipo',
    d: 'Backoffice web y app Android para vender entradas, desarrollados en GeneXus junto a Gian.',
    b: ['Países, lugares con sectores y capacidad, tipos de espectáculo y espectáculos con precio por sector.',
        'Clientes, entradas, invitaciones y facturas, con reportes en PDF (ticket, factura y listados).',
        'Cambio masivo de precios.',
        'Un mismo modelo genera la web en .NET 8 y la app Android, sobre SQL Server.'],
    r: [['11', 'tablas'], ['8', 'transacciones'], ['2', 'plataformas']],
    s: 'GeneXus · .NET 8 · Android · SQL Server', link: ['https://github.com/GastonCornacchione/entradas-genexus', 'Ver la documentación ↗'] }
];
document.getElementById('projects').innerHTML = PROJECTS.map(p => `
  <article class="proj rv" id="${p.id}">
    <div class="pv"><span class="illo" data-illo="${p.illo}">${ILLOS[p.illo]}</span></div>
    <div class="pt-txt">
      <p class="eyebrow">${p.k}</p>
      <h3 class="h3big">${p.t}</h3>
      <p class="txt">${p.d}</p>
      ${p.r ? `<div class="pfigs">${p.r.map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join('')}</div>` : ''}
      <ul class="lessons">${p.b.map(x => `<li>${x}</li>`).join('')}</ul>
      <p class="tags">${p.s}</p>
      ${p.link ? `<a class="btn" href="${p.link[0]}" target="_blank" rel="noopener">${p.link[1]}</a>` : `<p class="priv">${p.note || 'Código en repositorio privado'}</p>`}
    </div>
    ${p.shots ? `<div class="shots">${p.shots.map(([src, alt]) => `<figure><img src="${src}" alt="${alt}" loading="lazy"><figcaption>${alt}</figcaption></figure>`).join('')}</div>` : ''}
  </article>`).join('');

const OTHERS = [
  ['RedGestor', 'Gestión de equipos de red con login y respaldos.', 'PHP · SQLite · Bootstrap'],
  ['Restaurante en PHP', 'MVC armado a mano, sin framework: router, controladores, servicios y repositorios.', 'PHP · MySQL'],
  ['Automotora', 'ABM de vehículos y sucursales con subida de imágenes.', 'PHP · MySQL']
];
document.getElementById('projects').insertAdjacentHTML('beforeend', `
  <div class="mini rv"><h3>Otros proyectos</h3><ul>${OTHERS.map(([t, d, s]) => `<li><b>${t}</b><span>${d}</span><span class="tg">${s}</span></li>`).join('')}</ul></div>
  <div class="support rv"><h3>Soporte de sistemas en producción</h3>
  <p class="txt">Además de desarrollar, brindo soporte a sistemas de autoservicio en tótems que ya están en uso, y reviso lo que haga falta cuando surge algún problema.</p></div>`);

/* ---------- Reveal on scroll ---------- */
const revealIo = new IntersectionObserver(es => {
  es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealIo.unobserve(e.target); } });
}, { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.rv').forEach(el => revealIo.observe(el));
document.querySelectorAll('.log li').forEach((el, i) => { el.style.transitionDelay = `${(i % 6) * 60}ms`; revealIo.observe(el); });
}
