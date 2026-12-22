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
 * 用户手动选了语言时，加载前会先设好 globalThis.KJR_LANG = 'ja' | 'zh' | 'zh-TW' | 'en'
 * （内容脚本由 service-worker.js 设，计算器由 boot.js 设）；没有设或值无效时跟随浏览器。
 * 选择保存在 chrome.storage.local 的 kjrLang 里。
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
    if (KJR.langSetting !== 'auto') return KJR.langSetting;
    let ui = '';
    try {
      if (root.chrome && chrome.i18n && chrome.i18n.getUILanguage) ui = chrome.i18n.getUILanguage();
    } catch (e) { /* 不在扩展环境里 */ }
    if (!ui && root.navigator && navigator.language) ui = navigator.language;
    return pick(ui);
  }

  /** 可手动选择的语言，名称用各语言自己的写法 */
  KJR.LANG_NAMES = { ja: '日本語', en: 'English', 'zh-TW': '繁體中文（台灣）', zh: '简体中文' };
  /** 用户的选择：'auto'（跟随浏览器）或某个语言 */
  KJR.langSetting = Object.prototype.hasOwnProperty.call(HTML_LANG, root.KJR_LANG) ? root.KJR_LANG : 'auto';
  KJR.lang = detect();
  KJR.htmlLang = HTML_LANG[KJR.lang];
  /** 当前语言的文案 */
  KJR.T = (KJR.LOCALES || {})[KJR.lang];
  if (!KJR.T) throw new Error('KyujinRadar: locale not loaded: ' + KJR.lang);

  /** 把语言选项填进 <select>（扫描卡片和计算器共用） */
  KJR.fillLangSelect = function (sel) {
    const add = (value, text, lang) => {
      const o = document.createElement('option');
      o.value = value;
      o.textContent = text;
      if (lang) o.lang = lang;
      sel.appendChild(o);
    };
    add('auto', KJR.T.lang.auto);
    for (const k of Object.keys(KJR.LANG_NAMES)) add(k, KJR.LANG_NAMES[k], HTML_LANG[k]);
    sel.value = KJR.langSetting;
    sel.title = KJR.T.lang.label;
    sel.setAttribute('aria-label', KJR.T.lang.label);
  };

  if (typeof module === 'object' && module.exports) module.exports = KJR;
})(typeof globalThis !== 'undefined' ? globalThis : this);
