/**
 * KyujinRadar — 悬浮汇总卡片（Shadow DOM，样式与网页互不影响）
 */
(function (root) {
  'use strict';
  const KJR = (root.KJR = root.KJR || {});

  // 文案在 src/locales/<语言>.js
  const STR = KJR.T.panel;

  // 汉字字形跟随界面语言：日语界面把日文字体排在前面，避免 Windows 上显示成中文字形；
  // 英文界面西文字体优先，其中的日文原词用日文字体
  const FONTS = {
    ja: '-apple-system,BlinkMacSystemFont,"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic UI","Meiryo","Noto Sans CJK JP","Noto Sans JP",sans-serif',
    zh: '-apple-system,BlinkMacSystemFont,"Hiragino Sans","PingFang SC","Noto Sans CJK SC","Yu Gothic UI",sans-serif',
    'zh-TW': '-apple-system,BlinkMacSystemFont,"PingFang TC","Microsoft JhengHei UI","Microsoft JhengHei","Noto Sans CJK TC","Noto Sans TC",sans-serif',
    en: '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Hiragino Sans","Yu Gothic UI","Meiryo","Noto Sans CJK JP","Noto Sans JP",sans-serif',
  };
  const FONT = FONTS[KJR.lang];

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
    .icon{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0}
    .icon svg{width:16px;height:16px;display:block}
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
    .btns{display:flex;gap:8px;justify-content:space-between;align-items:center}
    .lang{display:flex;align-items:center;gap:4px;color:#656d76;min-width:0}
    .lang svg{width:14px;height:14px;flex:none}
    .lang select{font:inherit;font-size:11.5px;color:inherit;background:#fff;border:1px solid #d0d7de;border-radius:6px;padding:3px 4px;max-width:150px;cursor:pointer}
    .lang select:focus-visible{outline:2px solid #3b82f6}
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

  // 标题栏的图标：同一尺寸的线条 SVG（Unicode 符号在各字体里大小不一）。
  // 用 createElementNS 生成，不用 innerHTML，避免受网页 Trusted Types 策略影响
  const HALF_R = 'M8 2.5a5.5 5.5 0 0 1 0 11z';
  const HALF_L = 'M8 2.5a5.5 5.5 0 0 0 0 11z';
  const ICONS = {
    rescan: [['path', { d: 'M13 8a5 5 0 1 1-1.5-3.6' }], ['path', { d: 'M13 2.5v3h-3' }]],
    marksOn: [['circle', { cx: 8, cy: 8, r: 5.5 }], ['path', { d: HALF_R, fill: 'currentColor', stroke: 'none' }]],
    marksOff: [['circle', { cx: 8, cy: 8, r: 5.5 }], ['path', { d: HALF_L, fill: 'currentColor', stroke: 'none' }]],
    collapse: [['path', { d: 'M4 6l4 4 4-4' }]],
    expand: [['path', { d: 'M4 10l4-4 4 4' }]],
    close: [['path', { d: 'M4 4l8 8M12 4l-8 8' }]],
    lang: [['circle', { cx: 8, cy: 8, r: 5.8 }], ['path', { d: 'M2.2 8h11.6M8 2.2c-3.4 3.4-3.4 8.2 0 11.6M8 2.2c3.4 3.4 3.4 8.2 0 11.6' }]],
  };
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function svg(tag, attrs) {
    const e = document.createElementNS(SVG_NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }

  function lineIcon(name) {
    const icon = svg('svg', { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
    for (const [tag, attrs] of ICONS[name]) icon.appendChild(svg(tag, attrs));
    return icon;
  }

  function iconButton(name, label, onclick) {
    return el('button', { class: 'icon', title: label, 'aria-label': label, onclick }, [lineIcon(name)]);
  }

  function langSelect() {
    const sel = el('select', { onchange: () => state.handlers.setLang(sel.value) });
    KJR.fillLangSelect(sel);
    return el('span', { class: 'lang' }, [lineIcon('lang'), sel]);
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
   * @param {object} s.handlers {rescan, close, calc, setLang(lang), jump(group, index)}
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
    const card = el('div', { class: 'card' + (state.collapsed ? ' collapsed' : ''), lang: KJR.htmlLang });
    if (state.pos) {
      card.style.left = state.pos.x + 'px';
      card.style.top = state.pos.y + 'px';
      card.style.right = 'auto';
      card.style.bottom = 'auto';
    }

    const header = el('header', null, [
      el('span', { class: 'brand' }, [STR.title, el('small', { text: STR.subtitle })]),
      el('span', { class: 'spacer' }),
      iconButton('rescan', STR.rescan, () => handlers.rescan()),
      iconButton(state.marksVisible ? 'marksOn' : 'marksOff', state.marksVisible ? STR.hideMarks : STR.showMarks, () => {
        state.marksVisible = !state.marksVisible; KJR.dom.setMarksVisible(state.marksVisible); rerender();
      }),
      iconButton(state.collapsed ? 'expand' : 'collapse', state.collapsed ? STR.expand : STR.collapse, () => {
        state.collapsed = !state.collapsed; rerender();
      }),
      iconButton('close', STR.close, () => handlers.close()),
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
          langSelect(),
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
