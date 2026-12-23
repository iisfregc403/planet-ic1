/* 行星旅行社 main.js：所有互動邏輯都在這裡（資料在 data.js） */
const $  = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => [...p.querySelectorAll(s)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const texture = id => `assets/images/${id}.jpg`;

/* ---------- 1. 載入動畫：頁面載入完成後淡出 ---------- */
window.addEventListener('load', () => {
  setTimeout(() => document.body.classList.add('loaded'), 600);
});

/* ---------- 2. 手機漢堡選單 ---------- */
const burger = $('#burger'), menu = $('#menu');
function toggleMenu(open) {
  menu.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
}
burger.addEventListener('click', () => toggleMenu(!menu.classList.contains('open')));
menu.addEventListener('click', e => { if (e.target.matches('a')) toggleMenu(false); });

/* ---------- 3. 動態產生行星卡片 + 分類篩選 ---------- */
const grid = $('#planetGrid');
let currentFilter = '全部';

function renderCards() {
  grid.innerHTML = '';
  planets
    .filter(p => currentFilter === '全部' || p.type === currentFilter)
    .forEach(p => {
      const card = document.createElement('article');
      card.className = 'card';
      card.dataset.id = p.id;
      card.style.setProperty('--c', p.color);
      card.innerHTML = `
        <div class="planet3d${p.id === 'saturn' ? ' saturn' : ''}">
          <div class="ring ring-back"></div>
          <div class="globe" style="background-image:url(${texture(p.id)})" role="img"
               aria-label="${p.name}（${p.en}），可左右拖曳旋轉" title="左右拖曳可以轉動行星"></div>
          <div class="ring ring-front"></div>
        </div>
        <div class="card-body">
          <h3>${p.name}<small>${p.en}</small></h3>
          <p>${p.tagline}</p>
          <button type="button">看旅遊簡介</button>
        </div>`;
      grid.appendChild(card);
    });
}
$$('.chip').forEach(chip => chip.addEventListener('click', () => {
  currentFilter = chip.dataset.filter;
  $$('.chip').forEach(c => c.setAttribute('aria-pressed', c === chip));
  renderCards();
}));
// 事件委派：只在 grid 上綁一次，點到任何卡片都會開彈窗
grid.addEventListener('click', e => {
  if (moved && e.target.closest('.globe')) return; // 剛剛是拖曳行星，不開彈窗
  const card = e.target.closest('.card');
  if (card) openModal(planets.findIndex(p => p.id === card.dataset.id));
});

/* ---------- 4. 彈窗（Modal）：用原生 <dialog> ---------- */
const modal = $('#modal');
let modalIndex = 0;

function openModal(i) {
  modalIndex = (i + planets.length) % planets.length; // 首尾相接
  const p = planets[modalIndex];
  $('#mGlobe').style.backgroundImage = `url(${texture(p.id)})`;
  $('#mGlobe').setAttribute('aria-label', `${p.name}（${p.en}），可左右拖曳旋轉`);
  $('#mPlanet').classList.toggle('saturn', p.id === 'saturn');
  $('#mTitle').textContent = `${p.name} ${p.en}`;
  $('#mDesc').textContent = p.desc;
  $('#mTip').textContent = p.tip;
  $('#mFacts').innerHTML = `
    <dt>類型</dt><dd>${p.type}</dd>
    <dt>距離太陽</dt><dd>${p.au} AU</dd>
    <dt>直徑</dt><dd>${p.diameter} km</dd>
    <dt>一天</dt><dd>${p.day}</dd>
    <dt>一年</dt><dd>${p.year}</dd>
    <dt>溫度</dt><dd>${p.temp}</dd>`;
  if (!modal.open) modal.showModal();
}
$('#mPrev').addEventListener('click', () => openModal(modalIndex - 1));
$('#mNext').addEventListener('click', () => openModal(modalIndex + 1));
$('#mClose').addEventListener('click', () => modal.close());
modal.addEventListener('click', e => { if (e.target === modal) modal.close(); }); // 點背景關閉
document.addEventListener('keydown', e => {
  if (!modal.open) return;
  if (e.key === 'ArrowLeft') openModal(modalIndex - 1);
  if (e.key === 'ArrowRight') openModal(modalIndex + 1);
});

/* ---------- 5. 體重換算：體重 × 重力倍數 ---------- */
const kg = $('#kg'), weightList = $('#weightList');
function renderWeight() {
  const w = Math.max(0, parseFloat(kg.value) || 0);
  weightList.innerHTML = planets
    .map(p => `<li><span>${p.name}</span><output>${(w * p.gravity).toFixed(1)} kg</output></li>`)
    .join('');
}
kg.addEventListener('input', renderWeight);
$('#weightForm').addEventListener('submit', e => e.preventDefault());

/* ---------- 6. 比較表格 ---------- */
$('#compareBody').innerHTML = planets.map(p => `
  <tr><th scope="row">${p.name}</th><td>${p.au}</td><td>${p.diameter}</td><td>${p.day}</td>
      <td>${p.year}</td><td>${p.gravity.toFixed(2)}</td><td>${p.moons}</td><td>${p.temp}</td></tr>`).join('');

/* ---------- 7. 滾動偵測：元素漸入 + 數字跳動（IntersectionObserver）---------- */
function countUp(el) {
  const end = Number(el.dataset.target);
  if (reduceMotion) { el.textContent = end; return; }
  const start = performance.now();
  (function step(now) {
    const k = Math.min((now - start) / 1200, 1);
    el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))); // 越接近終點越慢
    if (k < 1) requestAnimationFrame(step);
  })(start);
}
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('in');
    const num = entry.target.querySelector('[data-target]');
    if (num) countUp(num);
    observer.unobserve(entry.target); // 只觸發一次
  });
}, { threshold: 0.3 });
$$('.reveal').forEach(el => observer.observe(el));

