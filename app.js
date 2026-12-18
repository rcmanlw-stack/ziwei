const STORAGE_KEY = 'ziwei_app_last_settings_v2';

function getTodayDateString() {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function initLunarSelectors() {
  const monthNames = ['正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','冬月','臘月'];
  const dayNames = [
    '初一','初二','初三','初四','初五','初六','初七','初八','初九','初十',
    '十一','十二','十三','十四','十五','十六','十七','十八','十九','二十',
    '廿一','廿二','廿三','廿四','廿五','廿六','廿七','廿八','廿九','三十'
  ];

  const mSelect = document.getElementById('lunarMonth');
  monthNames.forEach((name, idx) => mSelect.add(new Option(name, idx + 1)));

  const dSelect = document.getElementById('lunarDay');
  dayNames.forEach((name, idx) => dSelect.add(new Option(name, idx + 1)));
}

function toggleCalendarMode() {
  const isLunar = document.getElementById('calType').value === 'lunar';
  document.getElementById('solarGroup').style.display = isLunar ? 'none' : '';
  document.getElementById('lunarGroup').style.display = isLunar ? '' : 'none';
}

function saveSettingsToLocal() {
  const settings = {
    calType: document.getElementById('calType').value,
    solarDate: document.getElementById('solarDate').value,
    lunarYear: document.getElementById('lunarYear').value,
    lunarMonth: document.getElementById('lunarMonth').value,
    lunarDay: document.getElementById('lunarDay').value,
    isLeapMonth: document.getElementById('isLeapMonth').checked,
    hourIdx: document.getElementById('hourIdx').value,
    gender: document.getElementById('gender').value,
    yearRule: document.getElementById('yearRule').value,
    leapRule: document.getElementById('leapRule').value,
    lateZiRule: document.getElementById('lateZiRule').value
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (e) {}
}

function loadSettingsOrDefault() {
  const todayStr = getTodayDateString();
  const todayLunar = CalendarModule.rawSolarToLunar(new Date());

  document.getElementById('solarDate').value = todayStr;
  document.getElementById('lunarYear').value = todayLunar.lunarYear;
  document.getElementById('lunarMonth').value = todayLunar.lunarMonth;
  document.getElementById('lunarDay').value = todayLunar.lunarDay;
  document.getElementById('isLeapMonth').checked = todayLunar.isLeap;

  try {
    const savedRaw = localStorage.getItem(STORAGE_KEY);
    if (!savedRaw) return;
    const saved = JSON.parse(savedRaw);

    if (saved.calType) document.getElementById('calType').value = saved.calType;
    if (saved.solarDate) document.getElementById('solarDate').value = saved.solarDate;
    if (saved.lunarYear) document.getElementById('lunarYear').value = saved.lunarYear;
    if (saved.lunarMonth) document.getElementById('lunarMonth').value = saved.lunarMonth;
    if (saved.lunarDay) document.getElementById('lunarDay').value = saved.lunarDay;
    if (typeof saved.isLeapMonth === 'boolean') document.getElementById('isLeapMonth').checked = saved.isLeapMonth;
    if (saved.hourIdx) document.getElementById('hourIdx').value = saved.hourIdx;
    if (saved.gender) document.getElementById('gender').value = saved.gender;
    if (saved.yearRule) document.getElementById('yearRule').value = saved.yearRule;
    if (saved.leapRule) document.getElementById('leapRule').value = saved.leapRule;
    if (saved.lateZiRule) document.getElementById('lateZiRule').value = saved.lateZiRule;
  } catch (e) {}
}

function runApp() {
  const calType = document.getElementById('calType').value;
  const hourIdx = parseInt(document.getElementById('hourIdx').value, 10);
  const gender = document.getElementById('gender').value;
  const yearRule = document.getElementById('yearRule').value;
  const leapRule = document.getElementById('leapRule').value;
  const lateZiRule = document.getElementById('lateZiRule').value;
  const addOneDay = (hourIdx === 12 && lateZiRule === 'nextDay');

  let lunar;
  if (calType === 'solar') {
    const dateStr = document.getElementById('solarDate').value;
    if (!dateStr) return;
    lunar = CalendarModule.solarToLunar(dateStr, hourIdx, addOneDay, yearRule);
  } else {
    const lYear = parseInt(document.getElementById('lunarYear').value, 10);
    if (!lYear || lYear < 1901 || lYear > 2099) return; // 打字輸入未滿4位數時暫不重排
    const lMonth = parseInt(document.getElementById('lunarMonth').value, 10);
    const lDay = parseInt(document.getElementById('lunarDay').value, 10);
    const isLeap = document.getElementById('isLeapMonth').checked;
    lunar = CalendarModule.fromLunarInput(lYear, lMonth, lDay, isLeap, hourIdx, addOneDay, yearRule);
  }

  saveSettingsToLocal();

  const chartData = ZiWeiEngine.generate(lunar, hourIdx, gender, leapRule);
  UIRenderer.render(chartData);
}

const autoTriggerIds = [
  'solarDate', 'lunarMonth', 'lunarDay', 'isLeapMonth',
  'hourIdx', 'gender', 'yearRule', 'leapRule', 'lateZiRule'
];
autoTriggerIds.forEach(id => {
  document.getElementById(id).addEventListener('change', runApp);
});

// 舊曆年份支援打字即時更新（滿4位有效年份即自動重排）
document.getElementById('lunarYear').addEventListener('input', runApp);

document.getElementById('calType').addEventListener('change', () => {
  toggleCalendarMode();
  runApp();
});

document.getElementById('runBtn').addEventListener('click', runApp);

// 手機版全畫面設定面板：底部「設定」掣開啟，「確定」關閉並顯示命盤結果
const openSettingsBtn = document.getElementById('openSettingsBtn');
const confirmSettingsBtn = document.getElementById('confirmSettingsBtn');
function setSettingsOpen(open) {
  document.body.classList.toggle('settings-open', open);
  openSettingsBtn.setAttribute('aria-expanded', String(open));
}
openSettingsBtn.addEventListener('click', () => setSettingsOpen(true));
confirmSettingsBtn.addEventListener('click', () => {
  runApp();
  setSettingsOpen(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.body.classList.contains('settings-open')) {
    setSettingsOpen(false);
  }
});

// 完整重置所有選項（包含時辰與性別）為預設今天
document.getElementById('resetTodayBtn').addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEY);
  document.getElementById('calType').value = 'solar';
  document.getElementById('hourIdx').value = '3';
  document.getElementById('gender').value = 'M';
  document.getElementById('yearRule').value = 'lunarNewYear';
  document.getElementById('leapRule').value = 'half';
  document.getElementById('lateZiRule').value = 'nextDay';
  toggleCalendarMode();
  loadSettingsOrDefault();
  runApp();
});

