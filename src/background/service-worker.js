/**
 * KyujinRadar — 后台（MV3 service worker）
 * 只在用户点击图标 / 快捷键 / 右键菜单时，借助 activeTab 把扫描脚本注入当前标签页。
 * 不申请任何网站的常驻权限，不联网。
 */
'use strict';

const CONTENT_FILES = [
  'src/locales/zh.js',
  'src/locales/zh-TW.js',
  'src/locales/ja.js',
  'src/locales/en.js',
  'src/shared/i18n.js',
  'src/shared/normalize.js',
  'src/rules/rules.js',
  'src/core/engine.js',
  'src/core/extract.js',
  'src/content/dom-scan.js',
  'src/content/panel.js',
  'src/content/main.js',
];

const CALC_PAGE = 'src/calculator/calculator.html';

// 界面语言 → _locales 目录。用户没有手动选择时跟随浏览器（'auto'）
const LOCALE_DIRS = { ja: 'ja', en: 'en', 'zh-TW': 'zh_TW', zh: 'zh_CN' };

async function getLang() {
  const { kjrLang } = await chrome.storage.local.get('kjrLang');
  return LOCALE_DIRS[kjrLang] ? kjrLang : 'auto';
}

/** 取图标提示、右键菜单的文字。chrome.i18n 只认浏览器语言，手动选了语言时改读扩展包里对应的 messages.json */
async function message(key, subs = []) {
  const lang = await getLang();
  if (lang === 'auto') return chrome.i18n.getMessage(key, subs);
  const res = await fetch(chrome.runtime.getURL(`_locales/${LOCALE_DIRS[lang]}/messages.json`));
  const m = (await res.json())[key];
  return m.message.replace(/\$(\w+)\$/g, (_, name) => subs[+m.placeholders[name.toLowerCase()].content.slice(1) - 1]);
}

async function scanTab(tab) {
  if (!tab || tab.id == null) return;
  try {
    const lang = await getLang();
    const [probe] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => (globalThis.KJR && globalThis.KJR.run ? globalThis.KJR.langSetting : null),
    });
    if (!probe || probe.result !== lang) {
      // 第一次扫描，或语言选择变了：清掉旧的，设好语言再注入
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: (l) => {
          if (globalThis.KJR && globalThis.KJR.close) globalThis.KJR.close();
          delete globalThis.KJR;
          globalThis.KJR_LANG = l;
        },
        args: [lang],
      });
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: CONTENT_FILES });
    }
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => globalThis.KJR.run() });
  } catch (e) {
    // chrome:// 页面、Chrome 网上应用店、PDF 查看器等无法注入
    await chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: '#8c959f' });
    await chrome.action.setBadgeText({ tabId: tab.id, text: '×' });
    await chrome.action.setTitle({ tabId: tab.id, title: await message('cannotScan', [String(e && e.message ? e.message : e)]) });
  }
}

function openCalculator(params) {
  let url = chrome.runtime.getURL(CALC_PAGE);
  if (params) url += '#' + encodeURIComponent(JSON.stringify(params));
  chrome.tabs.create({ url });
}

chrome.action.onClicked.addListener((tab) => scanTab(tab));

chrome.runtime.onInstalled.addListener(async () => {
  const title = await message('openCalculator');
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: 'kjr-calc', title, contexts: ['action'] });
  });
});

// 在卡片或计算器里换了语言：右键菜单也跟着换
chrome.storage.onChanged.addListener(async (changes) => {
  if (changes.kjrLang) chrome.contextMenus.update('kjr-calc', { title: await message('openCalculator') });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'kjr-calc') openCalculator(null);
});

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (!msg || typeof msg !== 'object') return;
  const tabId = sender.tab && sender.tab.id;
  if (msg.type === 'kjr:openCalculator') openCalculator(msg.params || null);
  if (msg.type === 'kjr:setLang') {
    chrome.storage.local.set({ kjrLang: LOCALE_DIRS[msg.lang] ? msg.lang : 'auto' }).then(() => scanTab(sender.tab));
  }
  if (msg.type === 'kjr:counts' && tabId != null) {
    const c = msg.counts;
    if (!c) {
      chrome.action.setBadgeText({ tabId, text: '' });
      return;
    }
    const text = c.red ? String(c.red) : c.yellow ? String(c.yellow) : c.green ? '✓' : '0';
    const color = c.red ? '#cf222e' : c.yellow ? '#d4a72c' : '#1a7f37';
    chrome.action.setBadgeBackgroundColor({ tabId, color });
    chrome.action.setBadgeText({ tabId, text });
    message('countsTitle', [String(c.red), String(c.yellow), String(c.green)]).then((title) => chrome.action.setTitle({ tabId, title }));
  }
});