/* ---------- 8. 回到頂部 + 閱讀進度條 ---------- */
const toTop = $('#toTop'), bar = $('#progress');
window.addEventListener('scroll', () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  toTop.classList.toggle('show', scrollY > 400);
  bar.style.width = (max > 0 ? scrollY / max * 100 : 0) + '%';
}, { passive: true });
toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));

/* ---------- 9. 星空 canvas ---------- */
const cv = $('#stars'), ctx = cv.getContext('2d');
let stars = [];
function sizeStars() {
  cv.width = cv.offsetWidth;
  cv.height = cv.offsetHeight;
  const count = Math.round(cv.width * cv.height / 6000);
  stars = Array.from({ length: count }, () => ({
    x: Math.random() * cv.width, y: Math.random() * cv.height,
    r: Math.random() * 1.4 + 0.2, phase: Math.random() * 6.28
  }));
  if (reduceMotion) drawStars(0);
}
function drawStars(t) {
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = '#fff';
  stars.forEach(s => {
    ctx.globalAlpha = reduceMotion ? 0.8 : 0.5 + 0.5 * Math.sin(t / 900 + s.phase); // 閃爍
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, 6.283);
    ctx.fill();
  });
  if (!reduceMotion) requestAnimationFrame(drawStars);
}
sizeStars();
if (!reduceMotion) requestAnimationFrame(drawStars);
window.addEventListener('resize', sizeStars);

/* ---------- 10. 預約表單：選單、區間顯示、驗證 ---------- */
const form = $('#bookForm'), msg = $('#formMsg');
const budget = $('#budget'), budgetOut = $('#budgetOut');

$('#dest').innerHTML = '<option value="">請選擇目的地</option>' +
  planets.map(p => `<option value="${p.id}">${p.name} ${p.en}</option>`).join('');
$('#date').min = new Date().toISOString().split('T')[0]; // 不能選過去的日期
budget.addEventListener('input', () => { budgetOut.textContent = `${budget.value} 萬`; });

// 設定或清除某個欄位的錯誤提示；回傳 true 代表這欄通過
function setError(input, text) {
  const field = input.closest('.field');
  field.classList.toggle('error', Boolean(text));
  $('.hint', field).textContent = text || '';
  return !text;
}

form.addEventListener('submit', e => {
  e.preventDefault(); // 不讓表單真的送出
  const name = $('#fname'), email = $('#email'), date = $('#date'), dest = $('#dest');
  const results = [
    setError(name,  name.value.trim().length >= 2 ? '' : '請輸入至少 2 個字的姓名'),
    setError(email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value) ? '' : 'Email 格式不正確，例如 name@example.com'),
    setError(date,  date.value ? '' : '請選擇出發日期'),
    setError(dest,  dest.value ? '' : '請選擇目的地')
  ];
  if (results.includes(false)) {
    msg.textContent = '有欄位需要修正，請看紅色提示。';
    msg.className = 'msg bad';
    return;
  }
  const extras = $$('input[name="extra"]:checked', form).map(c => c.value);
  msg.textContent = `謝謝 ${name.value.trim()}！已為你預約 ${date.value} 前往${dest.selectedOptions[0].text}的` +
    `${form.elements.cabin.value}座位${extras.length ? '，加購：' + extras.join('、') : ''}。`;
  msg.className = 'msg ok';
  form.reset();
  budgetOut.textContent = '100 萬';
});

/* ---------- 11. 拖曳旋轉行星（卡片與彈窗共用）---------- */
let drag = null, moved = false;
function paint(g) { g.style.backgroundPositionX = (g.offset || 0) + 'px'; }

document.addEventListener('pointerdown', e => {
  moved = false;
  const g = e.target.closest('.globe');
  if (!g) return;
  drag = { g, x: e.clientX, offset: g.offset || 0 };
  g.classList.add('dragging');
  g.setPointerCapture(e.pointerId);   // 移出行星範圍也能繼續拖
});
document.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (Math.abs(dx) > 5) moved = true;
  drag.g.offset = drag.offset + dx;
  paint(drag.g);
});
['pointerup', 'pointercancel'].forEach(type => document.addEventListener(type, () => {
  if (drag) drag.g.classList.remove('dragging');
  drag = null;
}));
// 沒在拖曳的行星自動慢慢轉（「減少動態效果」時不轉）
if (!reduceMotion) setInterval(() => {
  $$('.globe').forEach(g => {
    if (drag && drag.g === g) return;
    g.offset = (g.offset || 0) - 0.5;
    paint(g);
  });
}, 30);
/* ---------- 12. 互動音效：Web Audio 合成太空低頻聲（不需要音檔）---------- */
const soundBtn = $('#soundBtn');
let audioCtx, droneGain;
soundBtn.addEventListener('click', () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    droneGain = audioCtx.createGain();
    droneGain.gain.value = 0;
    droneGain.connect(audioCtx.destination);
    [55, 82.5, 110.7].forEach(freq => {       // 三個低頻疊在一起，聽起來像太空船引擎
      const osc = audioCtx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.connect(droneGain);
      osc.start();
    });
  }
  const on = soundBtn.getAttribute('aria-pressed') !== 'true';
  soundBtn.setAttribute('aria-pressed', on);
  soundBtn.textContent = `星際背景音：${on ? '開' : '關'}`;
  audioCtx.resume();
  droneGain.gain.setTargetAtTime(on ? 0.08 : 0, audioCtx.currentTime, 0.4); // 淡入淡出
});

/* ---------- 啟動 ---------- */
renderCards();
renderWeight();
