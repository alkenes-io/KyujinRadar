// 运行：node --test tests/
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

// 单元测试按中文文案运行
globalThis.KJR_LANG = 'zh';
require('../src/locales/zh.js');
require('../src/shared/i18n.js');
require('../src/shared/normalize.js');
require('../src/rules/rules.js');
require('../src/core/engine.js');
const KJR = require('../src/core/extract.js');

const fx = (name) => fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8');
const levelOf = (res, ruleId) => res.groups.filter((g) => g.ruleId === ruleId).map((g) => g.level);
const has = (res, ruleId) => res.groups.some((g) => g.ruleId === ruleId);

test('normalizeWidth 保持长度不变', () => {
  const s = '固定残業代４５時間分（９：００～１８：００）　２０％';
  const n = KJR.normalizeWidth(s);
  assert.strictEqual(n.length, s.length);
  assert.strictEqual(n, '固定残業代45時間分(9:00~18:00) 20%');
});

test('parseYen 识别日文金额写法', () => {
  assert.strictEqual(KJR.parseYen('3万1300'), 31300);
  assert.strictEqual(KJR.parseYen('32,200'), 32200);
  assert.strictEqual(KJR.parseYen('25.5万'), 255000);
  assert.strictEqual(KJR.parseYen('２０，０００'), 20000);
});

test('固定残業：≥45h 为红，<45h 为黄，并能从数字在前的写法中识别', () => {
  const red = KJR.analyze('給与 月給30万円（固定残業代7万円/45時間分を含む）');
  assert.deepStrictEqual(levelOf(red, 'fixed-ot-hours'), ['red']);
  const y = KJR.analyze('月給26万円~ ※上記金額には、20時間分の固定残業代を含む');
  assert.deepStrictEqual(levelOf(y, 'fixed-ot-hours-rev'), ['yellow']);
  // 泛泛的「含固定残业代」被具体条目压掉
  assert.ok(!has(y, 'fixed-ot'));
});

test('「固定残業代(…/月20時間分)」不会被误判为月均加班', () => {
  const r = KJR.analyze('月給：242,060円〜 ※固定残業代(32,200円〜/月20時間分)を含む');
  assert.ok(!has(r, 'ot-average'));
});

test('月均加班分级', () => {
  assert.deepStrictEqual(levelOf(KJR.analyze('残業月平均10時間'), 'ot-average'), ['green']);
  assert.deepStrictEqual(levelOf(KJR.analyze('残業:月30時間程度'), 'ot-average'), ['yellow']);
  assert.deepStrictEqual(levelOf(KJR.analyze('月平均残業時間:50時間'), 'ot-average-rev'), ['red']);
  assert.deepStrictEqual(levelOf(KJR.analyze('月平均残業時間:10~20時間'), 'ot-average-rev'), ['green']);
});

test('年間休日分级', () => {
  assert.deepStrictEqual(levelOf(KJR.analyze('年間休日96日'), 'annual-holidays'), ['red']);
  assert.deepStrictEqual(levelOf(KJR.analyze('年間休日105日'), 'annual-holidays'), ['yellow']);
  assert.deepStrictEqual(levelOf(KJR.analyze('年休126日'), 'annual-holidays'), ['green']);
  assert.deepStrictEqual(levelOf(KJR.analyze('年間休日数　１２２日'), 'annual-holidays'), ['green']);
  // 有给天数不会被当成年间休日
  assert.ok(!has(KJR.analyze('有給休暇 年間10日'), 'annual-holidays'));
});

test('週休2日制 vs 完全週休2日制', () => {
  const a = KJR.analyze('休日 週休2日制（日・隔週土）');
  assert.ok(has(a, 'shukyu-futsuka'));
  const b = KJR.analyze('休日 完全週休二日制（土日祝）');
  assert.ok(!has(b, 'shukyu-futsuka'));
  assert.ok(has(b, 'kanzen-shukyu'));
  // Hello Work 的「週休２日制：毎週」是每周双休
  const c = KJR.analyze('週休２日制：毎週');
  assert.ok(!has(c, 'shukyu-futsuka'));
  assert.ok(has(c, 'kanzen-shukyu'));
});

