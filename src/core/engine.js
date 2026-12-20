/**
 * KyujinRadar — 匹配引擎（纯函数，不碰 DOM，可在 Node 里测试）
 *
 * 输入：一整段纯文本（DOM 层已把块级元素之间用 \n 隔开）
 * 输出：命中列表 + 分组 + 统计
 */
(function (root) {
  'use strict';
  const KJR = (root.KJR = root.KJR || {});

  const LEVEL_RANK = { red: 3, yellow: 2, green: 1 };
  const CONTEXT_CHARS = 18;
  const MAX_HITS_PER_RULE = 200;

  /**
   * @typedef {Object} Hit
   * @property {number} id
   * @property {string} ruleId
   * @property {'red'|'yellow'|'green'} level
   * @property {string} cat
   * @property {string} label
   * @property {string} tip
   * @property {number|null} start  在规范化文本中的起点（页面级检查为 null）
   * @property {number|null} end
   * @property {string} text   命中的原文
   * @property {{before:string, match:string, after:string}|null} context
   * @property {string[]} groups 捕获组（给提取器用）
   */

  /**
   * 在文本上跑所有规则。
   * @param {string} rawText 原始文本（未规范化）
   * @param {object} [opts]
   * @param {Array} [opts.rules]
   * @param {number} [opts.contextChars]
   * @returns {Hit[]} 已去除「被包含」的重复命中，按 start 排序
   */
  function findHits(rawText, opts) {
    opts = opts || {};
    const rules = opts.rules || KJR.RULES;
    const ctxN = opts.contextChars == null ? CONTEXT_CHARS : opts.contextChars;
    const text = KJR.normalizeWidth(rawText);
    const hits = [];
    let id = 0;

    for (let ri = 0; ri < rules.length; ri++) {
      const rule = rules[ri];
      const flags = rule.re.flags.includes('g') ? rule.re.flags : rule.re.flags + 'g';
      const re = new RegExp(rule.re.source, flags);
      let m;
      let n = 0;
      while ((m = re.exec(text)) !== null) {
        if (m[0] === '') { re.lastIndex++; continue; }
        if (++n > MAX_HITS_PER_RULE) break;
        let res = {};
        if (rule.judge) {
          try { res = rule.judge(m); } catch (e) { res = null; }
          if (res === null || res === undefined) continue;
        }
        const label = res.label || (typeof rule.label === 'function' ? rule.label(m) : rule.label);
        const level = res.level || rule.level;
        hits.push({
          id: id++,
          ruleId: rule.id,
          family: rule.family || rule.id,
          ruleIndex: ri,
          level,
          cat: rule.cat,
          label,
          tip: res.tip || rule.tip || '',
          start: m.index,
          end: m.index + m[0].length,
          text: rawText.slice(m.index, m.index + m[0].length),
          groups: Array.prototype.slice.call(m, 1),
          context: null,
        });
      }
    }

    let kept = dropContained(hits);
    // 有更具体的命中时，压掉泛泛的那条（例如已识别出「固定残業 20h」就不再单列「含固定残业代」）
    const present = new Set(kept.map((h) => h.ruleId));
    kept = kept.filter((h) => {
      const rule = rules[h.ruleIndex];
      return !(rule.suppressedBy && rule.suppressedBy.some((id) => present.has(id)));
    });
    kept.sort((a, b) => a.start - b.start || b.end - a.end);
    for (const h of kept) h.context = makeContext(rawText, h.start, h.end, ctxN);
    return kept;
  }

  /**
   * 去掉完全被另一条命中包含的命中（例如「固定残業代」被「固定残業代…45時間」包含）。
   * 区间完全相同时保留规则顺序靠前的（规则库里更具体的写在前面）。
   */
  function dropContained(hits) {
    const sorted = hits.slice().sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start) || a.ruleIndex - b.ruleIndex);
    const out = [];
    // 活动窗口：起点不晚于当前命中的「大」命中
    for (let i = 0; i < sorted.length; i++) {
      const h = sorted[i];
      let contained = false;
      for (let j = out.length - 1; j >= 0; j--) {
        const o = out[j];
        if (o.end <= h.start) continue;
        if (o.start <= h.start && o.end >= h.end) { contained = true; break; }
      }
      if (!contained) out.push(h);
    }
    return out;
  }

  /** 截取命中前后 n 个字，把换行变成「／」，方便在卡片里一行读完 */
  function makeContext(rawText, start, end, n) {
    const clean = (s) => s.replace(/\s*\n\s*/g, ' ／ ').replace(/[ \t　]+/g, ' ');
    const b0 = Math.max(0, start - n);
    const a1 = Math.min(rawText.length, end + n);
    return {
      before: (b0 > 0 ? '…' : '') + clean(rawText.slice(b0, start)).replace(/^ ／ /, ''),
      match: clean(rawText.slice(start, end)),
      after: clean(rawText.slice(end, a1)).replace(/ ／ $/, '') + (a1 < rawText.length ? '…' : ''),
    };
  }

  /** 是否像求人票：命中至少 3 种字段名 */
  function looksLikePosting(rawText) {
    const text = KJR.normalizeWidth(rawText);
    const seen = new Set();
    const re = new RegExp(KJR.POSTING_MARKERS.source, 'g');
    let m;
    while ((m = re.exec(text)) !== null) {
      seen.add(m[0]);
      if (seen.size >= 3) return true;
    }
    return false;
  }

  /**
   * 页面级「缺失项」检查
   * @param {Hit[]} hits
   * @returns {Hit[]} 没有位置的提示
   */
  function pageChecks(hits) {
    const ids = new Set(hits.map((h) => h.ruleId));
    const has = (id) => ids.has(id);
    let id = hits.reduce((mx, h) => Math.max(mx, h.id), -1) + 1;
    return KJR.PAGE_CHECKS.filter((c) => c.when(has)).map((c) => ({
      id: id++,
      ruleId: c.id,
      level: c.level,
      cat: 'page',
      label: c.label,
      tip: c.tip,
      start: null,
      end: null,
      text: '',
      groups: [],
      context: null,
    }));
  }

  /**
   * 把命中按「规则 + 标题 + 原文」分组，相同内容只显示一次并计数。
   * 返回按等级（红→黄→绿）再按页面位置排序的分组。
   */
  function groupHits(hits) {
    const map = new Map();
    for (const h of hits) {
      // 同一规则族 + 同一标题 = 同一组（例如三处「年収例」合成一条 ×3，点击依次跳转）
      const key = (h.family || h.ruleId) + '|' + h.label;
      let g = map.get(key);
      if (!g) {
        g = { key, level: h.level, cat: h.cat, label: h.label, tip: h.tip, ruleId: h.ruleId, hits: [] };
        map.set(key, g);
      }
      g.hits.push(h);
    }
    const groups = Array.from(map.values());
    groups.sort((a, b) => LEVEL_RANK[b.level] - LEVEL_RANK[a.level] || firstPos(a) - firstPos(b));
    return groups;
  }

  function firstPos(g) {
    const s = g.hits[0].start;
    return s == null ? Infinity : s;
  }

  /** 统计：按分组计数（同一内容重复出现只算一项） */
  function countByLevel(groups) {
    const c = { red: 0, yellow: 0, green: 0 };
    for (const g of groups) c[g.level]++;
    return c;
  }

  /**
   * 选出用于高亮的不重叠命中：等级高的优先，其次靠前的。
   * @returns {Set<number>} 被选中的 hit id
   */
  function pickHighlightable(hits) {
    const cands = hits.filter((h) => h.start != null)
      .sort((a, b) => LEVEL_RANK[b.level] - LEVEL_RANK[a.level] || a.start - b.start);
    const chosen = [];
    for (const h of cands) {
      if (chosen.every((c) => h.end <= c.start || h.start >= c.end)) chosen.push(h);
    }
    return new Set(chosen.map((h) => h.id));
  }

  /** 一次完成：命中 + 缺失项 + 分组 + 统计 */
  function analyze(rawText, opts) {
    const hits = findHits(rawText, opts);
    const isPosting = looksLikePosting(rawText);
    const missing = isPosting ? pageChecks(hits) : [];
    const all = hits.concat(missing);
    const groups = groupHits(all);
    return { hits, missing, groups, isPosting, counts: countByLevel(groups) };
  }

  KJR.LEVEL_RANK = LEVEL_RANK;
  KJR.findHits = findHits;
  KJR.makeContext = makeContext;
  KJR.looksLikePosting = looksLikePosting;
  KJR.pageChecks = pageChecks;
  KJR.groupHits = groupHits;
  KJR.countByLevel = countByLevel;
  KJR.pickHighlightable = pickHighlightable;
  KJR.analyze = analyze;

  if (typeof module === 'object' && module.exports) module.exports = KJR;
})(typeof globalThis !== 'undefined' ? globalThis : this);
