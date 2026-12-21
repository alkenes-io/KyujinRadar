/**
 * KyujinRadar — 悬浮汇总卡片（Shadow DOM，样式与网页互不影响）
 */
(function (root) {
  'use strict';
  const KJR = (root.KJR = root.KJR || {});

  const ZH = {
    title: 'KyujinRadar',
    subtitle: '求人排雷',
    red: '高危',
    yellow: '需核实',
    green: '加分',
    unit: '项',
    rescan: '重新扫描',
    calc: '用这份求人算真实时薪',
    collapse: '折叠',
    expand: '展开',
    close: '关闭并清除高亮',
    hideMarks: '隐藏高亮',
    showMarks: '显示高亮',
    scope: { selection: '范围：选中的文字', posting: '范围：自动识别的求人正文', main: '范围：页面主内容', body: '范围：整个页面' },
    marks: (n) => `页面高亮 ${n} 处`,
    notPosting: '页面中未识别到求人票的常见字段（給与・勤務地・休日等）。',
    empty: '没有命中任何规则。',
    missingTag: '页面中未找到相关记载',
    srcTag: '原文',
    noteTag: '说明',
    filterAll: '显示全部',
    filterOnly: (lv) => `只看${lv}`,
    onPage: (i, n) => (n > 1 ? `第 ${i}/${n} 处` : ''),
    hint: '点条目跳到原文；选中一段文字后再点图标，只扫描选中部分。',
  };

  const JA = {
    title: 'KyujinRadar',
    subtitle: '求人票チェッカー',
    red: '重点確認',
    yellow: '要確認',
    green: '注目項目',
    unit: '件',
    rescan: '再スキャン',
    calc: 'この求人で実質時給を計算',
    collapse: '折りたたむ',
    expand: '展開する',
    close: '閉じてハイライトを消去',
    hideMarks: 'ハイライトを非表示',
    showMarks: 'ハイライトを表示',
    scope: { selection: '範囲：選択したテキスト', posting: '範囲：求人票本文（自動判別）', main: '範囲：ページのメイン部分', body: '範囲：ページ全体' },
    marks: (n) => `ハイライト ${n} 箇所`,
    notPosting: '求人票によくある項目（給与・勤務地・休日など）が見つかりませんでした。',
    empty: '該当する項目はありません。',
    missingTag: 'ページ内に記載が見つかりません',
    srcTag: '原文',
    noteTag: '解説',
    filterAll: 'すべて表示',
    filterOnly: (lv) => `${lv}のみ表示`,
    onPage: (i, n) => (n > 1 ? `${i}/${n} 件目` : ''),
    hint: '項目をクリックすると原文へ移動します。テキストを選択してからアイコンを押すと、選択範囲のみをスキャンします。',
  };

  const STR = KJR.lang === 'zh' ? ZH : JA;

  // 汉字字形跟随界面语言：日语界面把日文字体排在前面，避免 Windows 上显示成中文字形
  const FONT = KJR.lang === 'zh'
    ? '-apple-system,BlinkMacSystemFont,"Hiragino Sans","PingFang SC","Noto Sans CJK SC","Yu Gothic UI",sans-serif'
    : '-apple-system,BlinkMacSystemFont,"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic UI","Meiryo","Noto Sans CJK JP","Noto Sans JP",sans-serif';

  const CSS = `
    :host{all:initial}
    *{box-sizing:border-box}
    .card{position:fixed;right:16px;bottom:16px;width:380px;max-width:calc(100vw - 24px);max-height:min(70vh,640px);
      display:flex;flex-direction:column;background:#fff;color:#1f2328;border:1px solid #d0d7de;border-radius:12px;
      box-shadow:0 8px 28px rgba(0,0,0,.18);font:13px/1.5 ${FONT};
      z-index:2147483647;overflow:hidden}
    .card.collapsed{max-height:none}
    .card.collapsed .body,.card.collapsed .meta{display:none}
    header{display:flex;align-items:center;gap:6px;padding:8px 8px 6px 12px;cursor:move;user-select:none}
    .brand{font-weight:700;font-size:13px;letter-spacing:.2px}
    .brand small{font-weight:500;color:#656d76;margin-left:4px}
    .spacer{flex:1}
    button{all:unset;box-sizing:border-box;cursor:pointer;border-radius:6px;padding:3px 6px;color:#57606a;font-size:13px;line-height:1.2}
    button:hover{background:#f3f4f6;color:#1f2328}
    button:focus-visible{outline:2px solid #3b82f6}
    .stats{display:flex;gap:0;padding:2px 12px 8px;font-size:13px;white-space:nowrap}
    .stat{all:unset;box-sizing:border-box;cursor:pointer;padding:2px 4px;border-radius:6px}
    .stat:hover{background:#f6f8fa}
    .stat.dim{opacity:.35}
    .stat b{font-variant-numeric:tabular-nums;font-size:15px;margin:0 2px}
    .sep{color:#d0d7de;padding:2px 2px}
    .red b{color:#cf222e}.yellow b{color:#9a6700}.green b{color:#1a7f37}
    .meta{padding:0 12px 6px;color:#656d76;font-size:11.5px;display:flex;gap:8px;flex-wrap:wrap}
    .warn{color:#9a6700}
    .body{overflow:auto;border-top:1px solid #eaeef2;padding:6px 8px 8px}
    .item{display:block;width:100%;text-align:left;padding:7px 8px 7px 10px;margin:4px 0;border-radius:8px;border-left:4px solid;background:#fafbfc;cursor:pointer}
    .item:hover{background:#f1f4f8}
    .item.red{border-color:#e5484d}.item.yellow{border-color:#e0ac00}.item.green{border-color:#3fb26b}
    .item.missing{cursor:default;background:#fffbea}
    .row{display:flex;gap:6px;align-items:baseline}
    .label{font-weight:600;color:#1f2328;flex:1}
    .count{font-size:11px;color:#656d76;background:#eaeef2;border-radius:10px;padding:0 6px}
    .quote{margin-top:5px;background:#fff;border:1px solid #e1e4e8;border-radius:6px;padding:4px 7px 5px}
    .tag{display:inline-block;font-size:10.5px;font-weight:600;line-height:1.5;border-radius:4px;padding:0 5px;margin-right:6px;vertical-align:1px;white-space:nowrap}
    .tag-src{background:#eef1f4;color:#57606a}
    .tag-note{background:#ddf4ff;color:#0969da}
    .ctx{overflow-wrap:anywhere;color:#424a53;font-size:12px;word-break:break-all;font-family:"Hiragino Sans","Yu Gothic UI","Noto Sans JP",sans-serif}
    .ctx + .ctx{border-top:1px dashed #e1e4e8;margin-top:3px;padding-top:3px}
    .ctx.none{color:#8c959f}
    .ctx em{font-style:normal;font-weight:600;color:#1f2328;border-radius:2px;padding:0 1px}
    .red .ctx em{background:rgba(255,92,92,.30)}.yellow .ctx em{background:rgba(255,206,46,.45)}.green .ctx em{background:rgba(74,201,120,.30)}
    .tip{margin-top:6px;color:#3d5a80;font-size:11.5px;line-height:1.55}
    .foot{padding:6px 12px 10px;border-top:1px solid #eaeef2;display:flex;flex-direction:column;gap:6px}
    .btns{display:flex;gap:8px;justify-content:flex-end;align-items:center}
    .primary{background:#1f6feb;color:#fff;padding:5px 10px;border-radius:6px;font-weight:600;font-size:12.5px}
    .primary:hover{background:#1a5fd0;color:#fff}
    .hint{color:#8c959f;font-size:11px}
    .empty{color:#656d76;padding:12px 4px}

  `;

  let host = null;
  let shadow = null;
  let state = null;

  function el(tag, attrs, children) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === 'class') e.className = attrs[k];
      else if (k === 'text') e.textContent = attrs[k];
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    }
    (children || []).forEach((c) => c != null && e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
    return e;
  }

  function ensureHost() {
    if (host && host.isConnected) return;
    host = document.createElement('div');
    host.id = KJR.dom.HOST_ID;
    shadow = host.attachShadow({ mode: 'open' });
    const st = document.createElement('style');
    st.textContent = CSS;
    shadow.appendChild(st);
    document.documentElement.appendChild(host);
  }

  /**
   * @param {object} s
   * @param {object} s.result   engine.analyze 的结果
   * @param {Map} s.marks       hit id → mark[]
   * @param {string} s.scope
   * @param {object} s.handlers {rescan, close, calc, jump(group, index)}
   */
  function render(s) {
    const prev = state;
    state = Object.assign({ filter: null, collapsed: false, marksVisible: true, pos: null }, prev ? { collapsed: prev.collapsed, pos: prev.pos } : {}, s);
    ensureHost();
    const old = shadow.querySelector('.card');
    if (old) old.remove();
    shadow.appendChild(build());
  }

  function build() {
    const { result, handlers } = state;
    const card = el('div', { class: 'card' + (state.collapsed ? ' collapsed' : ''), lang: KJR.lang === 'zh' ? 'zh-CN' : 'ja' });
    if (state.pos) {
      card.style.left = state.pos.x + 'px';
      card.style.top = state.pos.y + 'px';
      card.style.right = 'auto';
      card.style.bottom = 'auto';
    }

    const header = el('header', null, [
      el('span', { class: 'brand' }, [STR.title, el('small', { text: STR.subtitle })]),
      el('span', { class: 'spacer' }),
      el('button', { title: STR.rescan, 'aria-label': STR.rescan, text: '⟳', onclick: () => handlers.rescan() }),
      el('button', {
        title: state.marksVisible ? STR.hideMarks : STR.showMarks,
        text: state.marksVisible ? '◐' : '◑',
        onclick: () => { state.marksVisible = !state.marksVisible; KJR.dom.setMarksVisible(state.marksVisible); rerender(); },
      }),
      el('button', {
        title: state.collapsed ? STR.expand : STR.collapse,
        text: state.collapsed ? '▴' : '▾',
        onclick: () => { state.collapsed = !state.collapsed; rerender(); },
      }),
      el('button', { title: STR.close, 'aria-label': STR.close, text: '✕', onclick: () => handlers.close() }),
    ]);
    makeDraggable(header, card);
    card.appendChild(header);

    // 统计行：高危 X 项｜需核实 Y 项｜加分 Z 项（日语：重点確認 X 件｜要確認 Y 件｜注目項目 Z 件）
    const stats = el('div', { class: 'stats' });
    KJR.LEVELS.forEach((lv, i) => {
      if (i) stats.appendChild(el('span', { class: 'sep', text: '｜' }));
      stats.appendChild(el('button', {
        class: `stat ${lv}` + (state.filter && state.filter !== lv ? ' dim' : ''),
        title: state.filter === lv ? STR.filterAll : STR.filterOnly(STR[lv]),
        onclick: () => { state.filter = state.filter === lv ? null : lv; rerender(); },
      }, [STR[lv], el('b', { text: String(result.counts[lv]) }), STR.unit]));
    });
    card.appendChild(stats);

    const totalMarks = state.marks ? Array.from(state.marks.values()).reduce((a, m) => a + (m.length ? 1 : 0), 0) : 0;
    const meta = el('div', { class: 'meta' }, [
      el('span', { text: STR.scope[state.scope] || '' }),
      el('span', { text: STR.marks(totalMarks) }),
    ]);
    if (!result.isPosting) meta.appendChild(el('span', { class: 'warn', text: STR.notPosting }));
    card.appendChild(meta);

    const body = el('div', { class: 'body' });
    const groups = result.groups.filter((g) => !state.filter || g.level === state.filter);
    if (!groups.length) body.appendChild(el('div', { class: 'empty', text: STR.empty }));
    groups.forEach((g) => body.appendChild(buildItem(g)));
    card.appendChild(body);

    if (!state.collapsed) {
      card.appendChild(el('div', { class: 'foot' }, [
        el('span', { class: 'hint', text: STR.hint }),
        el('div', { class: 'btns' }, [
          el('button', { class: 'primary', text: '¥ ' + STR.calc, onclick: () => handlers.calc() }),
        ]),
      ]));
    }
    return card;
  }

  function buildItem(g) {
    const missing = g.hits[0].start == null;
    const children = [
      el('div', { class: 'row' }, [
        el('span', { class: 'label', text: g.label }),
        g.hits.length > 1 ? el('span', { class: 'count', text: '×' + g.hits.length }) : null,
      ]),
    ];
    // 「原文」：从页面截取的片段，放在白底引用框里，与插件自己的说明区分开
    const quote = el('div', { class: 'quote' }, [el('span', { class: 'tag tag-src', text: STR.srcTag })]);
    if (missing) {
      quote.appendChild(el('span', { class: 'ctx none', text: STR.missingTag }));
    } else {
      // 同一条规则命中多处时，最多列出 3 个不同的片段
      const seen = new Set();
      for (const x of g.hits) {
        if (!x.context) continue;
        const key = x.context.match;
        if (seen.has(key)) continue;
        seen.add(key);
        const first = quote.childNodes.length === 1; // 第一条紧跟在「原文」标签后面
        quote.appendChild(el(first ? 'span' : 'div', { class: 'ctx' }, [x.context.before, el('em', { text: x.context.match }), x.context.after]));
        if (seen.size >= 3) break;
      }
    }
    children.push(quote);
    // 「说明」：插件写的客观说明
    if (g.tip) children.push(el('div', { class: 'tip' }, [el('span', { class: 'tag tag-note', text: STR.noteTag }), g.tip]));
    const item = el(missing ? 'div' : 'button', { class: `item ${g.level}` + (missing ? ' missing' : '') }, children);
    if (!missing) {
      let i = 0;
      item.addEventListener('click', () => {
        state.handlers.jump(g, i);
        i = (i + 1) % g.hits.length;
      });
    }
    return item;
  }

  function rerender() {
    const old = shadow.querySelector('.card');
    if (old) old.replaceWith(build());
  }

  function makeDraggable(handle, card) {
    handle.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      const r = card.getBoundingClientRect();
      const dx = e.clientX - r.left;
      const dy = e.clientY - r.top;
      handle.setPointerCapture(e.pointerId);
      const move = (ev) => {
        const x = Math.max(0, Math.min(window.innerWidth - 60, ev.clientX - dx));
        const y = Math.max(0, Math.min(window.innerHeight - 40, ev.clientY - dy));
        state.pos = { x, y };
        card.style.left = x + 'px';
        card.style.top = y + 'px';
        card.style.right = 'auto';
        card.style.bottom = 'auto';
      };
      const up = () => {
        handle.removeEventListener('pointermove', move);
        handle.removeEventListener('pointerup', up);
      };
      handle.addEventListener('pointermove', move);
      handle.addEventListener('pointerup', up);
    });
  }

  function destroy() {
    if (host) host.remove();
    host = null;
    shadow = null;
    state = null;
  }

  KJR.panel = { render, destroy, STR };
})(typeof globalThis !== 'undefined' ? globalThis : this);
