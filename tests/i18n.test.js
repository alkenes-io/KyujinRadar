// 日语界面：扫描卡片、规则、计算器提醒里不应残留中文（简体）文案
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const FILES = ['src/locales/zh.js', 'src/locales/ja.js', 'src/shared/i18n.js', 'src/shared/normalize.js', 'src/rules/rules.js', 'src/core/engine.js', 'src/core/extract.js', 'src/calculator/calc-core.js', 'src/content/panel.js'];

/** 在独立环境里按指定语言加载脚本（rules.js 等在加载时就按语言选好文案） */
function load(lang, uiLang) {
  const ctx = { console, navigator: { language: 'en-US' } };
  if (lang) ctx.KJR_LANG = lang;
  if (uiLang) ctx.chrome = { i18n: { getUILanguage: () => uiLang } };
  vm.createContext(ctx);
  for (const f of FILES) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  return ctx.KJR;
}

// 日语里不用的简体字（日语对应字形不同），出现即说明漏译
const ZH_ONLY = /[们这为说过时个费险资实际务无业确类达级劳动应须该补规发间计权约单页项显隐关闭扫额奖调换剩码钱离职资户线贷总选签状态]/;
const fixtures = fs.readdirSync(path.join(__dirname, 'fixtures')).filter((f) => f.endsWith('.txt')).map((f) => fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8'));
// 覆盖带数值判定的分支（红/黄/绿各一种）
const EXTRA = [
  '固定残業代7万円/45時間分を含む 固定残業代3万円/20時間分 月平均残業時間:90時間 残業月平均50時間 残業月平均30時間 残業月平均10時間',
  '年間休日96日 年間休日110日 年間休日125日 有給取得率80% 有給取得率40% 離職率5% 離職率15% 離職率30% 定着率95% 定着率80%',
  '特別条項 月80時間 特別条項 月60時間 賞与年2回 賞与 年4.5ヶ月分 賞与 0.5ヶ月分 月給20万円~60万円 月給200,000円~500,000円 実働9時間',
];

test('界面语言：中文浏览器用中文，其他一律日语', () => {
  assert.strictEqual(load(null, 'zh-CN').lang, 'zh');
  assert.strictEqual(load(null, 'zh-TW').lang, 'zh');
  assert.strictEqual(load(null, 'ja').lang, 'ja');
  assert.strictEqual(load(null, 'en-US').lang, 'ja');
  assert.strictEqual(load(null, 'ko').lang, 'ja');
});

test('日语界面：规则标题和说明没有中文', () => {
  const K = load('ja');
  const bad = [];
  const check = (where, s) => { if (s && ZH_ONLY.test(s)) bad.push(where + ': ' + s); };
  for (const r of K.RULES) {
    check(r.id, typeof r.label === 'function' ? r.label(['X']) : r.label);
    check(r.id, r.tip);
  }
  for (const c of K.PAGE_CHECKS) { check(c.id, c.label); check(c.id, c.tip); }
  for (const text of fixtures.concat(EXTRA)) {
    for (const g of K.analyze(text).groups) { check(g.ruleId, g.label); check(g.ruleId, g.tip); }
  }
  Object.values(K.CATEGORIES).forEach((v) => check('category', v));
  assert.deepStrictEqual(bad, []);
});

test('日语界面：三个等级用中性的日语', () => {
  const K = load('ja');
  assert.deepStrictEqual([K.panel.STR.red, K.panel.STR.yellow, K.panel.STR.green], ['重点確認', '要確認', '注目項目']);
  const strs = [];
  (function walk(o) { for (const v of Object.values(o)) typeof v === 'string' ? strs.push(v) : typeof v === 'function' ? strs.push(v(2, 3)) : walk(v); })(K.panel.STR);
  assert.deepStrictEqual(strs.filter((s) => ZH_ONLY.test(s) || /高危|排雷/.test(s)), []);
});

test('日语界面：计算器提醒没有中文', () => {
  const K = load('ja');
  const cases = [
    { monthly: 200000, fixedOtAmount: 60000, fixedOtHours: 45, actualOt: 90, holidays: 96, extraOtPaid: false, commuteMin: 90 },
    { monthly: 200000, fixedOtAmount: 30000, fixedOtHours: 30, actualOt: 50, minWage: 1100 },
    { monthly: 220000, fixedOtAmount: 30000, fixedOtHours: 20, actualOt: 10, minWage: 1050 },
  ];
  const texts = cases.flatMap((c) => K.computeOffer(c).warnings.map((w) => w.text));
  assert.ok(texts.length >= 8);
  assert.deepStrictEqual(texts.filter((t) => ZH_ONLY.test(t)), []);
});

test('中文界面不受影响', () => {
  const K = load('zh');
  assert.strictEqual(K.panel.STR.red, '高危');
  assert.ok(K.RULES.find((r) => r.id === 'fixed-ot-none').label === '无固定残业代');
});

test('各语言文件的键一致', () => {
  const K = load('ja');
  const keys = (o, pre = '') => Object.keys(o).flatMap((k) => (o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) ? keys(o[k], pre + k + '.') : [pre + k]));
  // fields 的 jp（求人票原词）只在中文界面显示，不要求日语有
  const norm = (o) => keys(o).filter((k) => !/^calc\.fields\.\w+\.jp$/.test(k)).sort();
  assert.deepStrictEqual(norm(K.LOCALES.ja), norm(K.LOCALES.zh));
});

test('36协定上限说明：正好45h只超年度上限，超过45h月、年都超，30h以下不提', () => {
  const tip = (lang, h) => load(lang).analyze(`固定残業代5万円/${h}時間分を含む`).groups.find((g) => g.ruleId.startsWith('fixed-ot-hours')).tip;
  assert.strictEqual(tip('ja', 45), '毎月45時間の場合、年540時間となり、36協定の原則的な上限（月45時間・年360時間）のうち年間の上限を超える計算です。');
  assert.match(tip('ja', 50), /年600時間.*月・年ともに超える/);
  assert.match(tip('ja', 40), /年480時間.*年間の上限を超える/);
  assert.doesNotMatch(tip('ja', 30), /36協定/);
  assert.match(tip('zh', 45), /540小时.*年度上限/);
  assert.match(tip('zh', 50), /月、年均超过/);
  // 计算器提醒用同一套判断
  const warn = (h) => load('ja').computeOffer({ fixedOtHours: h, fixedOtAmount: 90000, actualOt: h }).warnings.map((w) => w.text).join('\n');
  assert.doesNotMatch(warn(45), /月・年ともに/);
  assert.match(warn(50), /月・年ともに/);
});
