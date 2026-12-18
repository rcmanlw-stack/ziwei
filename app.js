function runApp() {
  const dateStr = document.getElementById('solarDate').value;
  const hourIdx = parseInt(document.getElementById('hourIdx').value, 10);
  const gender = document.getElementById('gender').value;
  const leapRule = document.getElementById('leapRule').value;
  const lateZiRule = document.getElementById('lateZiRule').value;

  if (!dateStr) return;

  // 若選擇「晚子 (12)」且設定為「算隔日」，則陽曆日期自動加 1 天
  const addOneDay = (hourIdx === 12 && lateZiRule === 'nextDay');
  const lunar = CalendarModule.solarToLunar(dateStr, addOneDay);
  const chartData = ZiWeiEngine.generate(lunar, hourIdx, gender, leapRule);
  
  UIRenderer.render(chartData);
}

document.getElementById('runBtn').addEventListener('click', runApp);
// 切換規則選單時即時重算命盤
document.getElementById('leapRule').addEventListener('change', runApp);
document.getElementById('lateZiRule').addEventListener('change', runApp);
window.addEventListener('DOMContentLoaded', runApp);
