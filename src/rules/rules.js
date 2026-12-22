/**
 * KyujinRadar — 规则库
 *
 * 每条规则：
 *   id       唯一 ID
 *   level    默认等级：'red'（高危）| 'yellow'（需核实）| 'green'（加分）
 *   cat      分类（pay 薪资 / time 工时 / holiday 休假 / contract 雇佣 / culture 话术 / sales 营业 / place 地点 / benefit 福利）
 *   （标题 label 和说明 tip 写在 src/locales/<语言>.js 的 rules[id] 里；label 可以是函数，接收 match。
 *     说明只写用语的定义、页面写了什么、相关法规，不写建议，不推测企业情况）
 *   re       正则（引擎会自动加 g 标志）。匹配前文本已做全角→半角，所以数字一律写半角。
 *   judge    可选。(match) => null | { level?, label?, tip? }。返回 null 表示这次匹配作废。
 *
 * 约定：
 *   - 间隔一律用 [^。\n]{0,N}?，避免跨句、跨段落误匹配（引擎在块级元素之间插入 \n）。
 *   - 中文文案里关键词保留日文原文，方便对照求人票。
 *   - 依据见 docs/research-notes.md。
 */
(function (root) {
  'use strict';
  const KJR = (root.KJR = root.KJR || {});

  const NUM = '(\\d{1,3}(?:\\.\\d+)?)';
  const KAGETSU = '(?:ヶ月|ヵ月|か月|カ月|ケ月|箇月)';
  const NEG_AHEAD = '(?![^。\\n]{0,6}?(?:なし|無し|ありません|NG|一切ない))';
  const FIXED_OT = '(?:固定残業|みなし残業|見込み?残業|定額残業|固定時間外|みなし時間外)';

  const r = (src, flags) => new RegExp(src, flags || '');
  // 「月給」：后面可以跟标题的右括号（「＜月給＞」「【月給】」），金额可以在下一行
  const GEKKYU = '月給\\s*[>》】」\\])]?\\s*[:：]?\\s*';
  // 文案在 src/locales/<语言>.js 里：静态的按规则 ID 取（T.rules），带数值的由 X 里的函数生成
  const T = KJR.T;
  const X = T.ruleText;

  /** 固定残业时长的统一判定 */
  function judgeFixedOt(hoursStr, gap) {
    if (gap && /なし|無し|ありません|不要/.test(gap)) return null;
    const h = parseFloat(hoursStr);
    if (!(h > 0 && h < 200)) return null;
    if (h >= 45) {
      return {
        level: 'red',
        label: X.fixedOtOver45(h),
        tip: X.fixedOtOver45Tip(h),
      };
    }
    return {
      level: 'yellow',
      label: X.fixedOt(h),
      tip: X.fixedOtTip(h),
    };
  }

  /** 平均加班时长判定 */
  function judgeAvgOt(a, b) {
    const h = parseFloat(b || a);
    if (!(h >= 0 && h < 300)) return null;
    if (h >= 80) return { level: 'red', label: X.avgOt80(h), tip: X.avgOt80Tip };
    if (h >= 45) return { level: 'red', label: X.avgOt45(h), tip: X.avgOt45Tip(h) };
    if (h > 20) return { level: 'yellow', label: X.avgOt(h), tip: X.avgOtTip(h) };
    return { level: 'green', label: X.avgOt(h), tip: '' };
  }

  const RULES = [
    // ───────────── 薪资 / 加班费 ─────────────
    {
      id: 'fixed-ot-hours',
      family: 'fixed-ot-hours',
      level: 'yellow',
      cat: 'pay',
      re: r(FIXED_OT + '代?([^。\\n]{0,40}?)' + NUM + '\\s*(?:時間|h(?![a-z]))', 'i'),
      judge: (m) => judgeFixedOt(m[2], m[1]),
    },
    {
      id: 'fixed-ot-hours-rev',
      family: 'fixed-ot-hours',
      level: 'yellow',
      cat: 'pay',
      re: r(NUM + '\\s*時間分[^。\\n]{0,12}?(?:の)?(?:' + FIXED_OT + '|時間外手当|残業手当|残業代)'),
      judge: (m) => judgeFixedOt(m[1], ''),
    },
    {
      id: 'fixed-ot-none',
      level: 'green',
      cat: 'pay',
      re: r(FIXED_OT + '代?(?:制度)?(?:は|も)?(?:なし|無し|ありません)'),
    },
    {
      id: 'fixed-ot',
      suppressedBy: ['fixed-ot-hours', 'fixed-ot-hours-rev', 'fixed-ot-none'],
      level: 'yellow',
      cat: 'pay',
      re: r(FIXED_OT + '代?|みなし手当|固定時間外手当'),
    },
    {
      id: 'ot-extra-paid',
      level: 'green',
      cat: 'pay',
      re: r('(?:超過分|超過した?(?:時間|分)|超える(?:時間外労働|残業)?分?)[^。\\n]{0,15}?(?:は|も)?(?:別途|追加|法定どおり|全額)[^。\\n]{0,6}?支給'),
    },
    {
      id: 'ot-full-paid',
      level: 'green',
      cat: 'pay',
      re: r('残業代(?:は)?(?:全額|1分単位で?|別途)(?:で)?支給|残業代全額支給|残業手当(?:は)?全額支給'),
    },
    {
      id: 'ot-not-paid',
      level: 'red',
      cat: 'pay',
      re: r('(?<!固定|みなし|見込み?|定額)(?:超過分|残業代|時間外手当)(?:は|も)?(?:支給(?:なし|しない|しません|無し)|出ません|出ない|なし|無し)|(?<!固定|みなし|見込み?|定額)残業代(?:込み|込|を含む)|年俸[^。\\n]{0,25}?(?:残業|時間外)[^。\\n]{0,10}?(?:含む|込み?)'),
      judge: (m) => (/\d+\s*時間|固定|みなし|見込/.test(m[0]) ? null : {}),
    },
    {
      id: 'discretionary',
      level: 'yellow',
      cat: 'time',
      re: r('裁量労働制?|みなし労働時間制?|事業場外みなし|(?:専門|企画)業務型'),
    },
    {
      id: 'kanri-kantoku',
      level: 'yellow',
      cat: 'pay',
      re: r('管理監督者|名ばかり管理職'),
    },
    {
      id: 'kanri-no-ot',
      level: 'red',
      cat: 'pay',
      re: r('管理職(?:のため|につき|なので)[^。\\n]{0,10}?(?:残業代?|時間外手当)[^。\\n]{0,4}?(?:なし|無し|支給なし|対象外|出ない)'),
    },
    {
      id: 'full-commission',
      level: 'red',
      cat: 'pay',
      re: r('完全歩合(?:制)?|フルコミッション|フルコミ(?!ュ)'),
    },
    {
      id: 'commission',
      level: 'yellow',
      cat: 'pay',
      re: r('(?<!完全)歩合(?:給|制)?|出来高(?:給|制)?'),
    },
    {
      id: 'income-example',
      level: 'yellow',
      cat: 'pay',
      re: r('モデル年収|年収モデル|年収例|月収例|想定月収|平均月収|月収\\s*\\d+(?:\\.\\d+)?\\s*万円?(?:以上)?\\s*(?:も)?可|年収\\s*\\d{3,4}\\s*万円?(?:以上|超)?\\s*(?:も)?(?:可|多数|狙え)|年収\\s*1,?000\\s*万'),
    },
    {
      id: 'salary-range-man',
      level: 'yellow',
      cat: 'pay',
      re: r(GEKKYU + '(\\d+(?:\\.\\d+)?)\\s*万円?\\s*[〜~\\-ー－]\\s*(\\d+(?:\\.\\d+)?)\\s*万'),
      judge: (m) => rangeJudge(parseFloat(m[1]), parseFloat(m[2])),
    },
    {
      id: 'salary-range-yen',
      level: 'yellow',
      cat: 'pay',
      re: r(GEKKYU + '(\\d{2,3},\\d{3})\\s*円?\\s*[〜~\\-ー－]\\s*(\\d{2,3},\\d{3})\\s*円'),
      judge: (m) => rangeJudge(+m[1].replace(/,/g, ''), +m[2].replace(/,/g, '')),
    },
    {
      id: 'allowance-included',
      level: 'yellow',
      cat: 'pay',
      re: r('(?:諸|各種)手当(?:を)?(?:含む|込み?)|手当込み'),
    },
    {
      id: 'trial-diff',
      level: 'yellow',
      cat: 'contract',
      re: r('(?:試用|研修)期間(?:中)?([^。\\n]{0,30}?)(?:時給|日給|契約社員|アルバイト|パート|異なり|異なる|変更あり|減額|\\d{2,3},\\d{3}\\s*円|\\d{2}(?:\\.\\d)?\\s*万円)'),
      judge: (m) => (/同|変更なし|差異はありません|変動なし|待遇同一/.test(m[1]) ? null : {}),
    },
    {
      id: 'trial-same',
      level: 'green',
      cat: 'contract',
      re: r('(?:試用|研修)期間[^。\\n]{0,25}?(?:同条件|同待遇|待遇(?:に)?(?:変更|差異)(?:は)?(?:なし|ありません)|条件(?:に)?(?:変更|変動|差異)(?:は)?(?:なし|ありません)|差異はありません|待遇同一|同一待遇)'),
    },

    // ───────────── 雇佣形态 ─────────────
    {
      id: 'gyomu-itaku',
      level: 'red',
      cat: 'contract',
      re: r('業務委託(?:契約)?|個人事業主|請負契約|フリーランス契約'),
    },
    {
      id: 'haken',
      level: 'yellow',
      cat: 'contract',
      re: r('派遣(?:社員|労働者|就業|スタッフ)|紹介予定派遣'),
    },
    {
      id: 'fixed-term',
      level: 'yellow',
      cat: 'contract',
      re: r('契約社員|有期雇用|期間の定め(?:あり|有)|雇用期間(?:の定め)?(?:あり|有)|期間工'),
    },
    {
      id: 'seishain-touyo',
      level: 'yellow',
      cat: 'contract',
      re: r('正社員登用(?:制度|前提|実績)?(?:あり|有)?'),
    },
    {
      id: 'muki',
      level: 'green',
      cat: 'contract',
      re: r('無期雇用|期間の定め(?:なし|無し)'),
    },
    {
      id: 'shakai-hoken',
      level: 'green',
      cat: 'benefit',
      re: r('(?:各種)?社会保険完備|社保完備'),
    },
    {
      id: 'no-shakai-hoken',
      level: 'red',
      cat: 'benefit',
      re: r('社会保険[^。\\n]{0,4}?(?:なし|無し|未加入)'),
    },

    // ───────────── 工时 / 加班 ─────────────
    {
      id: 'ot-average',
      family: 'ot-average',
      level: 'yellow',
      cat: 'time',
      re: r('(?<!固定|みなし|見込み?|定額)(?:残業|時間外労働|時間外)(?!代|手当)(?:時間)?([^。\\n]{0,12}?)(?:月平均|月間平均|平均|月間|月)\\s*(?:約)?\\s*' + NUM + '(?:\\s*[~〜\\-ー]\\s*' + NUM + ')?\\s*(?:時間|h(?![a-z]))(?!分)', 'i'),
      judge: (m) => (/固定|みなし|見込|分/.test(m[1]) ? null : judgeAvgOt(m[2], m[3])),
    },
    {
      id: 'ot-average-rev',
      family: 'ot-average',
      level: 'yellow',
      cat: 'time',
      re: r('(?:月平均|月間平均|平均月間?)\\s*(?:の)?\\s*(?:残業|時間外労働)(?:時間)?\\s*[:：は]?\\s*(?:約)?' + NUM + '(?:\\s*[~〜\\-ー]\\s*' + NUM + ')?\\s*(?:時間|h(?![a-z]))', 'i'),
      judge: (m) => judgeAvgOt(m[1], m[2]),
    },
    {
      id: 'no-ot',
      level: 'green',
      cat: 'time',
      re: r('残業(?:は)?(?:ほぼ|ほとんど)?(?:なし|無し|ありません|ゼロ|0時間)|ノー残業'),
    },
    {
      id: 'special-clause-hours',
      level: 'yellow',
      cat: 'time',
      re: r('特別条項[^。\\n]{0,60}?(?:月|1' + KAGETSU + ')\\s*(\\d{2,3})\\s*時間'),
      judge: (m) => {
        const h = parseInt(m[1], 10);
        if (h >= 80) return { level: 'red', label: X.specialClause(h), tip: X.specialClauseTip };
        return { label: X.specialClause(h), tip: X.specialClauseTip };
      },
    },
    {
      id: 'special-clause',
      suppressedBy: ['special-clause-hours'],
      level: 'yellow',
      cat: 'time',
      re: r('特別条項'),
    },
    {
      id: 'henkei',
      level: 'yellow',
      cat: 'time',
      re: r('(?:1(?:ヶ月|か月|カ月|年)単位の)?変形労働時間制'),
    },
    {
      id: 'long-day',
      level: 'red',
      cat: 'time',
      re: r('実働\\s*' + NUM + '\\s*時間'),
      judge: (m) => (parseFloat(m[1]) > 8 ? { tip: X.longDayTip } : null),
    },

    // ───────────── 休假 ─────────────
    {
      id: 'annual-holidays',
      level: 'yellow',
      cat: 'holiday',
      re: r('(?:年間休日数?|年間休暇|年休|年間|(?<!年間)休日数?)\\s*[:：]?\\s*(?:約|合計)?\\s*(\\d{2,3})\\s*日'),
      judge: (m) => {
        const d = parseInt(m[1], 10);
        if (d < 60 || d > 200) return null;
        if (d < 105) return { level: 'red', label: X.holidaysLow(d), tip: X.holidaysLowTip };
        if (d < 120) return { level: 'yellow', label: X.holidays(d), tip: X.holidaysTip };
        return { level: 'green', label: X.holidays(d), tip: X.holidaysTip };
      },
    },
    {
      id: 'shukyu-futsuka',
      level: 'yellow',
      cat: 'holiday',
      re: r('(?<!完全)週休(?:2|二)日(?:制)?(?![^。\\n]{0,3}毎週)'),
    },
    {
      id: 'kanzen-shukyu',
      level: 'green',
      cat: 'holiday',
      re: r('完全週休(?:2|二)日(?:制)?|週休(?:2|二)日(?:制)?\\s*[:：]?\\s*毎週|完休2日|土日祝(?:日)?(?:休み|休)|休日(?:等)?\\s*[:：]?\\s*土日祝'),
    },
    {
      id: 'holiday-work',
      level: 'yellow',
      cat: 'holiday',
      re: r('(?:土曜|休日|祝日|日曜)(?:日)?出勤|隔週土曜|第\\d(?:・第\\d)*土曜(?:日)?出勤'),
    },
    {
      id: 'paid-leave-rate',
      level: 'yellow',
      cat: 'holiday',
      re: r('有給(?:休暇)?(?:の)?(?:消化|取得)率\\s*[:：]?\\s*(?:約)?' + NUM + '\\s*%'),
      judge: (m) => {
        const p = parseFloat(m[1]);
        return p >= 70
          ? { level: 'green', label: X.paidLeaveRate(p), tip: '' }
          : { level: 'yellow', label: X.paidLeaveRate(p), tip: '' };
      },
    },

    // ───────────── 话术 / 文化 ─────────────
    {
      id: 'vague-spirit',
      level: 'yellow',
      cat: 'culture',
      re: r('アットホーム|家族のような|社員は家族|家族的な(?:雰囲気|職場|会社)|夢を(?:叶え|追|持)|情熱|熱意|気合い?|根性|体育会系|やる気次第|頑張り次第|頑張った分|努力次第|やりがい|仕事も遊びも|少数精鋭|笑顔の絶えない'),
    },
    {
      id: 'young-staff',
      level: 'yellow',
      cat: 'culture',
      re: r('若手(?:社員)?(?:が|も)?(?:多数)?活躍|20代(?:・?30代)?(?:の(?:若手|社員))?(?:が|も)?(?:多数)?活躍|平均年齢\\s*2\\d(?:\\.\\d)?\\s*歳'),
    },
    {
      id: 'mass-hiring',
      level: 'yellow',
      cat: 'culture',
      re: r('大量(?:募集|採用)|積極採用(?:中)?|急募|通年採用|常時募集|大募集'),
    },
    {
      id: 'fast-promotion',
      level: 'yellow',
      cat: 'culture',
      re: r('(?:スピード|最短|半年|1年)(?:以内に|以内で|で)?[^。\\n]{0,6}?(?:昇格|昇進)|即(?:昇格|管理職)|幹部候補|店長候補'),
    },
    {
      id: 'turnover',
      level: 'yellow',
      cat: 'culture',
      re: r('離職率\\s*[:：は]?\\s*(?:約)?' + NUM + '\\s*%'),
      judge: (m) => {
        const p = parseFloat(m[1]);
        if (p <= 10) return { level: 'green', label: X.turnover(p), tip: '' };
        if (p >= 20) return { level: 'red', label: X.turnover(p), tip: '' };
        return { label: X.turnover(p), tip: '' };
      },
    },
    {
      id: 'retention',
      level: 'yellow',
      cat: 'culture',
      re: r('定着率\\s*[:：は]?\\s*(?:約)?' + NUM + '\\s*%'),
      judge: (m) => {
        const p = parseFloat(m[1]);
        return p >= 90
          ? { level: 'green', label: X.retention(p), tip: '' }
          : { label: X.retention(p), tip: '' };
      },
    },

    // ───────────── 营业方式 ─────────────
    {
      id: 'sales-hard',
      level: 'yellow',
      cat: 'sales',
      re: r('(?:ノルマ|飛び?込み(?:営業)?|テレアポ)' + NEG_AHEAD),
    },
    {
      id: 'sales-soft',
      level: 'green',
      cat: 'sales',
      re: r('(?:個人)?(?:ノルマ|飛び?込み(?:営業)?|テレアポ)[^。\\n]{0,6}?(?:なし|無し|ありません|NG|一切ない)'),
    },
    {
      id: 'penalty',
      level: 'red',
      cat: 'pay',
      re: r('罰金|違約金|ペナルティ|自腹|自爆営業'),
    },
    {
      id: 'self-cost',
      level: 'yellow',
      cat: 'pay',
      re: r('(?:交通費|制服(?:代)?|研修費)[^。\\n]{0,6}?(?:自己負担|自費|支給なし|なし)'),
    },
    {
      id: 'transport-paid',
      level: 'green',
      cat: 'benefit',
      re: r('交通費(?:全額|実費)(?:支給)?'),
    },

    // ───────────── 工作地点 / 岗位变更 ─────────────
    {
      id: 'transfer',
      level: 'yellow',
      cat: 'place',
      re: r('転勤(?:あり|有|の可能性)|全国転勤|全国への転勤|転勤当面なし'),
    },
    {
      id: 'no-transfer',
      level: 'green',
      cat: 'place',
      re: r('(?<!当面)転勤(?:なし|無し)'),
    },
    {
      id: 'change-scope-wide',
      level: 'yellow',
      cat: 'place',
      re: r('変更の範囲[)）】\\]]?\\s*[:：]?\\s*(?:会社の定める|当社の定める|会社が定める|全国|全ての|すべての)'),
    },
    {
      id: 'change-scope-none',
      level: 'green',
      cat: 'place',
      re: r('変更の範囲[)）】\\]]?\\s*[:：]?\\s*(?:なし|変更なし|無し)'),
    },

    // ───────────── 奖金 / 福利 ─────────────
    {
      id: 'bonus-uncertain',
      level: 'yellow',
      cat: 'pay',
      re: r('賞与[^。\\n]{0,8}?(?:業績による|業績に応じ|業績連動|業績により|なし|無し)|寸志'),
    },
    {
      id: 'bonus',
      level: 'green',
      cat: 'pay',
      re: r('賞与[^。\\n]{0,10}?(?:年\\s*(\\d)\\s*回(?:[^。\\n]{0,14}?(\\d(?:\\.\\d+)?)\\s*' + KAGETSU + '分?)?|(\\d(?:\\.\\d+)?)\\s*' + KAGETSU + '分?)'),
      judge: (m) => {
        const moStr = m[2] != null ? m[2] : m[3];
        if (moStr != null) {
          const mo = parseFloat(moStr);
          if (mo < 1) return { level: 'yellow', label: X.bonusMonths(mo), tip: '' };
          return { label: X.bonusMonths(mo), tip: X.bonusMonthsTip };
        }
        return { label: X.bonusTimes(m[1]), tip: '' };
      },
    },
    {
      id: 'no-raise',
      level: 'yellow',
      cat: 'pay',
      re: r('昇給(?:なし|無し)'),
    },
    {
      id: 'no-retirement',
      level: 'yellow',
      cat: 'benefit',
      re: r('退職金(?:制度)?(?:なし|無し)'),
    },
    {
      id: 'retirement',
      level: 'green',
      cat: 'benefit',
      re: r('退職金(?:制度)?(?:あり|有)|企業型DC|確定拠出年金'),
    },
    {
      id: 'remote-flex',
      level: 'green',
      cat: 'benefit',
      tip: '',
      re: r('フルリモート|リモートワーク(?:可|あり|OK)|在宅勤務(?:可|あり|OK|制度)|フレックス(?:タイム)?(?:制度?)?'),
    },
    {
      id: 'housing',
      level: 'green',
      cat: 'benefit',
      re: r('住宅手当|家賃補助|借り?上げ社宅|社宅(?:制度)?(?:あり|完備)'),
    },
  ];

  function rangeJudge(lo, hi) {
    if (!(lo > 0 && hi > lo)) return null;
    const ratio = hi / lo;
    if (ratio < 1.8) return null;
    return {
      label: X.salaryRange(ratio.toFixed(1)),
      tip: X.salaryRangeTip(ratio.toFixed(1)),
    };
  }

  /**
   * 页面级「缺失项」检查：只在页面看起来像求人票时运行。
   * 返回没有高亮位置的提示（range 为 null）。
   */
  const PAGE_CHECKS = [
    {
      id: 'missing-extra-paid',
      level: 'yellow',
      when: (has) => (has('fixed-ot') || has('fixed-ot-hours') || has('fixed-ot-hours-rev')) && !has('ot-extra-paid') && !has('ot-full-paid'),
    },
    {
      id: 'missing-fixed-ot-hours',
      level: 'yellow',
      when: (has) => has('fixed-ot') && !has('fixed-ot-hours') && !has('fixed-ot-hours-rev'),
    },
    {
      id: 'missing-holidays',
      level: 'yellow',
      when: (has) => !has('annual-holidays'),
    },
    {
      id: 'missing-ot-average',
      level: 'yellow',
      when: (has) => !has('ot-average') && !has('ot-average-rev') && !has('no-ot'),
    },
  ];

  /** 判断一段文本是不是求人票（命中至少 3 个字段名） */
  const POSTING_MARKERS = /給与|月給|時給|年収|勤務時間|就業時間|休日|仕事内容|仕事の内容|応募資格|雇用形態|勤務地|就業場所|福利厚生|待遇/g;

  // 把当前语言的标题和说明挂到规则上
  for (const rule of RULES.concat(PAGE_CHECKS)) {
    const t = T.rules[rule.id] || {};
    rule.label = t.label;
    rule.tip = t.tip || '';
  }

  KJR.RULES = RULES;
  KJR.PAGE_CHECKS = PAGE_CHECKS;
  KJR.POSTING_MARKERS = POSTING_MARKERS;
  KJR.LEVELS = ['red', 'yellow', 'green'];
  KJR.CATEGORIES = T.categories;

  if (typeof module === 'object' && module.exports) module.exports = KJR;
})(typeof globalThis !== 'undefined' ? globalThis : this);
