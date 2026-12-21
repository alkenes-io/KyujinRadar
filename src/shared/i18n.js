/**
 * KyujinRadar — 界面语言
 *
 * 文案在 src/locales/<语言>.js，须在本文件之前加载。
 * 浏览器界面语言是中文（zh*）时用中文，其余用日语（与 manifest 的 default_locale 一致）。
 * 扩展页面和内容脚本里读 chrome.i18n.getUILanguage()；在普通网页或 Node 里退回 navigator.language。
 * 测试或截图时可在加载前设置 globalThis.KJR_LANG = 'ja' | 'zh' 强制指定。
 */
(function (root) {
  'use strict';
  const KJR = (root.KJR = root.KJR || {});

  function detect() {
    if (root.KJR_LANG) return root.KJR_LANG;
    let ui = '';
    try {
      if (root.chrome && chrome.i18n && chrome.i18n.getUILanguage) ui = chrome.i18n.getUILanguage();
    } catch (e) { /* 不在扩展环境里 */ }
    if (!ui && root.navigator && navigator.language) ui = navigator.language;
    return /^zh\b/i.test(ui || '') ? 'zh' : 'ja';
  }

  KJR.lang = detect();
  /** 当前语言的文案 */
  KJR.T = (KJR.LOCALES || {})[KJR.lang];
  if (!KJR.T) throw new Error('KyujinRadar: locale not loaded: ' + KJR.lang);

  if (typeof module === 'object' && module.exports) module.exports = KJR;
})(typeof globalThis !== 'undefined' ? globalThis : this);
