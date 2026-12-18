const UIRenderer = {
  currentData: null,
  activeDecadalIdx: null,

  render(data) {
    this.currentData = data;
    this.activeDecadalIdx = null;
    this.drawBoard();
  },

  drawBoard() {
    const data = this.currentData;
    const board = document.getElementById('board');
    board.innerHTML = '';

    let decadalPalaces = null;
    let decadalMutagens = {};
    let decadalTitle = '本命盤（先天格局）';

    if (this.activeDecadalIdx !== null) {
      const dPalace = data.palaces[this.activeDecadalIdx];
      decadalTitle = `大限盤（虛歲 ${dPalace.ageRange}・大命在${dPalace.stem}${dPalace.branch}）`;
      
      decadalPalaces = data.palaces.map((_, idx) => {
        const order = ((this.activeDecadalIdx - idx) % 12 + 12) % 12;
        return Constants.PALACES[order];
      });

      const mStars = Constants.MUTAGENS[dPalace.stem] || [];
      const mLabels = ['祿', '權', '科', '忌'];
      mStars.forEach((sName, i) => { decadalMutagens[sName] = mLabels[i]; });
    }

    const center = document.createElement('div');
    center.className = 'center';
    const resetBtn = this.activeDecadalIdx !== null
      ? `<button class="reset-btn" id="resetDecadalBtn">↩ 返回本命盤</button>`
      : '';

    const nextDayTag = data.lunar.isNextDayApplied
      ? ` <span style="color:#b30000;font-weight:bold;">(晚子換日→${data.lunar.effectiveSolarDate})</span>`
      : '';

    // 嚴謹區分「曆法農曆年」與「起盤生年干支」
    const ganZhiTag = data.lunar.yearRule === 'liChun'
      ? `｜ <b>起盤年干支：${data.lunar.yearGanZhi}</b>（${data.lunar.liChunNote}）`
      : '';
    const yearRuleTag = data.lunar.yearRule === 'liChun'
      ? `立春換年 (借八字口徑)`
      : `正月初一換年`;

    const warnHtml = (data.lunar.warnings && data.lunar.warnings.length > 0)
      ? data.lunar.warnings.map(w => `<p style="color:#d9534f;font-weight:bold;font-size:0.78rem;margin:2px 0;">${w}</p>`).join('')
      : '';

    center.innerHTML = `
      <h2>${decadalTitle}</h2>
      <p><b>陽曆：</b>${data.lunar.solarDate}${nextDayTag} ｜ <b>${data.hourLabel}</b> ｜ <b>${data.genderLabel}</b></p>
      <p><b>農曆：</b>${data.lunar.lunarYearGanZhi}年 ${data.lunar.isLeap ? '閏' : ''}${data.lunar.lunarMonth}月${data.lunar.lunarDay}日${ganZhiTag}</p>
      <p><b>命局：</b>${data.yinYangLabel}・${data.juName} ｜ <b>命主：</b>${data.mingZhu} ｜ <b>身主：</b>${data.shenZhu}</p>
      
      <p style="font-size:0.74rem;color:#666;">口徑：${yearRuleTag}｜大限為虛歲｜亮度依《全書》｜四化採戊貪陰弼機・庚陽武陰同・壬梁紫左武</p>

      ${warnHtml}
      ${resetBtn}
      <div class="status-box" id="statusBox">
        💡 <b>互動提示：</b>點擊<b>宮位</b>看三方與意義｜點擊<b>星曜</b>看性格｜點擊<b>歲數</b>切換大限
      </div>
    `;
    board.appendChild(center);

    if (this.activeDecadalIdx !== null) {
      document.getElementById('resetDecadalBtn').addEventListener('click', () => {
        this.activeDecadalIdx = null;
        this.drawBoard();
      });
    }

    data.palaces.forEach(p => {
      const cell = document.createElement('div');
      cell.className = `palace pos-${p.branch}`;
      if (this.activeDecadalIdx === p.branchIdx) cell.classList.add('decadal-active');
      cell.dataset.idx = p.branchIdx;

      const starsHtml = p.stars.map(s => {
        const brightTag = s.brightness ? `<small class="bright">(${s.brightness})</small>` : '';
        const mTag = s.mutagen ? `<span class="mutagen m-${s.mutagen}" title="生年${s.mutagen}">${s.mutagen}</span>` : '';
        const dMut = decadalMutagens[s.name] || '';
        const dmTag = dMut ? `<span class="mutagen dm-${dMut}" title="大限${dMut}">大${dMut}</span>` : '';
        return `<span class="star clickable-star ${s.type}" data-name="${s.name}" data-mutagen="${s.mutagen}" data-dmutagen="${dMut}">${s.name}${brightTag}${mTag}${dmTag}</span>`;
      }).join('');


      const shenTag = p.isShen ? `<span class="shen-tag">身</span>` : '';
      const dNameTag = decadalPalaces ? `<span class="d-palace-name">大${decadalPalaces[p.branchIdx]}</span>` : '';

      cell.innerHTML = `
        <div class="stars">${starsHtml || '<span style="color:#aaa;font-size:0.8rem;">(無星曜)</span>'}</div>
        <div class="footer">
          <div><span class="p-name">${p.name}</span>${shenTag}${dNameTag}</div>
          <span class="age-btn" title="點擊切換至此大限">${p.ageRange}歲</span>
          <b>${p.stem}${p.branch}</b>
        </div>
      `;

      cell.querySelectorAll('.clickable-star').forEach(starEl => {
        starEl.addEventListener('click', (e) => {
          e.stopPropagation();
          this.highlightSanFang(p.branchIdx, false);
          document.getElementById('statusBox').innerHTML =
            InterpretModule.getStarExplanation(
              starEl.dataset.name,
              p.name,
              starEl.dataset.mutagen,
              starEl.dataset.dmutagen
            );
        });
      });

      cell.querySelector('.age-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        this.activeDecadalIdx = (this.activeDecadalIdx === p.branchIdx) ? null : p.branchIdx;
        this.drawBoard();
      });

      cell.addEventListener('click', () => {
        const dName = decadalPalaces ? `大限${decadalPalaces[p.branchIdx]}` : null;
        this.highlightSanFang(p.branchIdx, true, dName);
      });

      board.appendChild(cell);
    });

    const targetIdx = this.activeDecadalIdx !== null
      ? this.activeDecadalIdx
      : data.palaces.find(p => p.name === '命宮').branchIdx;
    const targetDName = decadalPalaces ? `大限${decadalPalaces[targetIdx]}` : null;
    this.highlightSanFang(targetIdx, true, targetDName);
  },

  highlightSanFang(idx, updateText = true, decadalName = null) {
    const related = [(idx + 6) % 12, (idx + 4) % 12, (idx + 8) % 12];
    document.querySelectorAll('.palace').forEach(el => {
      const i = Number(el.dataset.idx);
      el.classList.remove('active-self', 'active-sanfang');
      if (i === idx) el.classList.add('active-self');
      else if (related.includes(i)) el.classList.add('active-sanfang');
    });

    if (updateText) {
      const target = this.currentData.palaces[idx];
      const relNames = related.map(i => this.currentData.palaces[i].name).join('、');
      document.getElementById('statusBox').innerHTML =
        InterpretModule.getPalaceExplanation(
          target.name,
          `${target.stem}${target.branch}`,
          relNames,
          decadalName
        );
    }
  }
};
