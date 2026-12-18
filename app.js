const STORAGE_KEY = 'ziwei_app_last_settings_v1';

function getTodayDateString() {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

// 初始化舊曆月份（正月～臘月）與日期（初一～三十）選單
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

// 切換國曆與舊曆輸入介面
function toggleCalendarMode() {
  const isLunar = document.getElementById('calType').value === 'lunar';
  document.getElementById('solarGroup').style.display = isLunar ? 'none' : 'inline';
  document.getElementById('lunarGroup').style.display = isLunar ? 'inline' : 'none';
}

// 將目前表單設定儲存到本地記憶 (localStorage)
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
    leapRule: document.getElementById('leapRule').value,
    lateZiRule: document.getElementById('lateZiRule').value
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (e) {
    // 忽略無痕模式或儲存空間受限錯誤
  }
}

// 從本地記憶讀取上次設定；若無紀錄則預設當天日期
function loadSettingsOrDefault() {
  const todayStr = getTodayDateString();
  const todayLunar = CalendarModule.solarToLunar(todayStr);

  // 先填入當天作為基礎預設值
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
    if (saved.leapRule) document.getElementById('leapRule').value = saved.leapRule;
    if (saved.lateZiRule) document.getElementById('lateZiRule').value = saved.lateZiRule;
  } catch (e) {
    // 若本地資料損毀則自動沿用當天預設值
  }
}

function runApp() {
  const calType = document.getElementById('calType').value;
  const hourIdx = parseInt(document.getElementById('hourIdx').value, 10);
  const gender = document.getElementById('gender').value;
  const leapRule = document.getElementById('leapRule').value;
  const lateZiRule = document.getElementById('lateZiRule').value;
  const addOneDay = (hourIdx === 12 && lateZiRule === 'nextDay');

  let lunar;
  if (calType === 'solar') {
    const dateStr = document.getElementById('solarDate').value;
    if (!dateStr) return;
    lunar = CalendarModule.solarToLunar(dateStr, addOneDay);
  } else {
    const lYear = parseInt(document.getElementById('lunarYear').value, 10) || 1970;
    const lMonth = parseInt(document.getElementById('lunarMonth').value, 10);
    const lDay = parseInt(document.getElementById('lunarDay').value, 10);
    const isLeap = document.getElementById('isLeapMonth').checked;
    lunar = CalendarModule.fromLunarInput(lYear, lMonth, lDay, isLeap, addOneDay);
  }

  // 每次排盤成功即自動寫入本地記憶
  saveSettingsToLocal();

  const chartData = ZiWeiEngine.generate(lunar, hourIdx, gender, leapRule);
  UIRenderer.render(chartData);
}

// 綁定事件
document.getElementById('calType').addEventListener('change', () => {
  toggleCalendarMode();
  runApp();
});
document.getElementById('runBtn').addEventListener('click', runApp);
document.getElementById('leapRule').addEventListener('change', runApp);
document.getElementById('lateZiRule').addEventListener('change', runApp);

// 清除記憶並恢復為當天即時盤
document.getElementById('resetTodayBtn').addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEY);
  document.getElementById('calType').value = 'solar';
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
