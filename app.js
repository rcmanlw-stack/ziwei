function runApp() {
  const dateStr = document.getElementById('solarDate').value;
  const hourIdx = parseInt(document.getElementById('hourIdx').value, 10);
  const gender = document.getElementById('gender').value;
  if (!dateStr) return;

  const lunar = CalendarModule.solarToLunar(dateStr);
  const chartData = ZiWeiEngine.generate(lunar, hourIdx, gender);
  UIRenderer.render(chartData);
}

document.getElementById('runBtn').addEventListener('click', runApp);
window.addEventListener('DOMContentLoaded', runApp);
