/**
 * KyujinRadar — DOM 层：收集网页正文文本、在原位置高亮、清除高亮
 *
 * 不针对任何网站写解析规则：只遍历文本节点。
 * 范围优先级：用户选中的文字 > <main>/<article> 等主内容（够长时）> 整个 body。
 */
(function (root) {
  'use strict';
  const KJR = (root.KJR = root.KJR || {});

  const HOST_ID = 'kjr-host';
  const STYLE_ID = 'kjr-style';
  const MARK_CLASS = 'kjr-mark';

  const SKIP_TAGS = new Set([
    'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'BUTTON',
    'SVG', 'CANVAS', 'IFRAME', 'TEMPLATE', 'OBJECT', 'EMBED', 'VIDEO', 'AUDIO', 'HEAD', 'TITLE',
  ]);
  // 只在扫描整页 / 主内容时跳过：导航、页脚、侧栏通常是别的求人和站内链接，容易误报
  const CHROME_SELECTOR = [
    'nav', 'footer', 'aside',
    '[role="navigation"]', '[role="contentinfo"]', '[role="complementary"]', '[role="search"]', '[aria-hidden="true"]',
    // 面包屑：最后一节通常是不带链接的职位标题（如「…／在宅勤務可／土日祝休の求人」），不算正文
    '[class*="breadcrumb" i]', '[class*="pankuzu" i]', '[class*="topicpath" i]', '[id*="breadcrumb" i]',
    '[aria-label*="breadcrumb" i]', '[aria-label*="パンくず"]',
  ].join(', ');

  // 求人票的字段名（单独成一个文本节点时，多半是表头 / 小标题）
  const LABEL_RE = /^[\s【■◆●▼▽◇□★☆《〈<［\[「(（]*(?:仕事内容|仕事の内容|業務内容|職務内容|募集職種|職種|応募資格|応募条件|求める人材|求める人物像|対象となる方|必須(?:条件|要件|スキル)|歓迎(?:条件|要件|スキル)|給与|給与・報酬|給与例|賃金|月給|想定年収|年収|昇給・?賞与|賞与|勤務地|就業場所|勤務時間|就業時間|勤務体系|休日・?休暇|休日休暇|休日|休暇|待遇・?福利厚生|福利厚生|待遇|諸手当|手当|雇用形態|雇用期間|契約期間|試用期間|加入保険|社会保険|選考(?:プロセス|方法|内容)?|応募方法|残業|時間外労働|受動喫煙対策|配属部署)[\s】■◆》〉>］\]」)）:：]*$/;

  // 「其他求人 / 推荐」区块的标题
  const RELATED_RE = /(?:ほか|他)の(?:求人|募集)|この求人を(?:見た|チェックした)人|おすすめ(?:の)?(?:求人|企業|案件|情報)|(?:似ている|似た|近い|関連(?:する)?)求人|閲覧(?:した|履歴)|見ていない求人|(?:人気|新着|注目|ピックアップ|最近見た)(?:の)?求人|同じ(?:企業|会社)の求人|あなたへの(?:おすすめ|求人)|こんな求人|求人特集|(?:募集|掲載|公開)(?:して(?:い)?る|中の)(?:ほかの|他の)?求人|(?:保存|応募|閲覧)(?:して(?:い)?る|した)求人/;

  const textLen = (el) => ((el && el.textContent) || '').replace(/\s+/g, '').length;

  /** 找出所有「字段名」文本节点（不含链接里的） */
  function findLabelNodes(rootEl) {
    const out = [];
    const w = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      const t = n.nodeValue;
      if (!t || t.length > 30) continue;
      const tt = (KJR.normalizeWidth ? KJR.normalizeWidth(t) : t).trim();
      if (!tt || tt.length > 16 || !LABEL_RE.test(tt)) continue;
      const p = n.parentElement;
      if (!p || p.closest('a[href], script, style, noscript, template')) continue;
      out.push(n);
    }
    return out;
  }

  /**
   * 自动识别求人正文：找到包含大部分「字段名」（仕事内容・給与・勤務地・休日…）的最小元素。
   * 不看网站结构，只看字段名在 DOM 里聚集在哪里。字段名少于 3 个时返回 null。
   */
  function findPostingRoot(body) {
    const labels = findLabelNodes(body);
    // 按「字段名的种类」统计，而不是出现次数：
    // 推荐卡片里常常重复「職種」「勤務地」等少数几种，正文则包含多种字段
    const kindOf = (n) => KJR.normalizeWidth(n.nodeValue).replace(/[^\u3040-\u30ff\u4e00-\u9fff]/g, '');
    const kinds = new Set(labels.map(kindOf));
    if (labels.length < 3 || kinds.size < 3) return null;
    const kindsIn = new Map(); // 元素 → 其中出现的字段名种类
    const depth = new Map();
    for (const n of labels) {
      const k = kindOf(n);
      const chain = [];
      let el = n.parentElement;
      while (el && el !== document.documentElement) { chain.push(el); el = el.parentElement; }
      // chain[0] 最深；记录深度（越大越深）
      for (let i = 0; i < chain.length; i++) {
        const e = chain[i];
        if (!kindsIn.has(e)) kindsIn.set(e, new Set());
        kindsIn.get(e).add(k);
        depth.set(e, chain.length - i);
      }
    }
    // 包含 7 成以上字段名种类的元素中，取最深的一个
    const need = Math.max(3, Math.ceil(kinds.size * 0.7));
    let best = null;
    for (const [el, set] of kindsIn) {
      if (set.size < need) continue;
      if (!best || depth.get(el) > depth.get(best)) best = el;
    }
    if (!best || best === body) return null;
    return expandPosting(best);
  }

  /** 链接文字占比 */
  function linkRatio(el) {
    const total = textLen(el) || 1;
    let link = 0;
    el.querySelectorAll('a[href]').forEach((a) => { link += textLen(a); });
    return link / total;
  }

  /** 有独立纵向滚动条的元素 */
  function isScrollPane(el) {
    const oy = getComputedStyle(el).overflowY;
    return (oy === 'auto' || oy === 'scroll' || oy === 'overlay') && el.scrollHeight > el.clientHeight + 1;
  }

  /** up 中除 inner 以外部分的链接文字占比 */
  function outsideLinkRatio(up, inner) {
    const total = textLen(up) - textLen(inner);
    if (total <= 0) return 0;
    let link = 0;
    up.querySelectorAll('a[href]').forEach((a) => { if (!inner.contains(a)) link += textLen(a); });
    return link / total;
  }

  /** 元素里是否有「其他求人 / 推荐」之类的标题（链接文字除外） */
  function hasRelatedHeading(el) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      const v = n.nodeValue;
      if (v && v.length <= 60 && RELATED_RE.test(v) && !(n.parentElement && n.parentElement.closest('a[href]'))) return true;
    }
    return false;
  }

  /**
   * 字段名往往只集中在「募集要項」表格里，而职位介绍写在表格上方。
   * 向上扩大范围，直到遇到：文字量暴增、出现「其他求人/推荐」标题、或链接太多（导航、求人列表）。
   */
  function expandPosting(el) {
    let cur = el;
    for (let i = 0; i < 6; i++) {
      // 已经是一个有独立滚动条的区域（如 Indeed 右侧的详情栏）：它本身就是一个完整的面板，不再往外扩
      if (isScrollPane(cur)) break;
      const up = cur.parentElement;
      if (!up || up === document.body || up === document.documentElement) break;
      const tl = textLen(up);
      if (tl > Math.max(textLen(cur) * 2.5, textLen(cur) + 400)) break;
      if (hasRelatedHeading(up)) break;
      if (linkRatio(up) > 0.3) break;
      // 新增进来的部分（up 里除 cur 以外）链接很多：多半是求人列表或导航
      if (outsideLinkRatio(up, cur) > 0.2) break;
      if (up.matches(CHROME_SELECTOR)) break;
      cur = up;
    }
    return textLen(cur) >= 120 ? cur : null;
  }

  /**
   * 找出「其他求人 / 推荐」区块：标题匹配 RELATED_RE 的那一节。
   * 返回要整块跳过的元素集合。不会跳过包含正文 postingRoot 的元素。
   */
  function findRelatedBlocks(rootEl, postingRoot) {
    const skip = new Set();
    const bodyLen = textLen(document.body);
    // 从短文本节点出发找标题，避免对大容器反复取 textContent
    const heads = new Set();
    const w = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
    let tn;
    while ((tn = w.nextNode())) {
      const v = tn.nodeValue;
      if (!v || v.length > 60 || !RELATED_RE.test(v)) continue;
      let h = tn.parentElement;
      // 标题文字可能被 <span> 等包了一层
      while (h && h !== rootEl && textLen(h.parentElement) <= textLen(h) + 2 && h.parentElement !== rootEl) h = h.parentElement;
      if (h) heads.add(h);
    }
    for (const h of heads) {
      const len = textLen(h);
      if (len < 3 || len > 40) continue;
      const isHeading = /^H[1-6]$/.test(h.tagName) || h.getAttribute('role') === 'heading' || (() => {
        const cs = getComputedStyle(h);
        return parseInt(cs.fontWeight, 10) >= 600 || parseFloat(cs.fontSize) >= 16;
      })();
      if (!isHeading) continue;
      if (h.closest('a[href]')) continue; // 链接文字（如「おすすめ求人を見る」）由链接规则处理
      // 往上爬过只包着标题的外壳
      let cur = h;
      while (cur.parentElement && cur.parentElement !== rootEl && textLen(cur.parentElement) <= len + 15) cur = cur.parentElement;
      const box = cur.parentElement;
      const safe = (el) => el && el !== document.body && el !== rootEl && !(postingRoot && el.contains(postingRoot)) && textLen(el) < bodyLen * 0.6 && findLabelNodes(el).length < 3;
      if (safe(box)) {
        skip.add(box);
      } else {
        // 退而求其次：只跳过标题本身和它后面的兄弟节点
        skip.add(cur);
        let sib = cur.nextElementSibling;
        while (sib) {
          if (postingRoot && sib.contains(postingRoot)) break;
          skip.add(sib);
          sib = sib.nextElementSibling;
        }
      }
    }
    // 面包屑（没有 breadcrumb 类名时）：同一元素里 ≥2 个链接，并用「>」「＞」「›」「»」分隔
    const parents = new Set();
    rootEl.querySelectorAll('a[href]').forEach((a) => a.parentElement && parents.add(a.parentElement));
    for (const pEl of parents) {
      if (skip.has(pEl) || (postingRoot && pEl.contains(postingRoot))) continue;
      if (pEl.querySelectorAll(':scope > a[href]').length < 2) continue;
      let own = '';
      pEl.childNodes.forEach((c) => { if (c.nodeType === 3) own += c.nodeValue; });
      if (/[>＞›»]/.test(own) && textLen(pEl) < 400) skip.add(pEl);
    }
    return skip;
  }

  /** 选择扫描范围 */
  function pickScope() {
    const sel = root.getSelection && root.getSelection();
    if (sel && sel.rangeCount && !sel.isCollapsed && sel.toString().trim().length >= 20) {
      return { kind: 'selection', root: rangeRoot(sel.getRangeAt(0)), range: sel.getRangeAt(0).cloneRange() };
    }
    const body = document.body;
    if (!body) return { kind: 'body', root: document.documentElement };
    const posting = findPostingRoot(body);
    if (posting) return { kind: 'posting', root: posting };
    const bodyLen = (body.innerText || '').length;
    const cands = Array.from(document.querySelectorAll('main, [role="main"], article'));
    let best = null;
    for (const el of cands) {
      const len = (el.innerText || '').length;
      if (len >= 300 && len >= bodyLen * 0.3 && (!best || len > best.len)) best = { el, len };
    }
    if (best) return { kind: 'main', root: best.el };
    return { kind: 'body', root: body };
  }

  function rangeRoot(range) {
    const n = range.commonAncestorContainer;
    return n.nodeType === 1 ? n : n.parentElement;
  }

  /**
   * 收集文本。返回拼接后的字符串和「文本节点 → 全局下标」的映射。
   * 块级元素之间插入 \n（不对应任何节点），让正则不会跨段落误匹配。
   * @returns {{text:string, segs:Array<{node:Text,start:number,end:number}>, scope:string}}
   */
  function collect(scopeOverride) {
    const scope = scopeOverride || pickScope();
    const host = document.getElementById(HOST_ID);
    const skipChrome = scope.kind !== 'selection';
    // 非选中模式下：跳过「其他求人 / 推荐」区块，以及链接文字（面包屑、相关求人列表、推荐卡片的标题几乎都是链接）
    const related = skipChrome ? findRelatedBlocks(scope.root, scope.kind === 'posting' ? scope.root : null) : new Set();
    const displayCache = new Map();
    const visCache = new Map();

    const isBlock = (el) => {
      let v = displayCache.get(el);
      if (v === undefined) {
        const d = getComputedStyle(el).display;
        v = !(d.startsWith('inline') || d === 'contents' || d === 'ruby' || d === 'ruby-text');
        displayCache.set(el, v);
      }
      return v;
    };
    const nearestBlock = (node) => {
      let el = node.parentElement;
      while (el && el !== scope.root && !isBlock(el)) el = el.parentElement;
      return el;
    };
    const isVisible = (el) => {
      let v = visCache.get(el);
      if (v === undefined) {
        if (typeof el.checkVisibility === 'function') {
          v = el.checkVisibility({ visibilityProperty: true, opacityProperty: false });
        } else {
          const cs = getComputedStyle(el);
          v = cs.display !== 'none' && cs.visibility !== 'hidden';
        }
        visCache.set(el, v);
      }
      return v;
    };

    const walker = document.createTreeWalker(scope.root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (n.nodeType === 1) {
          if (SKIP_TAGS.has(n.tagName.toUpperCase())) return NodeFilter.FILTER_REJECT;
          if (n === host || n.id === HOST_ID) return NodeFilter.FILTER_REJECT;
          if (skipChrome && n !== scope.root && n.matches(CHROME_SELECTOR)) return NodeFilter.FILTER_REJECT;
          if (related.has(n)) return NodeFilter.FILTER_REJECT;
          if (skipChrome && n.tagName === 'A' && n.hasAttribute('href') && n !== scope.root) return NodeFilter.FILTER_REJECT;
          if (n.tagName === 'HEADER' && skipChrome && !n.closest('main, article, [role="main"]')) return NodeFilter.FILTER_REJECT;
          if (!isVisible(n)) return NodeFilter.FILTER_REJECT;
          if (n.isContentEditable && n.contentEditable === 'true') return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
        if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_SKIP;
        if (scope.range && !scope.range.intersectsNode(n)) return NodeFilter.FILTER_SKIP;
        return NodeFilter.FILTER_ACCEPT;
      },
    });

    let text = '';
    const segs = [];
    let pendingBreak = false;
    let prevBlock = null;
    let n;
    while ((n = walker.nextNode())) {
      if (n.nodeType === 1) {
        if (n.tagName === 'BR' || isBlock(n)) pendingBreak = true;
        continue;
      }
      const blk = nearestBlock(n);
      if (text.length && (pendingBreak || blk !== prevBlock)) text += '\n';
      pendingBreak = false;
      prevBlock = blk;
      const start = text.length;
      text += n.nodeValue;
      segs.push({ node: n, start, end: text.length });
    }
    return { text, segs, scope: scope.kind };
  }

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = `
      mark.${MARK_CLASS}{all:unset;display:inline!important;color:inherit!important;border-radius:2px!important;
        padding:0 1px!important;box-decoration-break:clone;-webkit-box-decoration-break:clone;cursor:help;}
      mark.${MARK_CLASS}.kjr-red{background:rgba(255,92,92,.38)!important;box-shadow:inset 0 -2px 0 #e5484d!important;}
      mark.${MARK_CLASS}.kjr-yellow{background:rgba(255,206,46,.45)!important;box-shadow:inset 0 -2px 0 #d9a400!important;}
      mark.${MARK_CLASS}.kjr-green{background:rgba(74,201,120,.32)!important;box-shadow:inset 0 -2px 0 #2f9e5b!important;}
      html.kjr-hide-marks mark.${MARK_CLASS}{background:none!important;box-shadow:none!important;}
      mark.${MARK_CLASS}.kjr-flash{animation:kjr-flash 1.2s ease-out 1;outline:2px solid #3b82f6!important;outline-offset:1px;}
      @keyframes kjr-flash{0%{outline-color:#3b82f6}100%{outline-color:transparent}}
    `;
    (document.head || document.documentElement).appendChild(st);
  }

  /**
   * 在页面上包裹 <mark>。
   * @param {Array} hits
   * @param {{segs:Array}} collected
   * @param {Set<number>} chosen 要高亮的 hit id（互不重叠）
   * @returns {Map<number, HTMLElement[]>} hit id → mark 元素
   */
  function highlight(hits, collected, chosen) {
    ensureStyle();
    const segs = collected.segs;
    const opsByNode = new Map();
    for (const h of hits) {
      if (h.start == null || !chosen.has(h.id)) continue;
      // 二分找第一个可能重叠的节点
      let lo = 0, hi = segs.length - 1, first = segs.length;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (segs[mid].end > h.start) { first = mid; hi = mid - 1; } else lo = mid + 1;
      }
      for (let i = first; i < segs.length && segs[i].start < h.end; i++) {
        const s = segs[i];
        const a = Math.max(h.start, s.start) - s.start;
        const b = Math.min(h.end, s.end) - s.start;
        if (b <= a) continue;
        if (!opsByNode.has(s.node)) opsByNode.set(s.node, []);
        opsByNode.get(s.node).push({ a, b, hit: h });
      }
    }
    const marks = new Map();
    for (const [node, ops] of opsByNode) {
      ops.sort((x, y) => y.a - x.a); // 从后往前切，前面的偏移不受影响
      for (const op of ops) {
        if (!node.parentNode) continue;
        try {
          node.splitText(op.b);
          const mid = node.splitText(op.a);
          const mk = document.createElement('mark');
          mk.className = `${MARK_CLASS} kjr-${op.hit.level}`;
          mk.dataset.kjrHit = String(op.hit.id);
          mk.title = `KyujinRadar：${op.hit.label}`;
          mid.parentNode.insertBefore(mk, mid);
          mk.appendChild(mid);
          if (!marks.has(op.hit.id)) marks.set(op.hit.id, []);
          marks.get(op.hit.id).unshift(mk);
        } catch (e) {
          // 个别节点（如被框架重渲染）切分失败时跳过，不影响其他高亮
        }
      }
    }
    return marks;
  }

  /** 去掉所有高亮，恢复原文本节点 */
  function clear() {
    const parents = new Set();
    document.querySelectorAll('mark.' + MARK_CLASS).forEach((mk) => {
      const p = mk.parentNode;
      if (!p) return;
      while (mk.firstChild) p.insertBefore(mk.firstChild, mk);
      p.removeChild(mk);
      parents.add(p);
    });
    parents.forEach((p) => p.normalize && p.normalize());
    document.documentElement.classList.remove('kjr-hide-marks');
  }

  function setMarksVisible(visible) {
    document.documentElement.classList.toggle('kjr-hide-marks', !visible);
  }

  /** 最近的可纵向滚动的祖先元素（不含页面本身）；没有则返回 null */
  function scrollableParent(el) {
    let p = el.parentElement;
    while (p && p !== document.body && p !== document.documentElement) {
      const oy = getComputedStyle(p).overflowY;
      if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && p.scrollHeight > p.clientHeight + 1) return p;
      p = p.parentElement;
    }
    return null;
  }

  /**
   * 滚动到高亮处。
   * 原文在页面内的独立滚动区域里时（如 Indeed 右侧的详情栏），只滚动这个区域；
   * 区域本身不在屏幕内时，才滚动整个页面。
   */
  function scrollToMark(el) {
    const box = scrollableParent(el);
    if (!box) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      return;
    }
    const br = box.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    const offset = Math.max(0, (box.clientHeight - er.height) / 2);
    const maxTop = box.scrollHeight - box.clientHeight;
    const target = Math.min(maxTop, Math.max(0, box.scrollTop + (er.top - br.top) - offset));
    box.scrollTo({ top: target, behavior: 'smooth' });
    // 滚动后高亮在视口中的大致位置；不在视口内时再滚动页面
    const finalTop = er.top - (target - box.scrollTop);
    if (finalTop < 0 || finalTop + er.height > window.innerHeight) {
      window.scrollBy({ top: finalTop - (window.innerHeight - er.height) / 2, behavior: 'smooth' });
    }
  }

  function flash(el) {
    if (!el) return;
    scrollToMark(el);
    document.querySelectorAll('mark.kjr-flash').forEach((m) => m.classList.remove('kjr-flash'));
    void el.offsetWidth; // 重新触发动画
    el.classList.add('kjr-flash');
  }

  KJR.dom = { HOST_ID, pickScope, findPostingRoot, findRelatedBlocks, expandPosting, collect, highlight, clear, setMarksVisible, flash };
})(typeof globalThis !== 'undefined' ? globalThis : this);
