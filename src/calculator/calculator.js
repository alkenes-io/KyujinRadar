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

  const FIELDS = [
    { group: '薪资（給与）' },
    { k: 'monthly', label: '月薪（额面）', jp: '月給', unit: '円', step: 1000, hint: '含固定残业代和定额手当的月总额' },
    { k: 'fixedOtAmount', label: '其中固定残业代', jp: '固定残業代', unit: '円/月', step: 1000 },
    { k: 'fixedOtHours', label: '固定残业时长', jp: '○時間分', unit: 'h/月', step: 1 },
    { k: 'extraOtPaid', label: '超出部分另付加班费', jp: '超過分別途支給', type: 'check' },
    { k: 'bonusMonths', label: '奖金', jp: '賞与', unit: '个月', step: 0.1, hint: '按「月薪 − 固定残业代」计算' },
    { k: 'otherAnnual', label: '其他年收', jp: '決算賞与等', unit: '円/年', step: 10000 },
    { k: 'minWage', label: '所在地最低工资', jp: '最低賃金', unit: '円/h', step: 1, hint: '令和8年度例：福冈 1,114、东京 1,280、全国加权平均 1,177' },
    { group: '工时（勤務）' },
    { k: 'holidays', label: '年间休日', jp: '年間休日', unit: '天', step: 1 },
    { k: 'paidLeaveUsed', label: '实际休有给', jp: '有給取得', unit: '天/年', step: 1 },
    { k: 'hoursPerDay', label: '每日所定工时', jp: '所定労働時間', unit: 'h', step: 0.25 },
    { k: 'breakMinutes', label: '午休', jp: '休憩', unit: '分', step: 5 },
    { k: 'actualOt', label: '实际月均加班', jp: '残業', unit: 'h/月', step: 1, hint: '每月平均加班小时数' },
    { group: '生活' },
    { k: 'commuteMin', label: '单程通勤', jp: '通勤', unit: '分', step: 5 },
    { k: 'sleepHours', label: '睡眠', unit: 'h/天', step: 0.5 },
    { k: 'choresHours', label: '吃饭洗漱家务', unit: 'h/天', step: 0.5 },
    { k: 'takeHomeRate', label: '到手率（粗估）', jp: '手取り', unit: '×', step: 0.01 },
  ];

  const DAY_PARTS = [
    ['sleep', '睡眠', '#94a3b8'],
    ['chores', '杂务', '#cbd5e1'],
    ['work', '所定', '#3b82f6'],
    ['overtime', '加班', '#ef4444'],
    ['break', '午休', '#93c5fd'],
    ['commute', '通勤', '#f59e0b'],
    ['free', '自由', '#22c55e'],
  ];

  const yen = (v) => '¥' + Math.round(v).toLocaleString('ja-JP');
  const man = (v) => (v / 10000).toLocaleString('ja-JP', { maximumFractionDigits: 1 }) + ' 万円';
  const hrs = (v) => (Math.round(v * 10) / 10).toLocaleString('ja-JP') + ' h';

  let cols = load();
  const $cols = document.getElementById('cols');
  const tpl = document.getElementById('col-tpl');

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
      src.append('从求人票带入（请核对高亮的字段）：');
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
      if (f.jp) {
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
      set('workdayFree', hrs(r.workdayFree) + ' / 天');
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
        li.textContent = `一天超出 24h（${hrs(total - 24)}），请检查输入`;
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
