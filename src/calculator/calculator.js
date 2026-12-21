/**
 * KyujinRadar — 计算器页面逻辑
 * 预填：calculator.html#<encodeURIComponent(JSON)>（由扫描卡片的「算真实时薪」带入）
 * 保存：localStorage（只在本机）
 */
(function () {
  'use strict';
  const KJR = globalThis.KJR;
  const STORE_KEY = 'kjr-calc-v1';
  const MAX_COLS = 3;

  const L = KJR.L;
  const JA = KJR.lang === 'ja';

  // 日语界面：页面里写死的中文换成日语（中文界面直接用 HTML 里的文字）
  const PAGE_JA = {
    pageTitle: 'オファー比較：実質時給と自由時間 · KyujinRadar',
    h1: 'オファー比較：実質時給と自由時間',
    sub: '残業・昼休み・通勤を含む拘束時間で時給を計算します。最大3件まで比較できます。',
    add: '＋ 比較を追加',
    reset: 'すべてリセット',
    howTitle: '計算方法',
    fine: '比較のための参考値です。給与や法律に関する助言ではありません。データはこのブラウザ内にのみ保存されます。',
    bigLabel: '実質時給（残業・昼休み・通勤込み）',
    netPrefix: '手取り 約',
    kv_annualGross: '年収（額面）',
    kv_annualNet: '手取り年収（概算）',
    kv_minWageHourly: '最低賃金ベースの時給',
    kv_hourlyNominal: '所定時給',
    kv_hourlyActual: '実働時給',
    kv_annualBoundHours: '年間の拘束時間',
    kv_workdayFree: '勤務日の自由時間',
    kv_weeklyFree: '週平均の自由時間',
    kv_freeShare: '起きている時間に占める自由時間',
    colName: 'オファー名',
    delCol: 'この列を削除',
    daybar: '勤務日の24時間の内訳',
    howList: [
      '<li><b>所定時給</b> = 年収 ÷ 契約上の所定労働時間（(365 − 年間休日) × 1日の所定労働時間）。</li>',
      '<li><b>実働時給</b> = 年収 ÷（実際の出勤日数 × 1日の所定労働時間 + 実際の残業）。有給休暇は賃金が支払われるため、労働時間には含めません。</li>',
      '<li><b>実質時給</b> = 年収 ÷（実際の労働時間 + 昼休み + 往復の通勤時間）。</li>',
      '<li><b>年収</b> = 月給 × 12 + 固定残業時間を超えた分の残業代（月60h以内は ×1.25、超えた分は ×1.5。「月給 − 固定残業代」を基本給の近似値として計算）+ 賞与（基本給 × 月数）+ その他。</li>',
      '<li><b>手取り</b>は手取り率による概算です（社会保険料・所得税・住民税）。実際の額は年収、家族構成、前年の所得による住民税で変わります。</li>',
      '<li><b>自由時間</b> = 24h − 睡眠 − 生活（食事・身支度・家事）− 勤務による拘束時間。休日は睡眠と生活の時間のみを差し引きます。</li>',
      '<li><b>最低賃金ベースの時給</b> =（月給 − 固定残業代）÷ 1か月平均所定労働時間。厚生労働省の計算方法では通勤手当・家族手当なども算入しませんが、ここでは差し引いていません。最低賃金法により、賃金は地域別最低賃金以上とする必要があります。<a href="https://www.mhlw.go.jp/stf/newpage_75950.html" target="_blank" rel="noopener noreferrer">令和8年度 地域別最低賃金</a>。</li>',
    ].join('\n'),
  };

  if (JA) {
    document.documentElement.lang = 'ja';
    for (const e of document.querySelectorAll('[data-t]')) if (PAGE_JA[e.dataset.t]) e.textContent = PAGE_JA[e.dataset.t];
    // howList 是本文件里写死的固定文案，不含外部内容
    for (const e of document.querySelectorAll('[data-t-html]')) e.innerHTML = PAGE_JA[e.dataset.tHtml];
  }
  /** 模板里的属性（列是从模板克隆的，所以先改模板） */
  function localizeTemplate(root) {
    if (!JA) return;
    for (const e of root.querySelectorAll('[data-t]')) if (PAGE_JA[e.dataset.t]) e.textContent = PAGE_JA[e.dataset.t];
    for (const e of root.querySelectorAll('[data-t-aria]')) e.setAttribute('aria-label', PAGE_JA[e.dataset.tAria]);
    for (const e of root.querySelectorAll('[data-t-title]')) e.setAttribute('title', PAGE_JA[e.dataset.tTitle]);
  }

  const TXT = {
    source: L('从求人票带入（请核对高亮的字段）：', '求人票から取り込みました（ハイライトした項目をご確認ください）：'),
    prefilled: L('已带入', '取込済み'),
    perDay: L(' / 天', ' / 日'),
    over24: (h) => L(`一天超出 24h（${h}），请检查输入`, `1日の合計が24時間を超えています（+${h}）。入力をご確認ください`),
  };

  // 中文界面在标题旁附上求人票上的日语原词（jp）；日语界面标题本身就是日语，不再重复
  const FIELDS = [
    { group: L('薪资（給与）', '給与') },
    { k: 'monthly', label: L('月薪（额面）', '月給（額面）'), jp: '月給', unit: '円', step: 1000, hint: L('含固定残业代和定额手当的月总额', '固定残業代・定額の手当を含む月額') },
    { k: 'fixedOtAmount', label: L('其中固定残业代', 'うち固定残業代'), jp: '固定残業代', unit: '円/月', step: 1000 },
    { k: 'fixedOtHours', label: L('固定残业时长', '固定残業時間'), jp: '○時間分', unit: 'h/月', step: 1 },
    { k: 'extraOtPaid', label: L('超出部分另付加班费', '超過分の残業代を別途支給'), jp: '超過分別途支給', type: 'check' },
    { k: 'bonusMonths', label: L('奖金', '賞与'), jp: '賞与', unit: L('个月', 'か月'), step: 0.1, hint: L('按「月薪 − 固定残业代」计算', '「月給 − 固定残業代」を基準に計算') },
    { k: 'otherAnnual', label: L('其他年收', 'その他の年収'), jp: '決算賞与等', unit: '円/年', step: 10000 },
    { k: 'minWage', label: L('所在地最低工资', '勤務地の最低賃金'), jp: '最低賃金', unit: '円/h', step: 1, hint: L('令和8年度例：福冈 1,114、东京 1,280、全国加权平均 1,177', '令和8年度の例：福岡 1,114、東京 1,280、全国加重平均 1,177') },
    { group: L('工时（勤務）', '勤務') },
    { k: 'holidays', label: L('年间休日', '年間休日'), jp: '年間休日', unit: L('天', '日'), step: 1 },
    { k: 'paidLeaveUsed', label: L('实际休有给', '有給休暇の取得日数'), jp: '有給取得', unit: L('天/年', '日/年'), step: 1 },
    { k: 'hoursPerDay', label: L('每日所定工时', '1日の所定労働時間'), jp: '所定労働時間', unit: 'h', step: 0.25 },
    { k: 'breakMinutes', label: L('午休', '昼休み'), jp: '休憩', unit: '分', step: 5 },
    { k: 'actualOt', label: L('实际月均加班', '実際の月平均残業'), jp: '残業', unit: 'h/月', step: 1, hint: L('每月平均加班小时数', '1か月あたりの平均残業時間') },
    { group: L('生活', '生活') },
    { k: 'commuteMin', label: L('单程通勤', '通勤時間（片道）'), jp: '通勤', unit: '分', step: 5 },
    { k: 'sleepHours', label: L('睡眠', '睡眠'), unit: L('h/天', 'h/日'), step: 0.5 },
    { k: 'choresHours', label: L('吃饭洗漱家务', '食事・身支度・家事'), unit: L('h/天', 'h/日'), step: 0.5 },
    { k: 'takeHomeRate', label: L('到手率（粗估）', '手取り率（概算）'), jp: '手取り', unit: '×', step: 0.01 },
  ];

  const DAY_PARTS = [
    ['sleep', L('睡眠', '睡眠'), '#94a3b8'],
    ['chores', L('杂务', '生活'), '#cbd5e1'],
    ['work', L('所定', '所定'), '#3b82f6'],
    ['overtime', L('加班', '残業'), '#ef4444'],
    ['break', L('午休', '休憩'), '#93c5fd'],
    ['commute', L('通勤', '通勤'), '#f59e0b'],
    ['free', L('自由', '自由'), '#22c55e'],
  ];

  const yen = (v) => '¥' + Math.round(v).toLocaleString('ja-JP');
  const man = (v) => (v / 10000).toLocaleString('ja-JP', { maximumFractionDigits: 1 }) + ' 万円';
  const hrs = (v) => (Math.round(v * 10) / 10).toLocaleString('ja-JP') + ' h';

  let cols = load();
  const $cols = document.getElementById('cols');
  const tpl = document.getElementById('col-tpl');
  localizeTemplate(tpl.content);

  // ── 预填 ──
  const fromHash = readHash();
  if (fromHash) {
    const col = Object.assign({}, KJR.CALC_DEFAULTS, pickKnown(fromHash), {
      name: shortName(fromHash.title) || 'Offer ' + String.fromCharCode(65 + Math.min(cols.length, MAX_COLS - 1)),
      _source: { title: fromHash.title || '', url: fromHash.url || '', keys: Object.keys(pickKnown(fromHash)) },
    });
    if (col.fixedOtHours && fromHash.actualOt == null) col.actualOt = col.fixedOtHours; // 没写平均加班时，先按固定残业时长估
    // 有没动过的空白列（例如「全部重置」或「添加对比」后留下的）就填进去，不另开新列
    const blank = cols.findIndex(isBlank);
    if (blank >= 0) cols[blank] = col;
    else if (cols.length >= MAX_COLS) cols[cols.length - 1] = col;
    else cols.push(col);
    history.replaceState(null, '', location.pathname);
    save();
  }
  if (!cols.length) cols.push(Object.assign({}, KJR.CALC_DEFAULTS, { name: 'Offer A' }));

  renderAll();

  document.getElementById('add').addEventListener('click', () => {
    if (cols.length >= MAX_COLS) return;
    cols.push(Object.assign({}, KJR.CALC_DEFAULTS, { name: 'Offer ' + String.fromCharCode(65 + cols.length) }));
    save();
    renderAll();
  });
  document.getElementById('reset').addEventListener('click', () => {
    cols = [Object.assign({}, KJR.CALC_DEFAULTS, { name: 'Offer A' })];
    save();
    renderAll();
  });

  function renderAll() {
    $cols.innerHTML = '';
    cols.forEach((c, i) => $cols.appendChild(buildCol(c, i)));
    document.getElementById('add').disabled = cols.length >= MAX_COLS;
    updateResults();
  }

  function buildCol(c, i) {
    const node = tpl.content.firstElementChild.cloneNode(true);
    node.dataset.i = i;
    const name = node.querySelector('.name');
    name.value = c.name || '';
    name.addEventListener('input', () => { c.name = name.value; save(); });

    node.querySelector('.del').addEventListener('click', () => {
      cols.splice(i, 1);
      if (!cols.length) cols.push(Object.assign({}, KJR.CALC_DEFAULTS, { name: 'Offer A' }));
      save();
      renderAll();
    });
    if (c._source && (c._source.title || c._source.url)) {
      const src = node.querySelector('.source');
      src.hidden = false;
      src.append(TXT.source);
      const a = document.createElement('a');
      a.textContent = c._source.title || c._source.url;
      if (/^https?:/.test(c._source.url)) { a.href = c._source.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      src.appendChild(a);
    }

    const form = node.querySelector('.inputs');
    form.addEventListener('submit', (e) => e.preventDefault());
    for (const f of FIELDS) {
      if (f.group) {
        const h = document.createElement('h3');
        h.textContent = f.group;
        form.appendChild(h);
        continue;
      }
      const row = document.createElement('label');
      row.className = 'field' + (f.type === 'check' ? ' check' : '');
      if (c._source && c._source.keys && c._source.keys.includes(f.k)) row.classList.add('prefilled');
      const lab = document.createElement('span');
      lab.className = 'lab';
      lab.textContent = f.label;
      lab.dataset.pre = TXT.prefilled;
      if (f.jp && !JA) {
        const jp = document.createElement('small');
        jp.textContent = f.jp;
        lab.appendChild(jp);
      }
      const input = document.createElement('input');
      input.name = f.k;
      if (f.type === 'check') {
        input.type = 'checkbox';
        input.checked = c[f.k] !== false;
        input.addEventListener('change', () => { c[f.k] = input.checked; save(); updateResults(); });
        row.append(input, lab);
      } else {
        input.type = 'number';
        input.inputMode = 'decimal';
        input.step = f.step || 1;
        input.min = 0;
        input.value = c[f.k] != null ? c[f.k] : KJR.CALC_DEFAULTS[f.k];
        input.addEventListener('input', () => {
          const v = parseFloat(KJR.normalizeWidth(input.value));
          c[f.k] = Number.isFinite(v) ? v : KJR.CALC_DEFAULTS[f.k];
          save();
          updateResults();
        });
        const unit = document.createElement('span');
        unit.className = 'unit';
        unit.textContent = f.unit || '';
        const box = document.createElement('span');
        box.className = 'box';
        box.append(input, unit);
        row.append(lab, box);
        if (f.hint) row.title = f.hint;
      }
      form.appendChild(row);
    }
    return node;
  }

  function updateResults() {
    const results = cols.map((c) => KJR.computeOffer(c));

    results.forEach((r, i) => {
      const node = $cols.querySelector(`.col[data-i="${i}"]`);
      if (!node) return;
      const set = (k, text) => {
        const e = node.querySelector(`[data-r="${k}"]`);
        if (e) e.textContent = text;
      };
      set('hourlyReal', yen(r.hourlyReal));
      set('hourlyRealNet', yen(r.hourlyRealNet));
      set('annualGross', man(r.annualGross));
      set('annualNet', man(r.annualNet));
      set('hourlyNominal', yen(r.hourlyNominal));
      set('hourlyActual', yen(r.hourlyActual));
      set('annualBoundHours', Math.round(r.annualBoundHours).toLocaleString('ja-JP') + ' h');
      set('workdayFree', hrs(r.workdayFree) + TXT.perDay);
      set('weeklyFree', hrs(r.weeklyFree));
      set('freeShare', Math.round(r.freeShare * 100) + '%');
      set('minWageHourly', yen(r.minWageHourly));
      const mwCell = node.querySelector('[data-r="minWageHourly"]');
      mwCell.classList.toggle('bad', r.input.minWage > 0 && r.minWageHourly < r.input.minWage);


      const bar = node.querySelector('.daybar');
      const legend = node.querySelector('.legend');
      bar.innerHTML = '';
      legend.innerHTML = '';
      const total = DAY_PARTS.reduce((a, [k]) => a + r.day[k], 0) || 24;
      for (const [k, name, color] of DAY_PARTS) {
        const v = r.day[k];
        if (v <= 0.01) continue;
        const seg = document.createElement('span');
        seg.style.flexGrow = String(v / total);
        seg.style.background = color;
        seg.title = `${name} ${hrs(v)}`;
        bar.appendChild(seg);
        const li = document.createElement('span');
        li.innerHTML = `<i style="background:${color}"></i>`;
        li.append(`${name} ${hrs(v)}`);
        legend.appendChild(li);
      }
      if (total > 24.05) {
        const li = document.createElement('span');
        li.className = 'over';
        li.textContent = TXT.over24(hrs(total - 24));
        legend.appendChild(li);
      }

      const warns = node.querySelector('.warns');
      warns.innerHTML = '';
      for (const w of r.warnings) {
        const li = document.createElement('li');
        li.className = w.level;
        li.textContent = w.text;
        warns.appendChild(li);
      }
    });
  }

  /** 空白列：不是从求人票带入的，且所有数值都还是默认值（名称不算） */
  function isBlank(c) {
    if (!c || c._source) return false;
    return Object.keys(KJR.CALC_DEFAULTS).every((k) => k === 'name' || c[k] === undefined || c[k] === KJR.CALC_DEFAULTS[k]);
  }

  function pickKnown(o) {
    const out = {};
    for (const k of Object.keys(KJR.CALC_DEFAULTS)) {
      if (k === 'name') continue;
      if (o[k] !== undefined && o[k] !== null && o[k] !== '') out[k] = o[k];
    }
    return out;
  }

  function shortName(title) {
    if (!title) return '';
    return String(title).replace(/\s*[|｜\-–—].*$/, '').slice(0, 24);
  }

  function readHash() {
    if (!location.hash || location.hash.length < 3) return null;
    try {
      const o = JSON.parse(decodeURIComponent(location.hash.slice(1)));
      return o && typeof o === 'object' ? o : null;
    } catch (e) {
      return null;
    }
  }

  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
      return Array.isArray(v) ? v.slice(0, MAX_COLS) : [];
    } catch (e) {
      return [];
    }
  }

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(cols)); } catch (e) { /* 存不了就算了 */ }
  }
})();
