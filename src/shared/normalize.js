/**
 * KyujinRadar — 文本规范化
 *
 * 关键约束：规范化必须「一个字符换一个字符」，长度不变。
 * 这样在规范化后的字符串上算出的下标，可以原样映射回网页里的文本节点，
 * 高亮位置才不会错位。所以这里不用 String.prototype.normalize('NFKC')
 * （它会把「㍿」之类变成多个字符）。
 */
(function (root) {
  'use strict';
  const KJR = (root.KJR = root.KJR || {});

  /**
   * 全角 ASCII（！〜～）→ 半角，全角空格 → 半角空格。
   * 例：「４５時間」→「45時間」，「９：００」→「9:00」，「２０％」→「20%」
   * @param {string} s
   * @returns {string} 与输入等长的字符串
   */
  function normalizeWidth(s) {
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c >= 0xff01 && c <= 0xff5e) out += String.fromCharCode(c - 0xfee0);
      else if (c === 0x3000) out += ' ';
      else if (c === 0x00a0) out += ' ';
      else out += s[i];
    }
    return out;
  }

  /**
   * 把「3万1300」「32,200」「25.5万」这类日文金额写法转成整数日元。
   * @param {string} raw
   * @returns {number|null}
   */
  function parseYen(raw) {
    if (!raw) return null;
    const s = normalizeWidth(String(raw)).replace(/[,\s]/g, '');
    let m = s.match(/^(\d+(?:\.\d+)?)万(\d{1,4})?/);
    if (m) return Math.round(parseFloat(m[1]) * 10000 + (m[2] ? parseInt(m[2], 10) : 0));
    m = s.match(/^(\d+(?:\.\d+)?)/);
    return m ? Math.round(parseFloat(m[1])) : null;
  }

  KJR.normalizeWidth = normalizeWidth;
  KJR.parseYen = parseYen;

  if (typeof module === 'object' && module.exports) module.exports = KJR;
})(typeof globalThis !== 'undefined' ? globalThis : this);
