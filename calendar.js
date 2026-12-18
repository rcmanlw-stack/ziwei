const CalendarModule = {
  parseChineseNum(str) {
    if (!str) return 1;
    const clean = str.replace(/[閏月日初]/g, '');
    if (/^\d+$/.test(clean)) return parseInt(clean, 10);
    if (clean === '正') return 1;
    if (clean === '冬') return 11;
    if (clean === '臘') return 12;

    const map = { '一':1, '二':2, '三':3, '四':4, '五':5, '六':6, '七':7, '八':8, '九':9, '十':10 };
    if (clean.startsWith('廿')) return 20 + (map[clean[1]] || 0);
    if (clean.startsWith('卅')) return 30 + (map[clean[1]] || 0);
    if (clean.startsWith('十')) return 10 + (map[clean[1]] || 0);
    if (clean.endsWith('十')) return (map[clean[0]] || 1) * 10;
    return map[clean] || 1;
  },

  // 新增 addOneDay 參數處理晚子時跨日
  solarToLunar(dateStr, addOneDay = false) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const date = new Date(y, m - 1, d, 12, 0, 0);
    if (addOneDay) {
      date.setDate(date.getDate() + 1);
    }

    const fmt = new Intl.DateTimeFormat('zh-TW-u-ca-chinese', {
      year: 'numeric', month: 'numeric', day: 'numeric'
    });
    const parts = fmt.formatToParts(date);
    const rawYear = parts.find(p => p.type === 'relatedYear')?.value || String(y);
    const rawMonth = parts.find(p => p.type === 'month')?.value || '1';
    const rawDay = parts.find(p => p.type === 'day')?.value || '1';

    const lunarYear = parseInt(rawYear.replace(/\D/g, ''), 10) || y;
    const isLeap = rawMonth.includes('閏');
    const lunarMonth = this.parseChineseNum(rawMonth);
    const lunarDay = this.parseChineseNum(rawDay);

    const yearStemIdx = ((lunarYear - 4) % 10 + 10) % 10;
    const yearBranchIdx = ((lunarYear - 4) % 12 + 12) % 12;

    return {
      solarDate: dateStr,
      isNextDayApplied: addOneDay,
      lunarYear,
      lunarMonth,
      lunarDay,
      isLeap,
      yearStemIdx,
      yearBranchIdx,
      yearGanZhi: Constants.STEMS[yearStemIdx] + Constants.BRANCHES[yearBranchIdx]
    };
  }
};
