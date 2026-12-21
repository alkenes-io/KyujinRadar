/**
 * KyujinRadar — Offer 真实时薪与自由时间：计算核心（纯函数，可在 Node 里测试）
 *
 * 思路：把「名义上的月薪」摊到你真正交出去的时间上。
 *   名义时薪   = 年收 ÷ 所定劳动时间（合同上的工时）
 *   实际时薪   = 年收 ÷ (所定 + 实际加班)
 *   真实时薪   = 年收 ÷ (所定 + 加班 + 午休 + 通勤)   ← 你为这份工作被占用的全部时间
 *   到手真实时薪 = 到手年收（粗估）÷ 同上
 * 再用 24 小时减去睡眠、生活杂务和上述时间，得到工作日 / 全年的自由时间。
 */
(function (root) {
  'use strict';
  const KJR = (root.KJR = root.KJR || {});
  // L(中文, 日语)：按界面语言二选一；没加载 i18n.js 时（Node 测试）用中文
  const L = KJR.L || ((zh) => zh);

  const DEFAULTS = {
    name: 'Offer',
    monthly: 250000, // 月薪（额面，含固定残业代和各种定额手当）
    fixedOtAmount: 0, // 其中固定残业代（円/月）
    fixedOtHours: 0, // 固定残业对应时长（h/月）
    bonusMonths: 0, // 奖金月数（按「月薪 − 固定残业代」近似基本給计算）
    otherAnnual: 0, // 其他年收（决算奖金、住宅手当以外的一次性收入等）
    holidays: 120, // 年间休日
    paidLeaveUsed: 10, // 实际会用掉的有给天数
    hoursPerDay: 8, // 每日所定劳动时间
    breakMinutes: 60, // 午休（无薪但被占用）
    actualOt: 20, // 实际月均加班（h）
    extraOtPaid: true, // 超出固定残业的部分是否另付
    commuteMin: 30, // 单程通勤（分钟）
    sleepHours: 7,
    choresHours: 2, // 吃饭洗漱家务等每天必需的时间
    takeHomeRate: 0.78, // 到手率（社保+税的粗估，年收 300–600 万一般在 0.75–0.8）
    minWage: 1177, // 所在都道府县最低工资（円/h）。默认是令和8年度全国加权平均，请改成你所在地的
  };

  const num = (v, d) => {
    const n = typeof v === 'number' ? v : parseFloat(v);
    return Number.isFinite(n) ? n : d;
  };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  /**
   * @param {Partial<typeof DEFAULTS>} input
   */
  function compute(input) {
    const p = Object.assign({}, DEFAULTS);
    for (const k of Object.keys(DEFAULTS)) {
      if (input && input[k] !== undefined && input[k] !== '' && input[k] !== null) {
        p[k] = typeof DEFAULTS[k] === 'number' ? num(input[k], DEFAULTS[k]) : typeof DEFAULTS[k] === 'boolean' ? !!input[k] : input[k];
      }
    }
    p.holidays = clamp(p.holidays, 0, 365);
    p.hoursPerDay = clamp(p.hoursPerDay, 0.5, 24);
    p.paidLeaveUsed = clamp(p.paidLeaveUsed, 0, 365 - p.holidays);
    p.actualOt = Math.max(0, p.actualOt);

    const calendarWorkDays = 365 - p.holidays; // 合同上的出勤日（有给也算带薪出勤）
    const workDays = Math.max(0, calendarWorkDays - p.paidLeaveUsed); // 实际到岗天数
    const schedAnnual = calendarWorkDays * p.hoursPerDay;
    const monthlySched = schedAnnual / 12; // 月平均所定劳动时间（加班费的计算基数）
    const base = Math.max(0, p.monthly - p.fixedOtAmount); // 近似基本給
    const baseHourly = monthlySched > 0 ? base / monthlySched : 0;

    // 固定残业代单价是否低于法定（1.25 倍）
    const legalOtRate = baseHourly * 1.25;
    const fixedRate = p.fixedOtHours > 0 ? p.fixedOtAmount / p.fixedOtHours : null;
    const fixedUnderpaid = fixedRate != null && p.fixedOtAmount > 0 && fixedRate < legalOtRate * 0.98;

    // 超出固定残业的加班费：月 60 小时以内 1.25 倍，超过部分 1.5 倍
    const extraHours = Math.max(0, p.actualOt - p.fixedOtHours);
    const over60 = Math.min(extraHours, Math.max(0, p.actualOt - 60));
    const under60 = extraHours - over60;
    const extraPayMonthly = p.extraOtPaid ? baseHourly * (1.25 * under60 + 1.5 * over60) : 0;
    const unpaidOtHours = p.extraOtPaid ? 0 : extraHours;

    const bonus = base * p.bonusMonths;
    const annualGross = p.monthly * 12 + extraPayMonthly * 12 + bonus + p.otherAnnual;
    const annualNet = annualGross * p.takeHomeRate;

    const annualOtHours = p.actualOt * 12;
    const annualWorkHours = workDays * p.hoursPerDay + annualOtHours;
    const commuteDaily = (p.commuteMin * 2) / 60;
    const breakH = p.breakMinutes / 60;
    const annualBoundHours = annualWorkHours + workDays * (breakH + commuteDaily);

    const dailyOt = workDays > 0 ? annualOtHours / workDays : 0;
    const workdayBound = p.hoursPerDay + breakH + commuteDaily + dailyOt;
    const workdayFree = Math.max(0, 24 - p.sleepHours - p.choresHours - workdayBound);
    const offDays = 365 - workDays;
    const offdayFree = Math.max(0, 24 - p.sleepHours - p.choresHours);
    const annualFree = workdayFree * workDays + offdayFree * offDays;
    const awakeAnnual = 365 * (24 - p.sleepHours);

    const div = (a, b) => (b > 0 ? a / b : 0);
    const r = {
      input: p,
      workDays,
      calendarWorkDays,
      base,
      baseHourly,
      legalOtRate,
      fixedRate,
      extraHours,
      extraPayMonthly,
      unpaidOtHours,
      bonus,
      annualGross,
      annualNet,
      monthlyAvgGross: annualGross / 12,
      schedAnnual,
      annualWorkHours,
      annualBoundHours,
      hourlyNominal: div(annualGross, schedAnnual),
      hourlyActual: div(annualGross, annualWorkHours),
      hourlyReal: div(annualGross, annualBoundHours),
      hourlyRealNet: div(annualNet, annualBoundHours),
      minWageHourly: baseHourly,
      day: {
        sleep: p.sleepHours,
        chores: p.choresHours,
        work: p.hoursPerDay,
        overtime: dailyOt,
        break: breakH,
        commute: commuteDaily,
        free: workdayFree,
      },
      workdayFree,
      offdayFree,
      annualFree,
      weeklyFree: annualFree / (365 / 7),
      freeShare: div(annualFree, awakeAnnual),
      warnings: [],
    };

    if (fixedUnderpaid) r.warnings.push({ level: 'red', text: L(`固定残业代单价约 ${Math.round(fixedRate)} 円/h；基本給时薪 × 1.25 ≈ ${Math.round(legalOtRate)} 円/h（劳基法第37条：时间外劳动割增25%以上）。`, `固定残業代の時間単価は約 ${Math.round(fixedRate)} 円/h、基本給の時給 × 1.25 は約 ${Math.round(legalOtRate)} 円/h です（労働基準法第37条：時間外労働の割増率は25%以上）。`) });
    if (p.fixedOtHours >= 45) r.warnings.push({ level: 'red', text: L(`固定残业 ${p.fixedOtHours}h/月，超过36协定的一般上限（月45h）。`, `固定残業 ${p.fixedOtHours}h/月：36協定の原則的な上限（月45h）を超えています。`) });
    if (p.actualOt >= 80) r.warnings.push({ level: 'red', text: L(`实际加班 ${p.actualOt}h/月。厚労省过劳工伤认定基准：发病前2–6个月平均每月80h。`, `実際の残業 ${p.actualOt}h/月：厚生労働省の過労死等の労災認定基準は、発症前2〜6か月の平均で月80hです。`) });
    else if (p.actualOt >= 45) r.warnings.push({ level: 'red', text: L(`实际加班 ${p.actualOt}h/月，超过36协定的一般上限（月45h）。`, `実際の残業 ${p.actualOt}h/月：36協定の原則的な上限（月45h）を超えています。`) });
    if (unpaidOtHours > 0) r.warnings.push({ level: 'red', text: L(`每月约 ${round1(unpaidOtHours)}h 加班未计加班费。`, `毎月約 ${round1(unpaidOtHours)}h の残業が残業代の計算に含まれていません。`) });
    if (p.holidays < 105) r.warnings.push({ level: 'red', text: L(`年间休日 ${p.holidays} 天。每天8小时、每周40小时的法定工时下，年间休日约105天为下限。`, `年間休日 ${p.holidays} 日：1日8時間・週40時間の法定労働時間の場合、年間休日は約105日が下限です。`) });
    if (p.fixedOtHours > 0 && p.actualOt < p.fixedOtHours) r.warnings.push({ level: 'green', text: L(`实际加班少于固定残业时长；固定残业代按约定时长支付。`, `実際の残業は固定残業時間より少なく、固定残業代は定められた時間分が支給されます。`) });
    if (workdayFree < 2) r.warnings.push({ level: 'yellow', text: L(`工作日每天自由时间约 ${round1(workdayFree)} 小时。`, `勤務日の自由時間は1日約 ${round1(workdayFree)} 時間です。`) });
    // 最低工资检查（厚労省的方法：月给 − 加班费等除外项）÷ 月平均所定劳动时间。
    // 这里把「月薪 − 固定残业代」当作可算入部分；通勤手当、家属手当等本应除外，所以结果偏宽松。
    if (p.minWage > 0 && base > 0) {
      if (baseHourly < p.minWage) {
        r.warnings.push({ level: 'red', text: L(`「月薪 − 固定残业代」折算时薪约 ${Math.round(baseHourly)} 円，低于填写的最低工资 ${p.minWage} 円（最低賃金法规定工资不得低于地区最低工资）。`, `「月給 − 固定残業代」の時給換算は約 ${Math.round(baseHourly)} 円で、入力した最低賃金 ${p.minWage} 円を下回っています（最低賃金法により、賃金は地域別最低賃金以上とする必要があります）。`) });
      } else if (baseHourly < p.minWage * 1.05) {
        r.warnings.push({ level: 'yellow', text: L(`「月薪 − 固定残业代」折算时薪约 ${Math.round(baseHourly)} 円，在最低工资 ${p.minWage} 円的105%以内。计算最低工资时，通勤手当、家属手当等不计入。`, `「月給 − 固定残業代」の時給換算は約 ${Math.round(baseHourly)} 円で、最低賃金 ${p.minWage} 円の105%以内です。最低賃金の計算では、通勤手当・家族手当などは算入されません。`) });
      }
    }
    return r;
  }

  function round1(v) {
    return Math.round(v * 10) / 10;
  }

  KJR.CALC_DEFAULTS = DEFAULTS;
  KJR.computeOffer = compute;
  if (typeof module === 'object' && module.exports) module.exports = KJR;
})(typeof globalThis !== 'undefined' ? globalThis : this);