test('否定写法不误报：飛び込み営業一切なし / ノルマなし', () => {
  const r = KJR.analyze('飛び込み営業一切なし！ノルマはありません。テレアポ・飛び込みなし');
  assert.ok(!has(r, 'sales-hard'));
  assert.ok(has(r, 'sales-soft'));
});

test('固定残業代なし 不被当成加班费不付', () => {
  const r = KJR.analyze('固定残業代なし、残業代は全額支給');
  assert.ok(!has(r, 'ot-not-paid'));
  assert.ok(has(r, 'fixed-ot-none'));
});

test('试用期：不同待遇为黄，同待遇为绿', () => {
  assert.ok(has(KJR.analyze('試用期間6ヶ月（契約社員として雇用、月給20万円）'), 'trial-diff'));
  const s = KJR.analyze('試用期間3ヵ月(同待遇)');
  assert.ok(has(s, 'trial-same'));
  assert.ok(!has(s, 'trial-diff'));
});

test('上下文截取：前后约18字，换行变成「／」', () => {
  const hits = KJR.findHits('給与\n月給25万円 ※固定残業代(3万円/45時間分)を含む\n超過分は別途支給');
  const h = hits.find((x) => x.ruleId === 'fixed-ot-hours');
  assert.ok(h.context.before.includes('／'));
  assert.ok(h.context.match.startsWith('固定残業代'));
  assert.ok(h.context.after.length <= 20);
});

test('样例：高危页面', () => {
  const r = KJR.analyze(fx('risky-corporate.txt'));
  for (const id of ['gyomu-itaku', 'full-commission', 'ot-not-paid', 'long-day', 'penalty']) {
    assert.deepStrictEqual(levelOf(r, id), ['red'], id);
  }
  assert.ok(r.counts.red >= 6);
});

test('样例：白色企业页面没有红/黄', () => {
  const r = KJR.analyze(fx('clean-whitecorp.txt'));
  assert.strictEqual(r.counts.red, 0);
  assert.strictEqual(r.counts.yellow, 0);
  assert.ok(r.counts.green >= 10);
});

test('样例：缺失项检查', () => {
  const r = KJR.analyze(fx('doda-style.txt'));
  assert.ok(has(r, 'missing-ot-average'));
  assert.ok(!has(r, 'missing-extra-paid'));
  const notPosting = KJR.analyze('今日はいい天気です。固定残業代について解説します。');
  assert.strictEqual(notPosting.missing.length, 0);
});

test('提取器：mynavi / Hello Work / doda', () => {
  const a = KJR.extractOffer(fx('mynavi-style.txt'));
  assert.deepStrictEqual(
    { m: a.monthly, h: a.fixedOtHours, amt: a.fixedOtAmount, hol: a.holidays, ot: a.actualOt, b: a.bonusMonths, d: a.hoursPerDay },
    { m: 242060, h: 20, amt: 32200, hol: 120, ot: 10, b: 4.5, d: 8 }
  );
  const hw = KJR.extractOffer(fx('hellowork-style.txt'));
  assert.strictEqual(hw.monthly, 210000);
  assert.strictEqual(hw.holidays, 122);
  const d = KJR.extractOffer(fx('doda-style.txt'));
  assert.strictEqual(d.fixedOtAmount, 70000);
  assert.strictEqual(d.hoursPerDay, 9);
});

test('所有规则的正则都能编译，且 id 唯一', () => {
  const ids = new Set();
  for (const r of KJR.RULES) {
    assert.ok(r.re instanceof RegExp, r.id);
    assert.ok(!ids.has(r.id), 'dup ' + r.id);
    ids.add(r.id);
    assert.ok(['red', 'yellow', 'green'].includes(r.level), r.id);
  }
});


test('薪资区间：「＜月給＞」单独一行、金额在下一行也能识别', () => {
  assert.deepStrictEqual(levelOf(KJR.analyze('＜月給＞\n200,000円〜500,000円'), 'salary-range-yen'), ['yellow']);
  assert.deepStrictEqual(levelOf(KJR.analyze('【月給】\n20万円〜40万円'), 'salary-range-man'), ['yellow']);
  // 幅度不到 1.8 倍不标
  assert.ok(!has(KJR.analyze('＜月給＞\n301,000円〜418,000円'), 'salary-range-yen'));
  assert.strictEqual(KJR.extractOffer('＜月給＞\n301,000円〜418,000円').monthly, 301000);
});
