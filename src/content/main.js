/**
 * KyujinRadar — 内容脚本入口
 * 由 background 在用户点击图标时注入。重复点击 = 重新扫描。
 */
(function (root) {
  'use strict';
  const KJR = (root.KJR = root.KJR || {});

  let last = null; // { collected, result, marks }

  function run(opts) {
    opts = opts || {};
    KJR.dom.clear();
    const scope = opts.forceScope ? { kind: opts.forceScope, root: document.body } : undefined;
    const collected = KJR.dom.collect(scope);
    const result = KJR.analyze(collected.text);
    const chosen = KJR.pickHighlightable(result.hits);
    const marks = KJR.dom.highlight(result.hits, collected, chosen);

    last = { collected, result, marks };

    KJR.panel.render({
      result,
      marks,
      scope: collected.scope,
      handlers: { rescan: () => run(), close, calc: openCalculator, setLang, jump },
    });

    report(result.counts);
    return { counts: result.counts, scope: collected.scope, hits: result.hits.length };
  }

  /** 找到这条命中对应的 mark；没被高亮的（被更高等级的重叠命中占了），跳到重叠的那条 */
  function marksFor(hit) {
    const own = last.marks.get(hit.id);
    if (own && own.length) return own;
    for (const h of last.result.hits) {
      if (h.start < hit.end && h.end > hit.start) {
        const m = last.marks.get(h.id);
        if (m && m.length) return m;
      }
    }
    return null;
  }

  function jump(group, index) {
    if (!last) return;
    const hit = group.hits[index % group.hits.length];
    const m = marksFor(hit);
    if (m) KJR.dom.flash(m[0]);
  }

  function close() {
    KJR.dom.clear();
    KJR.panel.destroy();
    last = null;
    report(null);
  }

  function openCalculator() {
    if (!last) return;
    const params = KJR.extractOffer(last.collected.text, last.result.hits);
    params.title = (document.title || '').slice(0, 80);
    params.url = location.href;
    if (last.result.hits.some((h) => h.ruleId === 'ot-not-paid')) params.extraOtPaid = false;
    send({ type: 'kjr:openCalculator', params });
  }

  /** 保存语言选择；后台会用新语言重新注入并扫描（文案在脚本加载时就已选定） */
  function setLang(lang) {
    send({ type: 'kjr:setLang', lang });
  }

  function report(counts) {
    send({ type: 'kjr:counts', counts });
  }

  function send(msg) {
    try {
      if (root.chrome && chrome.runtime && chrome.runtime.sendMessage) {
        const p = chrome.runtime.sendMessage(msg);
        if (p && p.catch) p.catch(() => {});
      }
    } catch (e) {
      // 扩展被重新加载后，旧页面里的脚本会失去连接；忽略即可
    }
  }

  KJR.run = run;
  KJR.close = close;
})(typeof globalThis !== 'undefined' ? globalThis : this);
