/**
 * KyujinRadar — 计算器页面的加载入口
 * 文案在脚本加载时就选定，而保存的语言选择只能异步读取，所以先读语言，再按顺序加载其余脚本。
 */
(async function () {
  'use strict';
  const SCRIPTS = [
    '../locales/zh.js',
    '../locales/zh-TW.js',
    '../locales/ja.js',
    '../locales/en.js',
    '../shared/i18n.js',
    '../shared/normalize.js',
    'calc-core.js',
    'calculator.js',
  ];
  try {
    // 直接用浏览器打开这个 HTML（测试时）没有 chrome.storage，跟随浏览器语言
    if (globalThis.chrome && chrome.storage) globalThis.KJR_LANG = (await chrome.storage.local.get('kjrLang')).kjrLang;
  } catch (e) { /* 读不到就跟随浏览器 */ }
  for (const src of SCRIPTS) {
    const s = document.createElement('script');
    s.src = src;
    s.async = false; // 保持顺序执行
    document.body.appendChild(s);
  }
})();
