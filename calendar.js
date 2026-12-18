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

  // 統一建立 UTC+8（北京/香港標準時間）的時間戳記，避免海外時區偏移
  makeUTC8Timestamp(y, m, d, hour = 0, minute = 0) {
    return Date.UTC(y, m - 1, d, hour - 8, minute, 0);
  },

  // 計算指定西元年的立春精準資訊（回傳 UTC+8 物件與時間戳記）
  getLiChunInfo(year) {
    const C = year >= 2000 ? 3.87 : 4.6295;
    const y = year % 100;
    const leapCount = Math.floor((y - 1) / 4);
    const exact = (y * 0.2422 + C) - leapCount;
    const day = Math.floor(exact);
    const totalMinutes = Math.round((exact - day) * 24 * 60);
    const hour = Math.floor(totalMinutes / 60);
    const minute = totalMinutes % 60;

    return {
      month: 2,
      day,
      hour,
      minute,
      label: `2/${day} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
      timestamp: this.makeUTC8Timestamp(year, 2, day, hour, minute)
    };
  },

  // 取得時辰的起訖與中點小時（基於原始輸入日期）
  getHourWindow(hourIdx) {
    const windows = [
      { start: 0, end: 1, mid: 0.5 },   // 早子
      { start: 1, end: 3, mid: 2 },     // 丑
      { start: 3, end: 5, mid: 4 },     // 寅
      { start: 5, end: 7, mid: 6 },     // 卯
      { start: 7, end: 9, mid: 8 },     // 辰
      { start: 9, end: 11, mid: 10 },   // 巳
      { start: 11, end: 13, mid: 12 },  // 午
      { start: 13, end: 15, mid: 14 },  // 未
      { start: 15, end: 17, mid: 16 },  // 申
      { start: 17, end: 19, mid: 18 },  // 酉
      { start: 19, end: 21, mid: 20 },  // 戌
      { start: 21, end: 23, mid: 22 },  // 亥
      { start: 23, end: 24, mid: 23.5 } // 晚子
    ];
    return windows[hourIdx] || { start: 12, end: 12, mid: 12 };
  },

  // 基礎國曆轉農曆（鎖定 Asia/Shanghai 時區解析）
  rawSolarToLunar(dateObj) {
    const fmt = new Intl.DateTimeFormat('zh-TW-u-ca-chinese', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric', month: 'numeric', day: 'numeric'
    });
    const parts = fmt.formatToParts(dateObj);
    const rawYear = parts.find(p => p.type === 'relatedYear')?.value || String(dateObj.getUTCFullYear());
    const rawMonth = parts.find(p => p.type === 'month')?.value || '1';
    const rawDay = parts.find(p => p.type === 'day')?.value || '1';

    return {
      lunarYear: parseInt(rawYear.replace(/\D/g, ''), 10) || dateObj.getUTCFullYear(),
      isLeap: rawMonth.includes('閏'),
      lunarMonth: this.parseChineseNum(rawMonth),
      lunarDay: this.parseChineseNum(rawDay)
    };
  },

  // 國曆起盤主函數
  solarToLunar(dateStr, hourIdx, addOneDay = false, yearRule = 'lunarNewYear') {
    const [y, m, d] = dateStr.split('-').map(Number);
    // 使用 UTC+8 中午作為日基準，避免時區跨日偏差
    const baseMs = this.makeUTC8Timestamp(y, m, d, 12, 0);
    const effMs = addOneDay ? baseMs + 86400000 : baseMs;
    const effDateObj = new Date(effMs);

    // 取得實際排盤用的 UTC+8 年月日
    const utc8Date = new Date(effMs + 8 * 3600000);
    const effSolarStr = `${utc8Date.getUTCFullYear()}-${String(utc8Date.getUTCMonth() + 1).padStart(2, '0')}-${String(utc8Date.getUTCDate()).padStart(2, '0')}`;

    const lunarInfo = this.rawSolarToLunar(effDateObj);
    const warnings = [];

    // 1. 曆法上真實的農曆年干支（永遠以正月初一為界）
    const lunarStemIdx = ((lunarInfo.lunarYear - 4) % 10 + 10) % 10;
    const lunarBranchIdx = ((lunarInfo.lunarYear - 4) % 12 + 12) % 12;
    const lunarYearGanZhi = Constants.STEMS[lunarStemIdx] + Constants.BRANCHES[lunarBranchIdx];

    // 2. 起盤用的生年干支（依使用者選擇正月初一或立春交節）
    let ganZhiYear = lunarInfo.lunarYear;
    let liChunNote = '';

    if (yearRule === 'liChun') {
      const win = this.getHourWindow(hourIdx);
      const startMs = this.makeUTC8Timestamp(y, m, d, win.start, 0);
      const endMs = this.makeUTC8Timestamp(y, m, d, win.end, 0);
      const midMs = this.makeUTC8Timestamp(y, m, d, Math.floor(win.mid), (win.mid % 1) * 60);

      const liChun = this.getLiChunInfo(y);
      ganZhiYear = (midMs >= liChun.timestamp) ? y : (y - 1);
      liChunNote = `立春 ${liChun.label}`;

      // 檢查立春時刻是否剛好落在此出生時辰的區間內
      if (liChun.timestamp >= startMs && liChun.timestamp <= endMs) {
        warnings.push(`⚠️ 出生時辰適逢立春交節（${liChun.label}），交節前後年干支不同，請確認精確出生分鐘！`);
      }
    }

    const yearStemIdx = ((ganZhiYear - 4) % 10 + 10) % 10;
    const yearBranchIdx = ((ganZhiYear - 4) % 12 + 12) % 12;

    return {
      solarDate: dateStr,
      effectiveSolarDate: effSolarStr,
      isNextDayApplied: addOneDay,
      yearRule,
      liChunNote,
      ...lunarInfo,
      lunarYearGanZhi,
      yearStemIdx,
      yearBranchIdx,
      yearGanZhi: Constants.STEMS[yearStemIdx] + Constants.BRANCHES[yearBranchIdx],
      warnings
    };
  },

  // 舊曆反查真實國曆日期（支援多重警告累加，不互相覆蓋）
  fromLunarInput(lunarYear, lunarMonth, lunarDay, isLeap, hourIdx, addOneDay = false, yearRule = 'lunarNewYear') {
    const inputWarnings = [];
    let targetLeap = isLeap;
    let targetDay = lunarDay;

    // 掃描該農曆年所有日子，檢查該年是否有此閏月、以及該月最大天數（29 或 30）
    let cursorMs = this.makeUTC8Timestamp(lunarYear, 1, 15, 12, 0);
    const endMs = this.makeUTC8Timestamp(lunarYear + 1, 2, 28, 12, 0);
    let hasLeapInYear = false;
    let maxDayInMonth = 0;
    let matchedMs = null;

    // 第一輪掃描：確認該年閏月狀態與該月天數
    let scanMs = cursorMs;
    while (scanMs <= endMs) {
      const info = this.rawSolarToLunar(new Date(scanMs));
      if (info.lunarYear === lunarYear && info.lunarMonth === lunarMonth) {
        if (info.isLeap) hasLeapInYear = true;
        if (info.isLeap === targetLeap && info.lunarDay > maxDayInMonth) {
          maxDayInMonth = info.lunarDay;
        }
      }
      scanMs += 86400000;
    }

    if (targetLeap && !hasLeapInYear) {
      inputWarnings.push(`⚠️ ${lunarYear}年無閏${lunarMonth}月，已轉為平月計算（請核對年份是否記錯）`);
      targetLeap = false;
      // 重新取得平月最大天數
      maxDayInMonth = 0;
      scanMs = cursorMs;
      while (scanMs <= endMs) {
        const info = this.rawSolarToLunar(new Date(scanMs));
        if (info.lunarYear === lunarYear && info.lunarMonth === lunarMonth && !info.isLeap) {
          if (info.lunarDay > maxDayInMonth) maxDayInMonth = info.lunarDay;
        }
        scanMs += 86400000;
      }
    }

    if (maxDayInMonth > 0 && targetDay > maxDayInMonth) {
      inputWarnings.push(`⚠️ 該月為小月（僅${maxDayInMonth}日），已自動調整為廿九（請核對年份或日期）`);
      targetDay = maxDayInMonth;
    }

    // 第二輪掃描：鎖定精確對應的國曆日期
    scanMs = cursorMs;
    while (scanMs <= endMs) {
      const info = this.rawSolarToLunar(new Date(scanMs));
      if (info.lunarYear === lunarYear && info.lunarMonth === lunarMonth && info.isLeap === targetLeap && info.lunarDay === targetDay) {
        matchedMs = scanMs;
        break;
      }
      scanMs += 86400000;
    }

    const utc8 = new Date((matchedMs || this.makeUTC8Timestamp(lunarYear, lunarMonth, targetDay, 12, 0)) + 8 * 3600000);
    const solarStr = `${utc8.getUTCFullYear()}-${String(utc8.getUTCMonth() + 1).padStart(2, '0')}-${String(utc8.getUTCDate()).padStart(2, '0')}`;

    const result = this.solarToLunar(solarStr, hourIdx, addOneDay, yearRule);
    result.warnings = [...inputWarnings, ...result.warnings];
    return result;
  }
};
