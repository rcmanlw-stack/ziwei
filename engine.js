const ZiWeiEngine = {
  mod12: (n) => ((n % 12) + 12) % 12,

  generate(lunar, rawHourIdx, gender, leapRule = 'half') {
    const { lunarMonth, lunarDay, yearStemIdx, yearBranchIdx, isLeap } = lunar;
    const hourIdx = rawHourIdx === 12 ? 0 : rawHourIdx;

    let effectiveMonth = lunarMonth;
    if (isLeap) {
      if (leapRule === 'next') effectiveMonth = (lunarMonth % 12) + 1;
      else if (leapRule === 'half' && lunarDay > 15) effectiveMonth = (lunarMonth % 12) + 1;
    }

    // 1. 定命宮與身宮
    const mingIdx = this.mod12(2 + (effectiveMonth - 1) - hourIdx);
    const shenIdx = this.mod12(2 + (effectiveMonth - 1) + hourIdx);

    // 2. 命主與身主
    const mingZhu = Constants.MING_ZHU[mingIdx];
    const shenZhu = Constants.SHEN_ZHU[yearBranchIdx];

    // 3. 五虎遁與納音五行局
    const yinStem = ((yearStemIdx % 5) * 2 + 2) % 10;
    const mingStem = (yinStem + this.mod12(mingIdx - 2)) % 10;
    const stemNum = Math.floor(mingStem / 2) + 1;
    const branchNum = '1,1,2,2,3,3,1,1,2,2,3,3'.split(',').map(Number)[mingIdx];
    const ju = '3,4,2,6,5'.split(',').map(Number)[(stemNum + branchNum - 1) % 5];

    const isYangYear = yearStemIdx % 2 === 0;
    const isClockwise = (isYangYear && gender === 'M') || (!isYangYear && gender === 'F');
    const yinYangLabel = (isYangYear ? '陽' : '陰') + (gender === 'M' ? '男' : '女');

    // 4. 安十四主星（附帶廟旺利陷亮度）
    const q = Math.ceil(lunarDay / ju);
    const diff = q * ju - lunarDay;
    const ziweiIdx = this.mod12(2 + q - 1 + (diff % 2 === 1 ? -diff : diff));
    const tianfuIdx = this.mod12(16 - ziweiIdx);

    const stars = Array.from({ length: 12 }, () => []);
    const add = (idx, name, type) => {
      const targetIdx = this.mod12(idx);
      const brightness = Constants.BRIGHTNESS[name] ? Constants.BRIGHTNESS[name][targetIdx] : '';
      stars[targetIdx].push({ name, type, brightness, mutagen: '' });
    };

    // 紫微星系
    add(ziweiIdx, '紫微', 'major');     add(ziweiIdx - 1, '天機', 'major');
    add(ziweiIdx - 3, '太陽', 'major'); add(ziweiIdx - 4, '武曲', 'major');
    add(ziweiIdx - 5, '天同', 'major'); add(ziweiIdx - 8, '廉貞', 'major');

    // 天府星系
    add(tianfuIdx, '天府', 'major');    add(tianfuIdx + 1, '太陰', 'major');
    add(tianfuIdx + 2, '貪狼', 'major');add(tianfuIdx + 3, '巨門', 'major');
    add(tianfuIdx + 4, '天相', 'major');add(tianfuIdx + 5, '天梁', 'major');
    add(tianfuIdx + 6, '七殺', 'major');add(tianfuIdx + 10, '破軍', 'major');

    // 5. 安六吉星、祿存、天馬
    add(4 + (effectiveMonth - 1), '左輔', 'lucky');
    add(10 - (effectiveMonth - 1), '右弼', 'lucky');
    add(10 - hourIdx, '文昌', 'lucky');
    add(4 + hourIdx, '文曲', 'lucky');
    add(Constants.KUI_MAP[yearStemIdx], '天魁', 'lucky');
    add(Constants.YUE_MAP[yearStemIdx], '天鉞', 'lucky');

    const luIdx = Constants.LUCUN_MAP[yearStemIdx];
    add(luIdx, '祿存', 'lucky');
    add(luIdx + 1, '擎羊', 'bad');
    add(luIdx - 1, '陀羅', 'bad');
    add(Constants.MA_MAP[yearBranchIdx], '天馬', 'lucky');

    // 6. 安六煞星
    add(11 - hourIdx, '地空', 'bad');
    add(11 + hourIdx, '地劫', 'bad');
    add(Constants.HUO_START[yearBranchIdx] + hourIdx, '火星', 'bad');
    add(Constants.LING_START[yearBranchIdx] + hourIdx, '鈴星', 'bad');

    // 7. 新增 12 顆常用乙丙級雜曜
    add(3 - yearBranchIdx, '紅鸞', 'misc');                // 卯起子逆行
    add(9 - yearBranchIdx, '天喜', 'misc');                // 酉起子逆行（紅鸞對宮）
    add(9 + (effectiveMonth - 1), '天刑', 'misc');         // 酉起正月順行
    add(1 + (effectiveMonth - 1), '天姚', 'misc');         // 丑起正月順行
    add(Constants.GU_CHEN[yearBranchIdx], '孤辰', 'misc'); // 依生年地支
    add(Constants.GUA_SU[yearBranchIdx], '寡宿', 'misc');  // 依生年地支
    add(4 + yearBranchIdx, '龍池', 'misc');                // 辰起子順行
    add(10 - yearBranchIdx, '鳳閣', 'misc');               // 戌起子逆行
    add(6 + hourIdx, '台輔', 'misc');                      // 午起子時順行
    add(2 + hourIdx, '封誥', 'misc');                      // 寅起子時順行
    add(6 - yearBranchIdx, '天哭', 'misc');                // 午起子逆行
    add(6 + yearBranchIdx, '天虛', 'misc');                // 午起子順行

    // 8. 標記生年四化
    const yearStemChar = Constants.STEMS[yearStemIdx];
    const mutagenStars = Constants.MUTAGENS[yearStemChar];
    const mutagenLabels = ['祿', '權', '科', '忌'];
    stars.forEach(list => {
      list.forEach(s => {
        const mIdx = mutagenStars.indexOf(s.name);
        if (mIdx !== -1) s.mutagen = mutagenLabels[mIdx];
      });
    });

    // 9. 組合十二宮資料
    const palaces = Constants.BRANCHES.map((branch, idx) => {
      const palaceOrder = this.mod12(mingIdx - idx);
      const stem = Constants.STEMS[(yinStem + this.mod12(idx - 2)) % 10];
      const step = isClockwise ? this.mod12(idx - mingIdx) : this.mod12(mingIdx - idx);
      const ageStart = ju + step * 10;

      return {
        branchIdx: idx,
        branch,
        stem,
        name: Constants.PALACES[palaceOrder],
        isShen: idx === shenIdx,
        ageRange: `${ageStart}-${ageStart + 9}`,
        stars: stars[idx]
      };
    });

    const hourLabels = [
      '早子時 (00-01)', '丑時 (01-03)', '寅時 (03-05)', '卯時 (05-07)',
      '辰時 (07-09)', '巳時 (09-11)', '午時 (11-13)', '未時 (13-15)',
      '申時 (15-17)', '酉時 (17-19)', '戌時 (19-21)', '亥時 (21-23)', '晚子時 (23-24)'
    ];

    return {
      lunar,
      mingZhu,
      shenZhu,
      hourLabel: hourLabels[rawHourIdx] || '',
      genderLabel: gender === 'M' ? '男' : '女',
      yinYangLabel,
      juName: Constants.JU_NAMES[ju],
      palaces
    };
  }
};
