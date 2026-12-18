const UIRenderer = {
  currentData: null,
  activeDecadalIdx: null, // 當前選中的大限宮位索引（null 代表檢視本命盤）

  render(data) {
    this.currentData = data;
    this.activeDecadalIdx = null;
    this.drawBoard();
  },

  drawBoard() {
    const data = this.currentData;
    const board = document.getElementById('board');
    board.innerHTML = '';

    // 若有選取大限，計算大限宮位與大限四化
    let decadalPalaces = null;
    let decadalMutagens = {};
    let decadalTitle = '本命盤（先天格局）';

    if (this.activeDecadalIdx !== null) {
      const dPalace = data.palaces[this.activeDecadalIdx];
      decadalTitle = `大限盤（${dPalace.ageRange}歲・大限命宮在${dPalace.stem}${dPalace.branch}）`;
      
      // 計算大限十二宮名稱（從大限命宮逆布）
      decadalPalaces = data.palaces.map((_, idx) => {
        const order = ((this.activeDecadalIdx - idx) % 12 + 12) % 12;
        return Constants.PALACES[order];
      });

      // 計算大限宮干四化
      const mStars = Constants.MUTAGENS[dPalace.stem] || [];
      const mLabels = ['祿', '權', '科', '忌'];
      mStars.forEach((sName, i) => { decadalMutagens[sName] = mLabels[i]; });
    }

    // 中央資訊區
    const center = document.createElement('div');
    center.className = 'center';
    const resetBtn = this.activeDecadalIdx !== null
      ? `<button class="reset-btn" id="resetDecadalBtn">↩ 返回本命盤</button>`
      : '';

    center.innerHTML = `
      <h2>${decadalTitle}</h2>
      <p><b>陽曆：</b>${data.lunar.solarDate} ｜ <b>命局：</b>${data.yinYangLabel}・${data.juName}</p>
      <p><b>農曆：</b>${data.lunar.yearGanZhi}年 ${data.lunar.isLeap ? '閏' : ''}${data.lunar.lunarMonth}月${data.lunar.lunarDay}日</p>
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

    // 十二宮位渲染
    data.palaces.forEach(p => {
      const cell = document.createElement('div');
      cell.className = `palace pos-${p.branch}`;
      if (this.activeDecadalIdx === p.branchIdx) cell.classList.add('decadal-active');
      cell.dataset.idx = p.branchIdx;

      const starsHtml = p.stars.map(s => {
        const mTag = s.mutagen ? `<span class="mutagen m-${s.mutagen}" title="生年${s.mutagen}">${s.mutagen}</span>` : '';
        const dMut = decadalMutagens[s.name] || '';
        const dmTag = dMut ? `<span class="mutagen dm-${dMut}" title="大限${dMut}">大${dMut}</span>` : '';
        return `<span class="star clickable-star ${s.type}" data-name="${s.name}" data-mutagen="${s.mutagen}" data-dmutagen="${dMut}">${s.name}${mTag}${dmTag}</span>`;
      }).join('');

      const shenTag = p.isShen ? `<span class="shen-tag">身</span>` : '';
      const dNameTag = decadalPalaces ? `<span class="d-palace-name">大${decadalPalaces[p.branchIdx]}</span>` : '';

      cell.innerHTML = `
        <div class="stars">${starsHtml || '<span style="color:#aaa;font-size:0.8rem;">(空宮)</span>'}</div>
        <div class="footer">
          <div><span class="p-name">${p.name}</span>${shenTag}${dNameTag}</div>
          <span class="age-btn" title="點擊切換至此大限">${p.ageRange}歲</span>
          <b>${p.stem}${p.branch}</b>
        </div>
      `;

      // 1. 點擊星曜：顯示星曜白話性格提示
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

      // 2. 點擊歲數：切換大限十年運
      cell.querySelector('.age-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        this.activeDecadalIdx = (this.activeDecadalIdx === p.branchIdx) ? null : p.branchIdx;
        this.drawBoard();
      });

      // 3. 點擊宮位空白處或宮名：高亮三方四正並顯示宮位白話意義
      cell.addEventListener('click', () => {
        const dName = decadalPalaces ? `大限${decadalPalaces[p.branchIdx]}` : null;
        this.highlightSanFang(p.branchIdx, true, dName);
      });

      board.appendChild(cell);
    });

    // 預設高亮當前命宮（本命命宮或大限命宮）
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
