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

async function scanTab(tab) {
  if (!tab || tab.id == null) return;
  try {
    const [probe] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => !!(globalThis.KJR && globalThis.KJR.run),
    });
    if (!probe || !probe.result) {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: CONTENT_FILES });
    }
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => globalThis.KJR.run() });
  } catch (e) {
    // chrome:// 页面、Chrome 网上应用店、PDF 查看器等无法注入
    await chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: '#8c959f' });
    await chrome.action.setBadgeText({ tabId: tab.id, text: '×' });
    await chrome.action.setTitle({ tabId: tab.id, title: chrome.i18n.getMessage('cannotScan', [String(e && e.message ? e.message : e)]) });
  }
}

function openCalculator(params) {
  let url = chrome.runtime.getURL(CALC_PAGE);
  if (params) url += '#' + encodeURIComponent(JSON.stringify(params));
  chrome.tabs.create({ url });
}

chrome.action.onClicked.addListener((tab) => scanTab(tab));

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: 'kjr-calc', title: chrome.i18n.getMessage('openCalculator'), contexts: ['action'] });
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'kjr-calc') openCalculator(null);
});

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (!msg || typeof msg !== 'object') return;
  const tabId = sender.tab && sender.tab.id;
  if (msg.type === 'kjr:openCalculator') openCalculator(msg.params || null);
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
    chrome.action.setTitle({ tabId, title: chrome.i18n.getMessage('countsTitle', [String(c.red), String(c.yellow), String(c.green)]) });
  }
});
