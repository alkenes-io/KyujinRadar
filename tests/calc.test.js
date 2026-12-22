'use strict';
const test = require('node:test');
const assert = require('node:assert');
// 单元测试按中文文案运行
globalThis.KJR_LANG = 'zh';
require('../src/locales/zh.js');
require('../src/shared/i18n.js');
require('../src/shared/normalize.js');
const KJR = require('../src/calculator/calc-core.js');

const near = (a, b, eps = 1) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);

test('基本算例：固定残业 30h、实际加班 40h', () => {
  const r = KJR.computeOffer({
    monthly: 300000, fixedOtAmount: 50000, fixedOtHours: 30, actualOt: 40,
    holidays: 120, paidLeaveUsed: 10, hoursPerDay: 8, breakMinutes: 60, commuteMin: 30,
    bonusMonths: 2, sleepHours: 7, choresHours: 2, takeHomeRate: 0.78,
  });
  assert.strictEqual(r.calendarWorkDays, 245);
  assert.strictEqual(r.workDays, 235);
  near(r.baseHourly, 250000 / (1960 / 12), 0.01);
  near(r.extraPayMonthly, 10 * 1.25 * r.baseHourly, 0.01); // 超出 10h
  near(r.annualGross, 3600000 + r.extraPayMonthly * 12 + 500000, 0.01);
  assert.strictEqual(r.annualWorkHours, 235 * 8 + 480);
  assert.strictEqual(r.annualBoundHours, 2360 + 235 * 2);
  near(r.hourlyReal, r.annualGross / 2830, 0.01);
  // 固定残业代单价 1667 円/h < 1.25 × 1531 → 警告
  assert.ok(r.warnings.some((w) => w.level === 'red' && w.text.includes('单价')));
});

test('超过 60h 的部分按 1.5 倍', () => {
  const r = KJR.computeOffer({ monthly: 240000, fixedOtAmount: 0, fixedOtHours: 0, actualOt: 70, holidays: 125, hoursPerDay: 8 });
  near(r.extraPayMonthly, r.baseHourly * (60 * 1.25 + 10 * 1.5), 0.01);
  assert.ok(r.warnings.some((w) => w.text.includes('月45小时')));
});

test('加班费不另付时记为未计加班费的时间', () => {
  const r = KJR.computeOffer({ monthly: 250000, fixedOtHours: 0, actualOt: 20, extraOtPaid: false });
  assert.strictEqual(r.extraPayMonthly, 0);
  assert.strictEqual(r.unpaidOtHours, 20);
  assert.ok(r.hourlyActual < r.hourlyNominal);
});

test('工作日 24 小时分配加起来不超过 24', () => {
  const r = KJR.computeOffer({});
  const sum = Object.values(r.day).reduce((a, b) => a + b, 0);
  near(sum, 24, 0.001);
  assert.ok(r.weeklyFree > 0);
});

test('非法输入回落到默认值', () => {
  const r = KJR.computeOffer({ monthly: 'abc', holidays: 999, paidLeaveUsed: -5 });
  assert.strictEqual(r.input.monthly, KJR.CALC_DEFAULTS.monthly);
  assert.strictEqual(r.input.holidays, 365);
  assert.strictEqual(r.input.paidLeaveUsed, 0);
  assert.ok(Number.isFinite(r.hourlyReal));
});

test('最低工资检查：低于为红，略高为黄', () => {
  const low = KJR.computeOffer({ monthly: 200000, fixedOtAmount: 30000, holidays: 105, hoursPerDay: 8, minWage: 1114 });
  assert.ok(low.minWageHourly < 1114);
  assert.ok(low.warnings.some((w) => w.level === 'red' && w.text.includes('最低工资')));
  const ok = KJR.computeOffer({ monthly: 300000, fixedOtAmount: 0, holidays: 120, minWage: 1114 });
  assert.ok(!ok.warnings.some((w) => w.text.includes('最低工资')));
});