window.addEventListener('DOMContentLoaded', () => {
  initLunarSelectors();
  loadSettingsOrDefault();
  toggleCalendarMode();
  runApp();
});


// 放大功能：四段倍率（1 / 1.4 / 1.8 / 2.2 倍），放大後可拖動捲動查看，倍率記住
const ZOOM_LEVELS = [1, 1.4, 1.8, 2.2];
let zoomIdx = 0;
try {
  const savedZoom = parseInt(localStorage.getItem('ziwei_zoom_idx'), 10);
  if (savedZoom >= 0 && savedZoom < ZOOM_LEVELS.length) zoomIdx = savedZoom;
} catch (e) {}
function applyZoom() {
  const wrap = document.getElementById('boardWrap');
  const board = document.getElementById('board');
  // 記住目前畫面中心在命盤中的相對位置，放大/縮小後保持中心不動
  const cx = wrap.scrollWidth ? (wrap.scrollLeft + wrap.clientWidth / 2) / wrap.scrollWidth : 0.5;
  const cy = wrap.scrollHeight ? (wrap.scrollTop + wrap.clientHeight / 2) / wrap.scrollHeight : 0.5;
  const scale = ZOOM_LEVELS[zoomIdx];
  // 用 transform 放大（各瀏覽器一致），寬高維持 100%，放大後超出部分可捲動
  board.style.transform = 'scale(' + scale + ')';
  board.style.width = '100%';
  board.style.height = '100%';
  wrap.scrollLeft = cx * wrap.scrollWidth - wrap.clientWidth / 2;
  wrap.scrollTop = cy * wrap.scrollHeight - wrap.clientHeight / 2;
  document.querySelectorAll('.zoom-in-btn').forEach(b => { b.disabled = zoomIdx >= ZOOM_LEVELS.length - 1; });
  document.querySelectorAll('.zoom-out-btn').forEach(b => { b.disabled = zoomIdx <= 0; });
  try { localStorage.setItem('ziwei_zoom_idx', String(zoomIdx)); } catch (e) {}
}
document.querySelectorAll('.zoom-in-btn').forEach(b => b.addEventListener('click', () => {
  if (zoomIdx < ZOOM_LEVELS.length - 1) { zoomIdx++; applyZoom(); }
}));
document.querySelectorAll('.zoom-out-btn').forEach(b => b.addEventListener('click', () => {
  if (zoomIdx > 0) { zoomIdx--; applyZoom(); }
}));
applyZoom();


// 簡單版 / 詳細版切換：詳細版顯示小限、十二神與全部雜曜
const detailLevelSelect = document.getElementById('detailLevel');
function applyDetailLevel() {
  document.body.classList.toggle('detailed', detailLevelSelect.value === 'detailed');
  try { localStorage.setItem('ziwei_detail_level', detailLevelSelect.value); } catch (e) {}
}
try {
  const savedDetail = localStorage.getItem('ziwei_detail_level');
  if (savedDetail === 'detailed' || savedDetail === 'simple') detailLevelSelect.value = savedDetail;
} catch (e) {}
detailLevelSelect.addEventListener('change', applyDetailLevel);
applyDetailLevel();


// 詳細分析面板
const analysisPanel = document.getElementById('analysisPanel');
document.querySelectorAll('.analysis-btn').forEach(b => b.addEventListener('click', () => {
  if (!UIRenderer.currentData) return;
  document.getElementById('analysisContent').innerHTML = AnalysisModule.generate(UIRenderer.currentData);
  analysisPanel.classList.add('open');
  analysisPanel.scrollTop = 0;
}));
document.getElementById('closeAnalysisBtn').addEventListener('click', () => {
  analysisPanel.classList.remove('open');
});
