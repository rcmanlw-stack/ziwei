// 詳細分析：按命盤實際星曜、四化、三方四正生成分段白話分析
const AnalysisModule = {
LUCKY: ['左輔','右弼','文昌','文曲','天魁','天鉞','祿存','天馬'],
BAD: ['擎羊','陀羅','火星','鈴星','地空','地劫'],

palace(data, name) { return data.palaces.find(p => p.name === name);},
majors(p) { return p.stars.filter(s => s.type === 'major');},
starNames(p) { return p.stars.map(s => s.name + (s.mutagen? '化' + s.mutagen: '')).join('、') || '無主星';},
opposite(data, p) { return data.palaces[(p.branchIdx + 6) % 12];},
sanFang(data, p) {
return [p, data.palaces[(p.branchIdx + 4) % 12], data.palaces[(p.branchIdx + 8) % 12], this.opposite(data, p)];
},
countIn(palaces, names) {
const found = [];
palaces.forEach(p => p.stars.forEach(s => { if (names.includes(s.name)) found.push(s.name);}));
return found;
},
mainDesc(p, data) {
const majors = this.majors(p);
if (!majors.length) {
const opp = this.opposite(data, p);
return `此宮無主星，借對宮「${opp.name}宮」${this.starNames(opp)}論之，力量較間接，受對宮影響大。`;
}
return majors.map(s =>
`${s.name}${s.brightness? '（' + s.brightness + '）': ''}${s.mutagen? '化' + s.mutagen: ''}：${InterpretModule.STAR_DICT[s.name] || ''}`
).join('<br>');
},
mutagenNote(p) {
const notes = [];
p.stars.forEach(s => {
if (s.mutagen) notes.push(`${s.name}化${s.mutagen}坐此宮，${InterpretModule.MUTAGEN_DICT[s.mutagen]}`);
});
return notes.length? '<br>' + notes.join('<br>'): '';
},
section(title, body) { return `<h3>${title}</h3><p>${body}</p>`;},

generate(data) {
const ming = this.palace(data, '命宮');
const shen = data.palaces.find(p => p.isShen);
const sf = this.sanFang(data, ming);
const lucky = this.countIn(sf, this.LUCKY);
const bad = this.countIn(sf, this.BAD);
const birthYear = parseInt((data.lunar.solarDate || '').slice(0, 4), 10);
const xuAge = birthYear? new Date().getFullYear() - birthYear + 1: null;
const current = xuAge? data.palaces.find(p => {
const [a, b] = p.ageRange.split('-').map(Number);
return xuAge >= a && xuAge <= b;
}): null;

let html = `<h2>命盤詳細分析</h2>
<p class="analysis-meta">${data.lunar.solarDate} ${data.hourLabel} ${data.genderLabel}｜${data.yinYangLabel}・${data.juName}｜命主${data.mingZhu}・身主${data.shenZhu}</p>`;

html += this.section('一、總論格局',
`命宮在${ming.stem}${ming.branch}，坐${this.starNames(ming)}；身宮在「${shen.name}宮」，人生後半重心在此。` +
`命宮三方四正（命宮、遷移、官祿、財帛）吉星${lucky.length}顆${lucky.length? '（' + lucky.join('、') + '）': ''}，煞星${bad.length}顆${bad.length? '（' + bad.join('、') + '）': ''}。` +
(lucky.length > bad.length? '吉多於煞，格局偏穩，遇事多有助力。':
bad.length > lucky.length? '煞多於吉，人生起伏較大，宜靠專業與紀律立足。': '吉煞相當，成敗多靠自身抉擇。'));

html += this.section('二、性格與天賦', this.mainDesc(ming, data) + this.mutagenNote(ming));

const guan = this.palace(data, '官祿'), cai = this.palace(data, '財帛'), qian = this.palace(data, '遷移');
html += this.section('三、事業與財運',
`${guan.stem}${guan.branch}，${this.starNames(guan)}。<br>${this.mainDesc(guan, data)}${this.mutagenNote(guan)}<br>` +
`${cai.stem}${cai.branch}，${this.starNames(cai)}。<br>${this.mainDesc(cai, data)}${this.mutagenNote(cai)}<br>` +
`${qian.stem}${qian.branch}，${this.starNames(qian)}，主外出發展與外在際遇。`);

const fu = this.palace(data, '夫妻'), zi = this.palace(data, '子女'), tian = this.palace(data, '田宅');
html += this.section('四、感情與家庭',
`${fu.stem}${fu.branch}，${this.starNames(fu)}。<br>${this.mainDesc(fu, data)}${this.mutagenNote(fu)}<br>` +
`${zi.stem}${zi.branch}，${this.starNames(zi)}。${tian.stem}${tian.branch}，${this.starNames(tian)}，主家庭與不動產。`);

const ji = this.palace(data, '疾厄'), fuDe = this.palace(data, '福德');
html += this.section('五、健康與精神',
`${ji.stem}${ji.branch}，${this.starNames(ji)}。<br>${this.mainDesc(ji, data)}${this.mutagenNote(ji)}<br>` +
`${fuDe.stem}${fuDe.branch}，${this.starNames(fuDe)}，主內心快樂與晚年福氣。` +
`<br>（健康部分僅屬傳統說法，不能代替醫生意見，定期檢查最重要。）`);

if (current) {
html += this.section(`六、目前大限（虛歲 ${current.ageRange}，現約虛歲 ${xuAge}）`,
`大限走「${current.name}宮」${current.stem}${current.branch}，坐${this.starNames(current)}。` +
`${InterpretModule.PALACE_DICT[current.name] || ''}<br>${this.mainDesc(current, data)}${this.mutagenNote(current)}`);
}

const decades = data.palaces.slice().sort((a, b) => parseInt(a.ageRange) - parseInt(b.ageRange));
html += '<h3>七、逐個大限一覽</h3>' + decades.map(p =>
`<p><b>虛歲 ${p.ageRange}</b>「${p.name}宮」${p.stem}${p.branch}：${this.starNames(p)}。${InterpretModule.PALACE_DICT[p.name] || ''}</p>`
).join('');

html += '<p class="analysis-note">以上按傳統紫微斗數框架生成，屬文化參考，不能當作對人生、健康或財務的確定判斷。</p>';
return html;
}
};
