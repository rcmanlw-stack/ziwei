const ZiWeiEngine = {
  mod12: (n) => ((n % 12) + 12) % 12,

  generate(lunar, rawHourIdx, gender, leapRule = 'half') {
    const { lunarMonth, lunarDay, yearStemIdx, yearBranchIdx, isLeap } = lunar;
    
    // 晚子時 (12) 在地支排盤上同樣使用子宮 (0)
    const hourIdx = rawHourIdx === 12 ? 0 : rawHourIdx;

    // 根據使用者選擇的閏月規則決定實際排盤月份
    let effectiveMonth = lunarMonth;
    if (isLeap) {
      if (leapRule === 'next') {
        effectiveMonth = (lunarMonth % 12) + 1;
      } else if (leapRule === 'half' && lunarDay > 15) {
        effectiveMonth = (lunarMonth % 12) + 1;
      }
    }

    // 1. 定命宮與身宮（改用 effectiveMonth）
    const mingIdx = this.mod12(2 + (effectiveMonth - 1) - hourIdx);
    const shenIdx = this.mod12(2 + (effectiveMonth - 1) + hourIdx);

    // 2. 五虎遁定寅首與命宮天干
    const yinStem = ((yearStemIdx % 5) * 2 + 2) % 10;
    const mingStem = (yinStem + this.mod12(mingIdx - 2)) % 10;

    // 3. 純數學計算納音五行局（2水, 3木, 4金, 5土, 6火）
    const stemNum = Math.floor(mingStem / 2) + 1;
    const branchNum = [1, 1, 2, 2, 3, 3, 1, 1, 2, 2, 3, 3][mingIdx];
    const sum = (stemNum + branchNum - 1) % 5;
    const ju = [3, 4, 2, 6, 5][sum];

    // 4. 陰陽男女與大限順逆
    const isYangYear = yearStemIdx % 2 === 0;
    const isClockwise = (isYangYear && gender === 'M') || (!isYangYear && gender === 'F');
    const yinYangLabel = (isYangYear ? '陽' : '陰') + (gender === 'M' ? '男' : '女');

    // 5. 安紫微與天府雙星系
    const q = Math.ceil(lunarDay / ju);
    const diff = q * ju - lunarDay;
    const ziweiIdx = this.mod12(2 + q - 1 + (diff % 2 === 1 ? -diff : diff));
    const tianfuIdx = this.mod12(16 - ziweiIdx);

    const stars = Array.from({ length: 12 }, () => []);
    const add = (idx, name, type) => stars[this.mod12(idx)].push({ name, type, mutagen: '' });

    // 十四主星
    add(ziweiIdx, '紫微', 'major');     add(ziweiIdx - 1, '天機', 'major');
    add(ziweiIdx - 3, '太陽', 'major'); add(ziweiIdx - 4, '武曲', 'major');
    add(ziweiIdx - 5, '天同', 'major'); add(ziweiIdx - 8, '廉貞', 'major');

    add(tianfuIdx, '天府', 'major');    add(tianfuIdx + 1, '太陰', 'major');
    add(tianfuIdx + 2, '貪狼', 'major');add(tianfuIdx + 3, '巨門', 'major');
    add(tianfuIdx + 4, '天相', 'major');add(tianfuIdx + 5, '天梁', 'major');
    add(tianfuIdx + 6, '七殺', 'major');add(tianfuIdx + 10, '破軍', 'major');

    // 6. 安吉星與煞星（左輔、右弼同樣改用 effectiveMonth）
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

    add(11 - hourIdx, '地空', 'bad');
    add(11 + hourIdx, '地劫', 'bad');
    add(Constants.HUO_START[yearBranchIdx] + hourIdx, '火星', 'bad');
    add(Constants.LING_START[yearBranchIdx] + hourIdx, '鈴星', 'bad');

    // 7. 標記生年四化
    const yearStemChar = Constants.STEMS[yearStemIdx];
    const mutagenStars = Constants.MUTAGENS[yearStemChar];
    const mutagenLabels = ['祿', '權', '科', '忌'];
    stars.forEach(list => {
      list.forEach(s => {
        const mIdx = mutagenStars.indexOf(s.name);
        if (mIdx !== -1) s.mutagen = mutagenLabels[mIdx];
      });
    });

    // 8. 組合十二宮完整資料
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

    return { lunar, yinYangLabel, juName: Constants.JU_NAMES[ju], palaces };
  }
};
