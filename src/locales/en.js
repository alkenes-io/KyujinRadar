/**
 * KyujinRadar — 界面文案：English
 * 由 src/shared/i18n.js 按浏览器语言选用。键名在各语言文件之间保持一致。
 * 求人票里的日文原词写在括号里，方便读者对照原文。
 */
(function (root) {
  'use strict';
  const KJR = (root.KJR = root.KJR || {});
  KJR.LOCALES = KJR.LOCALES || {};

  // 与36協定一般上限（月45小时、年360小时）比较：按每月 h 小时持续12个月计算
  const over36 = (h) => {
    const y = Math.round(h * 12 * 10) / 10;
    if (h > 45) return `${h} h every month adds up to ${y} h a year, which is over both the monthly and the yearly general limit for overtime under a 36 Agreement (36協定): 45 h a month and 360 h a year.`;
    if (h > 30) return `${h} h every month adds up to ${y} h a year, which is over the yearly part of the general limit for overtime under a 36 Agreement (36協定): 45 h a month and 360 h a year.`;
    return '';
  };

  KJR.LOCALES.en = {
    // ── 语言选择（扫描卡片和计算器）──
    lang: { label: 'Display language', auto: 'Same as browser' },

    // ── 扫描卡片（src/content/panel.js）──
    panel: {
      title: 'KyujinRadar',
      subtitle: 'Job Posting Checker',
      red: 'Review first',
      yellow: 'To check',
      green: 'Notable',
      unit: '',
      rescan: 'Scan again',
      calc: 'Calculate hourly wage',
      collapse: 'Collapse',
      expand: 'Expand',
      close: 'Close and clear highlights',
      hideMarks: 'Hide highlights',
      showMarks: 'Show highlights',
      scope: { selection: 'Scope: selected text', posting: 'Scope: job posting (auto-detected)', main: 'Scope: main content', body: 'Scope: whole page' },
      marks: (n) => `${n} highlight${n === 1 ? '' : 's'}`,
      notPosting: 'Common job posting fields (給与, 勤務地, 休日, etc.) were not found on this page.',
      empty: 'No matching items.',
      missingTag: 'Not found on this page',
      srcTag: 'Original',
      noteTag: 'Note',
      filterAll: 'Show all',
      filterOnly: (lv) => `Show only “${lv}”`,
      onPage: (i, n) => (n > 1 ? `${i} of ${n}` : ''),
      hint: 'Click an item to jump to the original text. To scan only part of a page, select the text first and then click the icon.',
    },

    // ── 规则标题与说明（src/rules/rules.js），按规则 ID ──
    rules: {
      'fixed-ot-hours': { label: 'Fixed overtime (固定残業), hours stated' },
      'fixed-ot-hours-rev': { label: 'Fixed overtime (固定残業), hours stated' },
      'fixed-ot-none': { label: 'No fixed overtime pay (固定残業代なし)', tip: 'Fixed overtime pay is not used. Overtime is paid according to the hours actually worked.' },
      'fixed-ot': { label: 'Fixed overtime pay (固定残業代 / みなし残業)', tip: 'The monthly salary includes fixed overtime pay. Guidelines under the Employment Security Act require postings to state (1) the base salary excluding fixed overtime pay, (2) the hours and amount of fixed overtime, and (3) that overtime beyond those hours is paid additionally.' },
      'ot-extra-paid': { label: 'Overtime beyond the fixed hours is paid', tip: 'The posting states that overtime beyond the fixed hours is paid separately.' },
      'ot-full-paid': { label: 'Overtime paid in full (残業代全額支給)', tip: 'Overtime is paid in full according to the hours actually worked.' },
      'ot-not-paid': { label: 'Overtime not paid separately / included in salary', tip: 'Labor Standards Act, Article 37: overtime must be paid at a premium of at least 25%, or at least 50% for hours beyond 60 a month.' },
      'discretionary': { label: 'Discretionary / deemed working hours (裁量労働制)', tip: 'An agreed number of hours is treated as worked, regardless of actual hours (Labor Standards Act, Articles 38-2 to 38-4). Premium pay for late-night and holiday work still applies.' },
      'kanri-kantoku': { label: 'Manager / supervisor status (管理監督者)', tip: 'Rules on working hours, breaks and days off do not apply to people in this status (Labor Standards Act, Article 41, item 2), but the late-night premium does. Whether someone falls under it depends on actual duties, authority and treatment, not on job title.' },
      'kanri-no-ot': { label: 'No overtime pay because of a managerial position', tip: 'The overtime pay exemption depends on whether the person is a manager or supervisor under Article 41, item 2 of the Labor Standards Act (管理監督者), not on job title.' },
      'full-commission': { label: 'Commission only, no fixed pay (完全歩合制)', tip: 'All income depends on results. Under an employment contract, Article 27 of the Labor Standards Act requires a certain guaranteed wage even for piece-rate pay. The Act does not apply to service contracts (業務委託).' },
      'commission': { label: 'Commission / incentive pay (歩合制)', tip: 'Part of the pay depends on results.' },
      'income-example': { label: 'Income examples (年収例 / モデル年収)', tip: '“年収例”, “モデル年収” and “〜も可” show what particular employees earn or what can be reached. They are not promised amounts.' },
      'salary-range-man': { label: 'Salary range' },
      'salary-range-yen': { label: 'Salary range' },
      'allowance-included': { label: 'Amount includes allowances (諸手当を含む)', tip: 'The monthly amount shown includes various allowances. The base salary (基本給) is a separate figure.' },
      'trial-diff': { label: 'Different terms during probation / training', tip: 'Employment type or pay during the probation period (試用期間) or training period (研修期間) differs from the terms afterwards.' },
      'trial-same': { label: 'Same terms during probation', tip: 'Terms during the probation period (試用期間) are the same as afterwards.' },
      'gyomu-itaku': { label: 'Service contract, not employment (業務委託)', tip: 'Service and contract-for-work agreements (業務委託 / 請負) are not employment contracts. In principle the Labor Standards Act and the Minimum Wage Act do not apply, and you enroll in National Health Insurance and the National Pension yourself.' },
      'haken': { label: 'Temporary agency work (派遣)', tip: 'The employer is the staffing agency and the workplace is a client company. In principle, an assignment to the same organizational unit is limited to 3 years (Worker Dispatching Act).' },
      'fixed-term': { label: 'Fixed-term employment (有期雇用 / 契約社員)', tip: 'An employment contract with an end date. Once fixed-term contracts with the same employer exceed 5 years in total, the worker can request conversion to a permanent contract (Labor Contracts Act, Article 18).' },
      'seishain-touyo': { label: 'Path to regular employment (正社員登用)', tip: 'A system for moving from another employment type to regular employee (正社員). Whether someone is converted depends on each company’s conditions.' },
      'muki': { label: 'Permanent employment (無期雇用)', tip: 'Employment with no end date.' },
      'shakai-hoken': { label: 'Full social insurance (社会保険完備)', tip: 'Covers health insurance, employees’ pension, employment insurance and workers’ accident compensation insurance.' },
      'no-shakai-hoken': { label: 'No social insurance', tip: 'Incorporated businesses are required to join health insurance and employees’ pension insurance.' },
      'ot-average': { label: 'Average monthly overtime' },
      'ot-average-rev': { label: 'Average monthly overtime' },
      'no-ot': { label: 'Little or no overtime (残業ほぼなし)', tip: 'The posting states that there is no or almost no overtime.' },
      'special-clause-hours': { label: '36 Agreement special clause (特別条項)' },
      'special-clause': { label: '36 Agreement special clause (特別条項)', tip: 'With a special clause, overtime may temporarily exceed 45 h a month. The caps are 720 h a year, under 100 h in any month, and an average of 80 h or less over any 2 to 6 months. 45 h can be exceeded in up to 6 months a year (Labor Standards Act, Article 36).' },
      'henkei': { label: 'Variable working hours (変形労働時間制)', tip: 'As long as the average over a set period is within 40 h a week, a particular day can exceed 8 h without counting as statutory overtime (Labor Standards Act, Articles 32-2, 32-4 and 32-5).' },
      'long-day': { label: 'More than 8 working hours a day (実働)' },
      'annual-holidays': { label: 'Annual days off (年間休日)' },
      'shukyu-futsuka': { label: '週休2日制 differs from 完全週休2日制', tip: '“週休2日制” means at least one week a month has two days off. Two days off every week is written as “完全週休2日制”.' },
      'kanzen-shukyu': { label: 'Two days off every week (完全週休2日制 / 土日祝)', tip: 'There are two days off every week.' },
      'holiday-work': { label: 'Work on days off / alternate Saturdays', tip: 'The posting mentions work on Saturdays or days off (休日出勤).' },
      'paid-leave-rate': { label: 'Paid leave usage rate' },
      'vague-spirit': { label: (m) => `Abstract wording: “${m[0]}”`, tip: 'Describes atmosphere or attitude and contains no specific working conditions.' },
      'young-staff': { label: 'Wording about staff age', tip: 'Describes the age of employees. It contains no data on length of service or turnover.' },
      'mass-hiring': { label: 'Large-scale / year-round hiring', tip: 'Indicates many openings, urgent hiring or year-round hiring.' },
      'fast-promotion': { label: 'Fast promotion / management candidate (幹部候補)', tip: 'Wording about the speed of promotion or about management candidates.' },
      'turnover': { label: 'Turnover rate (離職率)' },
      'retention': { label: 'Retention rate (定着率)' },
      'sales-hard': { label: (m) => `Sales style: “${m[0]}”`, tip: 'ノルマ: sales quota. 飛び込み: visiting prospects without an appointment. テレアポ: getting appointments by phone.' },
      'sales-soft': { label: 'No quotas / no walk-in sales', tip: 'The posting states that there are no individual quotas (ノルマ), walk-in sales (飛び込み) or phone sales (テレアポ).' },
      'penalty': { label: 'Fines / penalties / paying out of pocket', tip: 'Article 16 of the Labor Standards Act prohibits setting penalties or damages in advance. “自腹” and “自爆営業” refer to employees buying goods or services with their own money.' },
      'self-cost': { label: 'Costs paid by the employee', tip: 'The employee pays for items such as commuting, uniforms or training.' },
      'transport-paid': { label: 'Commuting costs paid in full (交通費全額)', tip: 'Actual commuting costs are paid in full.' },
      'transfer': { label: 'Relocation possible (転勤あり)', tip: 'The posting mentions transfers to other locations (including “当面なし”, none for the time being).' },
      'no-transfer': { label: 'No relocation (転勤なし)', tip: 'The posting states that there are no transfers to other locations.' },
      'change-scope-wide': { label: 'Scope of change: set by the company (変更の範囲)', tip: 'Since April 2024, postings must state how far duties and workplace may change (変更の範囲). Here the posting uses wording such as “会社の定める…”, meaning the scope is as set by the company.' },
      'change-scope-none': { label: 'Scope of change: none (変更の範囲：なし)', tip: 'The posting states “なし” (none) for changes to duties or workplace.' },
      'bonus-uncertain': { label: 'Bonus depends on results / 寸志', tip: 'Whether a bonus is paid, or how much, depends on business results, or it is a “寸志” (small token bonus). Bonuses are not required by law.' },
      'bonus': { label: 'Bonus (賞与)' },
      'no-raise': { label: 'No pay raises (昇給なし)', tip: 'There are no regular pay raises.' },
      'no-retirement': { label: 'No retirement allowance (退職金なし)', tip: 'There is no retirement allowance system.' },
      'retirement': { label: 'Retirement allowance (退職金あり)', tip: 'There is a retirement allowance or corporate pension system.' },
      'remote-flex': { label: (m) => `Flexible work: “${m[0]}”` },
      'housing': { label: 'Housing support (住宅手当 / 社宅)', tip: 'There is a housing allowance, rent subsidy or company housing.' },
      'missing-extra-paid': { label: 'No mention of pay beyond the fixed overtime', tip: 'The page mentions fixed overtime pay (固定残業代), but no statement was found that overtime beyond it is paid additionally (超過分別途支給). Guidelines under the Employment Security Act require this to be stated.' },
      'missing-fixed-ot-hours': { label: 'Fixed overtime hours not stated', tip: 'The page mentions fixed overtime pay (固定残業代), but the number of hours it covers was not found. Guidelines under the Employment Security Act require both the hours and the amount to be stated.' },
      'missing-holidays': { label: 'Annual days off not stated', tip: 'No “年間休日○日” (annual days off) was found on the page.' },
      'missing-ot-average': { label: 'Average monthly overtime not stated', tip: 'No “残業 月平均○時間” (average monthly overtime) was found on the page.' },
    },

    // 带数值的规则标题与说明
    ruleText: {
      fixedOtOver45: (h) => `Fixed overtime (固定残業) ${h} h (45 h or more)`,
      fixedOtOver45Tip: over36,
      fixedOt: (h) => `Fixed overtime (固定残業) ${h} h`,
      fixedOtTip: (h) => ('The monthly salary already includes overtime pay for a set number of hours (固定残業代). ' + over36(h)).trim(),
      avgOt80: (h) => `Average overtime ${h} h/month (80 h or more)`,
      avgOt45: (h) => `Average overtime ${h} h/month (45 h or more)`,
      avgOt: (h) => `Average overtime ${h} h/month`,
      avgOt80Tip: 'Under the Ministry of Health, Labour and Welfare’s criteria for recognizing overwork-related illness, overtime averaging more than 80 h a month over the 2 to 6 months before onset is considered strongly related to work.',
      avgOt45Tip: over36,
      avgOtTip: over36,
      specialClause: (h) => `Special clause (特別条項) cap: ${h} h/month`,
      specialClauseTip: 'Caps under a special clause: 720 h a year, under 100 h in any month, an average of 80 h or less over any 2 to 6 months, and more than 45 h in up to 6 months a year (Labor Standards Act, Article 36).',
      longDayTip: 'Statutory working hours are 8 h a day and 40 h a week (Labor Standards Act, Article 32). Anything beyond that is overtime.',
      holidaysLow: (d) => `Annual days off (年間休日) ${d} (under 105)`,
      holidays: (d) => `Annual days off (年間休日) ${d}`,
      holidaysLowTip: 'With statutory hours of 8 h a day and 40 h a week, the minimum is about 105 days off a year. Having all weekends and public holidays off comes to around 120.',
      holidaysTip: 'Having all weekends and public holidays off comes to around 120 days a year.',
      paidLeaveRate: (p) => `Paid leave usage rate (有給取得率) ${p}%`,
      turnover: (p) => `Turnover rate (離職率) ${p}%`,
      retention: (p) => `Retention rate (定着率) ${p}%`,
      bonusMonths: (mo) => `Bonus (賞与): ${mo} month${mo === 1 ? '' : 's'} of pay`,
      bonusMonthsTip: '“○ヶ月分” is usually based on the base salary (基本給). “前年度実績” means what was paid the previous year.',
      bonusTimes: (n) => `Bonus (賞与): ${+n === 1 ? 'once' : n + ' times'} a year`,
      salaryRange: (r) => `Salary range: top is ${r}× the bottom`,
      salaryRangeTip: (r) => `The upper end of the monthly salary is ${r} times the lower end.`,
    },

    categories: { pay: 'Pay', time: 'Hours', holiday: 'Days off', contract: 'Contract', culture: 'Wording', sales: 'Sales', place: 'Location', benefit: 'Benefits', page: 'Not stated' },

    // ── 计算器（src/calculator/）──
    calc: {
      page: {
        pageTitle: 'Hourly Wage Simulator: Compare Offers · KyujinRadar',
        h1: 'Hourly Wage Simulator: Compare Offers',
        sub: 'Calculates the hourly wage over all the time a job takes, including overtime, lunch breaks and commuting. Compare up to 3 offers.',
        add: '+ Add offer',
        reset: 'Reset all',
        howTitle: 'How it is calculated',
        fine: 'For comparison only. This is not pay or legal advice. Data is stored only in this browser.',
        bigLabel: 'Hourly wage on total time (incl. overtime, lunch, commute)',
        netPrefix: 'Take-home approx.',
        kv_annualGross: 'Annual income (gross)',
        kv_annualNet: 'Annual take-home (estimate)',
        kv_minWageHourly: 'Hourly wage, minimum-wage basis',
        kv_hourlyNominal: 'Hourly wage on scheduled hours',
        kv_hourlyActual: 'Hourly wage on hours worked',
        kv_annualBoundHours: 'Total time taken per year',
        kv_workdayFree: 'Free time on workdays',
        kv_weeklyFree: 'Average free time per week',
        kv_freeShare: 'Free time as share of waking hours',
        colName: 'Offer name',
        delCol: 'Remove this offer',
        daybar: 'How the 24 hours of a workday are spent',
      },
      // 「怎么算的」：固定文案，含 HTML
      howList: [
        '<li><b>Hourly wage on scheduled hours</b> = annual income ÷ contractual scheduled hours ((365 − annual days off) × scheduled hours per day).</li>',
        '<li><b>Hourly wage on hours worked</b> = annual income ÷ (days actually worked × scheduled hours per day + actual overtime). Paid leave is paid time off, so it does not count as working hours.</li>',
        '<li><b>Hourly wage on total time</b> = annual income ÷ (hours worked + lunch breaks + round-trip commute).</li>',
        '<li><b>Annual income</b> = monthly salary × 12 + pay for overtime beyond the fixed hours (×1.25 up to 60 h a month, ×1.5 beyond that, using “monthly salary − fixed overtime pay” as an approximation of the base salary) + bonus (base salary × months) + other income.</li>',
        '<li><b>Take-home</b> is a rough estimate using the take-home rate (social insurance, income tax and resident tax). The actual amount varies with income, family situation and the previous year’s income, which resident tax is based on.</li>',
        '<li><b>Free time</b> = 24 h − sleep − daily chores − time taken by work. On days off, only sleep and chores are subtracted.</li>',
        '<li><b>Hourly wage, minimum-wage basis</b> = (monthly salary − fixed overtime pay) ÷ average scheduled hours per month. The Ministry of Health, Labour and Welfare’s method also excludes commuting, family and similar allowances, which are not subtracted here. Under the Minimum Wage Act, wages must not be below the regional minimum wage. <a href="https://www.mhlw.go.jp/stf/newpage_75950.html" target="_blank" rel="noopener noreferrer">Regional minimum wages for fiscal 2026 (令和8年度, in Japanese)</a>.</li>',
      ].join('\n'),
      groups: { pay: 'Pay (給与)', work: 'Work (勤務)', life: 'Daily life' },
      // label：标题；jp：附在标题旁的求人票原词；unit：单位；hint：悬停说明
      fields: {
        monthly: { label: 'Monthly salary (gross)', jp: '月給', unit: '¥', hint: 'Monthly total including fixed overtime pay and fixed allowances' },
        fixedOtAmount: { label: 'of which fixed overtime pay', jp: '固定残業代', unit: '¥/mo' },
        fixedOtHours: { label: 'Fixed overtime hours', jp: '○時間分', unit: 'h/mo' },
        extraOtPaid: { label: 'Overtime beyond that is paid', jp: '超過分別途支給' },
        bonusMonths: { label: 'Bonus', jp: '賞与', unit: 'months', hint: 'Based on “monthly salary − fixed overtime pay”' },
        otherAnnual: { label: 'Other annual income', jp: '決算賞与等', unit: '¥/yr' },
        minWage: { label: 'Local minimum wage', jp: '最低賃金', unit: '¥/h', hint: 'Fiscal 2026 examples: Fukuoka 1,114, Tokyo 1,280, national weighted average 1,177' },
        holidays: { label: 'Annual days off', jp: '年間休日', unit: 'days' },
        paidLeaveUsed: { label: 'Paid leave taken', jp: '有給取得', unit: 'days/yr' },
        hoursPerDay: { label: 'Scheduled hours per day', jp: '所定労働時間', unit: 'h' },
        breakMinutes: { label: 'Lunch break', jp: '休憩', unit: 'min' },
        actualOt: { label: 'Actual average overtime', jp: '残業', unit: 'h/mo', hint: 'Average overtime hours per month' },
        commuteMin: { label: 'Commute (one way)', jp: '通勤', unit: 'min' },
        sleepHours: { label: 'Sleep', unit: 'h/day' },
        choresHours: { label: 'Meals, washing, housework', unit: 'h/day' },
        takeHomeRate: { label: 'Take-home rate (estimate)', jp: '手取り', unit: '×' },
      },
      dayParts: { sleep: 'Sleep', chores: 'Chores', work: 'Scheduled', overtime: 'Overtime', break: 'Lunch', commute: 'Commute', free: 'Free' },
      source: 'Filled in from a job posting (please check the highlighted fields): ',
      prefilled: 'filled in',
      perDay: ' / day',
      // 年收：四舍五入到千日元
      annual: (v) => '¥' + (Math.round(v / 1000) * 1000).toLocaleString('en-US'),
      over24: (h) => `The day adds up to more than 24 h (+${h}). Please check the values`,
      // 计算结果下方的提醒（src/calculator/calc-core.js）
      warn: {
        fixedUnderpaid: (rate, legal) => `Fixed overtime pay works out to about ¥${rate}/h; base hourly wage × 1.25 is about ¥${legal}/h (Labor Standards Act, Article 37: overtime premium of at least 25%).`,
        fixedOtOver45: (h) => `Fixed overtime ${h} h/month: ${over36(h)}`,
        actualOt80: (h) => `Actual overtime ${h} h/month: the Ministry of Health, Labour and Welfare’s criteria for recognizing overwork-related illness use an average of 80 h a month over the 2 to 6 months before onset.`,
        actualOt45: (h) => `Actual overtime ${h} h/month: ${over36(h)}`,
        unpaidOt: (h) => `About ${h} h of overtime a month is not counted in overtime pay.`,
        holidaysLow: (d) => `${d} annual days off: with statutory hours of 8 h a day and 40 h a week, the minimum is about 105.`,
        fixedOtUnused: 'Actual overtime is less than the fixed overtime hours. Fixed overtime pay is paid for the agreed hours.',
        littleFree: (h) => `Free time on workdays is about ${h} h a day.`,
        belowMinWage: (hourly, min) => `“Monthly salary − fixed overtime pay” works out to about ¥${hourly}/h, below the minimum wage entered (¥${min}). Under the Minimum Wage Act, wages must not be below the regional minimum wage.`,
        nearMinWage: (hourly, min) => `“Monthly salary − fixed overtime pay” works out to about ¥${hourly}/h, within 105% of the minimum wage (¥${min}). Commuting, family and similar allowances do not count toward the minimum wage.`,
      },
    },
  };

  if (typeof module === 'object' && module.exports) module.exports = KJR;
})(typeof globalThis !== 'undefined' ? globalThis : this);
