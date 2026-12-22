/**
 * KyujinRadar — 界面语言
 *
 * 文案在 src/locales/<语言>.js，须在本文件之前加载。
 * 按浏览器界面语言选择（见 pick）：
 *   en*                              → 英文
 *   zh-TW / zh-HK / zh-MO / zh-Hant* → 繁体中文（台湾）
 *   其他 zh*                         → 简体中文
 *   其余                             → 日语（与 manifest 的 default_locale 一致）
 * 扩展页面和内容脚本里读 chrome.i18n.getUILanguage()；在普通网页或 Node 里退回 navigator.language。
 * 测试或截图时可在加载前设置 globalThis.KJR_LANG = 'ja' | 'zh' | 'zh-TW' | 'en' 强制指定。
 */
(function (root) {
  'use strict';
  const KJR = (root.KJR = root.KJR || {});

  /** 界面语言 → HTML 的 lang 属性 */
  const HTML_LANG = { ja: 'ja', zh: 'zh-CN', 'zh-TW': 'zh-TW', en: 'en' };

  /** 浏览器语言代码 → 界面语言 */
  function pick(ui) {
    const s = String(ui || '').replace(/_/g, '-');
    if (/^en\b/i.test(s)) return 'en';
    if (/^zh\b/i.test(s)) return /-Hant\b/i.test(s) || (/-(?:TW|HK|MO)\b/i.test(s) && !/-Hans\b/i.test(s)) ? 'zh-TW' : 'zh';
    return 'ja';
  }

  function detect() {
    if (root.KJR_LANG) return root.KJR_LANG;
    let ui = '';
    try {
      if (root.chrome && chrome.i18n && chrome.i18n.getUILanguage) ui = chrome.i18n.getUILanguage();
    } catch (e) { /* 不在扩展环境里 */ }
    if (!ui && root.navigator && navigator.language) ui = navigator.language;
    return pick(ui);
  }

  KJR.lang = detect();
  KJR.htmlLang = HTML_LANG[KJR.lang];
  /** 当前语言的文案 */
  KJR.T = (KJR.LOCALES || {})[KJR.lang];
  if (!KJR.T) throw new Error('KyujinRadar: locale not loaded: ' + KJR.lang);

  if (typeof module === 'object' && module.exports) module.exports = KJR;
})(typeof globalThis !== 'undefined' ? globalThis : this);
