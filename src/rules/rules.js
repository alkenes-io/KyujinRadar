/**
 * KyujinRadar — 规则库
 *
 * 每条规则：
 *   id       唯一 ID
 *   level    默认等级：'red'（高危）| 'yellow'（需核实）| 'green'（加分）
 *   cat      分类（pay 薪资 / time 工时 / holiday 休假 / contract 雇佣 / culture 话术 / sales 营业 / place 地点 / benefit 福利）
 *   label    列表里显示的短标题（可以是函数，接收 match）
 *   tip      客观说明：用语的定义、页面写了什么、相关法规。不写建议，不推测企业情况
 *   re       正则（引擎会自动加 g 标志）。匹配前文本已做全角→半角，所以数字一律写半角。
 *   judge    可选。(match) => null | { level?, label?, tip? }。返回 null 表示这次匹配作废。
 *
 * 约定：
 *   - 间隔一律用 [^。\n]{0,N}?，避免跨句、跨段落误匹配（引擎在块级元素之间插入 \n）。
 *   - 文案用中文，关键词保留日文原文，方便对照求人票。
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

  /** 固定残业时长的统一判定 */
  function judgeFixedOt(hoursStr, gap) {
    if (gap && /なし|無し|ありません|不要/.test(gap)) return null;
    const h = parseFloat(hoursStr);
    if (!(h > 0 && h < 200)) return null;
    if (h >= 45) {
      return {
        level: 'red',
        label: `固定残業 ${h}h（≥45h）`,
        tip: '固定残业时长超过36协定的一般上限（月45小时、年360小时）。',
      };
    }
    return {
      level: 'yellow',
      label: `固定残業 ${h}h`,
      tip: '月薪中包含按固定时长预先支付的加班费（固定残業代）。',
    };
  }

  /** 平均加班时长判定 */
  function judgeAvgOt(a, b) {
    const h = parseFloat(b || a);
    if (!(h >= 0 && h < 300)) return null;
    if (h >= 80) return { level: 'red', label: `月均加班 ${h}h（≥80h）`, tip: '厚労省的过劳工伤认定基准：发病前2–6个月平均每月时间外劳动超过80小时，被认为与工作关联性强。' };
    if (h >= 45) return { level: 'red', label: `月均加班 ${h}h（≥45h）`, tip: '超过36协定的一般上限（月45小时、年360小时）。' };
    if (h > 20) return { level: 'yellow', label: `月均加班 ${h}h`, tip: '' };
    return { level: 'green', label: `月均加班 ${h}h`, tip: '' };
  }

  const RULES = [
    // ───────────── 薪资 / 加班费 ─────────────
    {
      id: 'fixed-ot-hours',
      family: 'fixed-ot-hours',
      level: 'yellow',
      cat: 'pay',
      label: '固定残業（含时长）',
      re: r(FIXED_OT + '代?([^。\\n]{0,40}?)' + NUM + '\\s*(?:時間|h(?![a-z]))', 'i'),
      judge: (m) => judgeFixedOt(m[2], m[1]),
    },
    {
      id: 'fixed-ot-hours-rev',
      family: 'fixed-ot-hours',
      level: 'yellow',
      cat: 'pay',
      label: '固定残業（含时长）',
      re: r(NUM + '\\s*時間分[^。\\n]{0,12}?(?:の)?(?:' + FIXED_OT + '|時間外手当|残業手当|残業代)'),
      judge: (m) => judgeFixedOt(m[1], ''),
    },
    {
      id: 'fixed-ot-none',
      level: 'green',
      cat: 'pay',
      label: '无固定残业代',
      tip: '未采用固定残业代，加班费按实际加班时间计算。',
      re: r(FIXED_OT + '代?(?:制度)?(?:は|も)?(?:なし|無し|ありません)'),
    },
    {
      id: 'fixed-ot',
      suppressedBy: ['fixed-ot-hours', 'fixed-ot-hours-rev', 'fixed-ot-none'],
      level: 'yellow',
      cat: 'pay',
      label: '含固定残业代 / みなし残業',
      tip: '月薪中包含固定残业代。职业安定法指针要求写明：①除去固定残业代的基本给 ②固定残业的时长与金额 ③超出部分追加支付。',
      re: r(FIXED_OT + '代?|みなし手当|固定時間外手当'),
    },
    {
      id: 'ot-extra-paid',
      level: 'green',
      cat: 'pay',
      label: '超出部分另付加班费',
      tip: '记载了超出固定残业时长的部分另行支付。',
      re: r('(?:超過分|超過した?(?:時間|分)|超える(?:時間外労働|残業)?分?)[^。\\n]{0,15}?(?:は|も)?(?:別途|追加|法定どおり|全額)[^。\\n]{0,6}?支給'),
    },
    {
      id: 'ot-full-paid',
      level: 'green',
      cat: 'pay',
      label: '加班费全额支付',
      tip: '加班费按实际时间全额支付。',
      re: r('残業代(?:は)?(?:全額|1分単位で?|別途)(?:で)?支給|残業代全額支給|残業手当(?:は)?全額支給'),
    },
    {
      id: 'ot-not-paid',
      level: 'red',
      cat: 'pay',
      label: '加班费不另付 / 含在薪资内',
      tip: '劳基法第37条：时间外劳动须支付割增工资（25%以上，月60小时以上部分50%以上）。',
      re: r('(?<!固定|みなし|見込み?|定額)(?:超過分|残業代|時間外手当)(?:は|も)?(?:支給(?:なし|しない|しません|無し)|出ません|出ない|なし|無し)|(?<!固定|みなし|見込み?|定額)残業代(?:込み|込|を含む)|年俸[^。\\n]{0,25}?(?:残業|時間外)[^。\\n]{0,10}?(?:含む|込み?)'),
      judge: (m) => (/\d+\s*時間|固定|みなし|見込/.test(m[0]) ? null : {}),
    },
    {
      id: 'discretionary',
      level: 'yellow',
      cat: 'time',
      label: '裁量劳动制 / 视同工时',
      tip: '按协定的时长视为劳动时间，与实际劳动时间无关（劳基法第38条之2–4）；深夜、休日劳动的割增仍适用。',
      re: r('裁量労働制?|みなし労働時間制?|事業場外みなし|(?:専門|企画)業務型'),
    },
    {
      id: 'kanri-kantoku',
      level: 'yellow',
      cat: 'pay',
      label: '管理监督者',
      tip: '管理监督者不适用劳动时间、休息、休日的规定（劳基法第41条第2号），深夜割增仍适用；是否属于管理监督者按职务内容、权限、待遇的实际情况判断，不按职位名称。',
      re: r('管理監督者|名ばかり管理職'),
    },
    {
      id: 'kanri-no-ot',
      level: 'red',
      cat: 'pay',
      label: '以管理职为由不付加班费',
      tip: '加班费的适用除外以是否属于管理监督者（劳基法第41条第2号）为准，不按职位名称。',
      re: r('管理職(?:のため|につき|なので)[^。\\n]{0,10}?(?:残業代?|時間外手当)[^。\\n]{0,4}?(?:なし|無し|支給なし|対象外|出ない)'),
    },
    {
      id: 'full-commission',
      level: 'red',
      cat: 'pay',
      label: '完全提成（无底薪）',
      tip: '收入全部按业绩计算。雇佣合同下，劳基法第27条要求提成制须保障一定工资；业务委托合同不适用劳基法。',
      re: r('完全歩合(?:制)?|フルコミッション|フルコミ(?!ュ)'),
    },
    {
      id: 'commission',
      level: 'yellow',
      cat: 'pay',
      label: '提成制',
      tip: '工资中包含按业绩计算的部分。',
      re: r('(?<!完全)歩合(?:給|制)?|出来高(?:給|制)?'),
    },
    {
      id: 'income-example',
      level: 'yellow',
      cat: 'pay',
      label: '收入示例 / 可达到的收入',
      tip: '「年収例・モデル年収・〜も可」是特定员工的例子或可达到的金额，不是约定的支付额。',
      re: r('モデル年収|年収モデル|年収例|月収例|想定月収|平均月収|月収\\s*\\d+(?:\\.\\d+)?\\s*万円?(?:以上)?\\s*(?:も)?可|年収\\s*\\d{3,4}\\s*万円?(?:以上|超)?\\s*(?:も)?(?:可|多数|狙え)|年収\\s*1,?000\\s*万'),
    },
    {
      id: 'salary-range-man',
      level: 'yellow',
      cat: 'pay',
      label: '薪资区间',
      re: r('月給\\s*[:：]?\\s*(\\d+(?:\\.\\d+)?)\\s*万円?\\s*[〜~\\-ー－]\\s*(\\d+(?:\\.\\d+)?)\\s*万'),
      judge: (m) => rangeJudge(parseFloat(m[1]), parseFloat(m[2])),
    },
    {
      id: 'salary-range-yen',
      level: 'yellow',
      cat: 'pay',
      label: '薪资区间',
      re: r('月給\\s*[:：]?\\s*(\\d{2,3},\\d{3})\\s*円?\\s*[〜~\\-ー－]\\s*(\\d{2,3},\\d{3})\\s*円'),
      judge: (m) => rangeJudge(+m[1].replace(/,/g, ''), +m[2].replace(/,/g, '')),
    },
    {
      id: 'allowance-included',
      level: 'yellow',
      cat: 'pay',
      label: '金额含各种手当',
      tip: '所写月薪金额中包含各种手当，基本給的金额另计。',
      re: r('(?:諸|各種)手当(?:を)?(?:含む|込み?)|手当込み'),
    },
    {
      id: 'trial-diff',
      level: 'yellow',
      cat: 'contract',
      label: '试用 / 研修期待遇不同',
      tip: '试用期或研修期间的雇佣形态或薪资与正式录用后不同。',
      re: r('(?:試用|研修)期間(?:中)?([^。\\n]{0,30}?)(?:時給|日給|契約社員|アルバイト|パート|異なり|異なる|変更あり|減額|\\d{2,3},\\d{3}\\s*円|\\d{2}(?:\\.\\d)?\\s*万円)'),
      judge: (m) => (/同|変更なし|差異はありません|変動なし|待遇同一/.test(m[1]) ? null : {}),
    },
    {
      id: 'trial-same',
      level: 'green',
      cat: 'contract',
      label: '试用期同待遇',
      tip: '试用期间待遇与正式相同。',
      re: r('(?:試用|研修)期間[^。\\n]{0,25}?(?:同条件|同待遇|待遇(?:に)?(?:変更|差異)(?:は)?(?:なし|ありません)|条件(?:に)?(?:変更|変動|差異)(?:は)?(?:なし|ありません)|差異はありません|待遇同一|同一待遇)'),
    },

    // ───────────── 雇佣形态 ─────────────
    {
      id: 'gyomu-itaku',
      level: 'red',
      cat: 'contract',
      label: '非雇佣（业务委托 / 个人事业主）',
      tip: '业务委托 / 承揽不属于雇佣合同：劳动基准法、最低工资法原则上不适用；社会保险由本人加入国民健康保险、国民年金。',
      re: r('業務委託(?:契約)?|個人事業主|請負契約|フリーランス契約'),
    },
    {
      id: 'haken',
      level: 'yellow',
      cat: 'contract',
      label: '派遣',
      tip: '雇主是派遣公司，工作地点是派遣目的地公司。同一组织单位的派遣期间原则上以3年为限（劳动者派遣法）。',
      re: r('派遣(?:社員|労働者|就業|スタッフ)|紹介予定派遣'),
    },
    {
      id: 'fixed-term',
      level: 'yellow',
      cat: 'contract',
      label: '有期合同',
      tip: '有固定期限的雇佣合同。同一雇主的有期合同累计超过5年，劳动者可申请转为无期（劳动合同法第18条）。',
      re: r('契約社員|有期雇用|期間の定め(?:あり|有)|雇用期間(?:の定め)?(?:あり|有)|期間工'),
    },
    {
      id: 'seishain-touyo',
      level: 'yellow',
      cat: 'contract',
      label: '正社员登用制度',
      tip: '非正社员转为正社员的制度。是否转为正社员按各公司的条件决定。',
      re: r('正社員登用(?:制度|前提|実績)?(?:あり|有)?'),
    },
    {
      id: 'muki',
      level: 'green',
      cat: 'contract',
      label: '无期雇佣',
      tip: '无固定期限的雇佣。',
      re: r('無期雇用|期間の定め(?:なし|無し)'),
    },
    {
      id: 'shakai-hoken',
      level: 'green',
      cat: 'benefit',
      label: '社保完备',
      tip: '加入健康保险、厚生年金、雇用保险、劳灾保险。',
      re: r('(?:各種)?社会保険完備|社保完備'),
    },
    {
      id: 'no-shakai-hoken',
      level: 'red',
      cat: 'benefit',
      label: '无社保',
      tip: '法人事业所为健康保险、厚生年金的强制适用事业所。',
      re: r('社会保険[^。\\n]{0,4}?(?:なし|無し|未加入)'),
    },

    // ───────────── 工时 / 加班 ─────────────
    {
      id: 'ot-average',
      family: 'ot-average',
      level: 'yellow',
      cat: 'time',
      label: '月均加班',
      re: r('(?<!固定|みなし|見込み?|定額)(?:残業|時間外労働|時間外)(?!代|手当)(?:時間)?([^。\\n]{0,12}?)(?:月平均|月間平均|平均|月間|月)\\s*(?:約)?\\s*' + NUM + '(?:\\s*[~〜\\-ー]\\s*' + NUM + ')?\\s*(?:時間|h(?![a-z]))(?!分)', 'i'),
      judge: (m) => (/固定|みなし|見込|分/.test(m[1]) ? null : judgeAvgOt(m[2], m[3])),
    },
    {
      id: 'ot-average-rev',
      family: 'ot-average',
      level: 'yellow',
      cat: 'time',
      label: '月均加班',
      re: r('(?:月平均|月間平均|平均月間?)\\s*(?:の)?\\s*(?:残業|時間外労働)(?:時間)?\\s*[:：は]?\\s*(?:約)?' + NUM + '(?:\\s*[~〜\\-ー]\\s*' + NUM + ')?\\s*(?:時間|h(?![a-z]))', 'i'),
      judge: (m) => judgeAvgOt(m[1], m[2]),
    },
    {
      id: 'no-ot',
      level: 'green',
      cat: 'time',
      label: '基本不加班',
      tip: '写明无加班/几乎不加班。',
      re: r('残業(?:は)?(?:ほぼ|ほとんど)?(?:なし|無し|ありません|ゼロ|0時間)|ノー残業'),
    },
    {
      id: 'special-clause-hours',
      level: 'yellow',
      cat: 'time',
      label: '36协定特别条款',
      re: r('特別条項[^。\\n]{0,60}?(?:月|1' + KAGETSU + ')\\s*(\\d{2,3})\\s*時間'),
      judge: (m) => {
        const h = parseInt(m[1], 10);
        if (h >= 80) return { level: 'red', label: `特别条款上限 月${h}h`, tip: '特别条款的上限：年720小时、单月100小时未满、2–6个月平均80小时以内，超过月45小时每年最多6次（劳基法第36条）。' };
        return { label: `特别条款上限 月${h}h`, tip: '特别条款的上限：年720小时、单月100小时未满、2–6个月平均80小时以内，超过月45小时每年最多6次（劳基法第36条）。' };
      },
    },
    {
      id: 'special-clause',
      suppressedBy: ['special-clause-hours'],
      level: 'yellow',
      cat: 'time',
      label: '36协定特别条款',
      tip: '有特别条款时，临时可超过月45小时加班；上限为年720小时、单月100小时未满、2–6个月平均80小时以内，超过月45小时每年最多6次（劳基法第36条）。',
      re: r('特別条項'),
    },
    {
      id: 'henkei',
      level: 'yellow',
      cat: 'time',
      label: '变形工时制',
      tip: '在一定期间内平均每周不超过40小时的前提下，特定日可超过8小时而不算法定外加班（劳基法第32条之2、4、5）。',
      re: r('(?:1(?:ヶ月|か月|カ月|年)単位の)?変形労働時間制'),
    },
    {
      id: 'long-day',
      level: 'red',
      cat: 'time',
      label: '单日实际劳动超8小时',
      re: r('実働\\s*' + NUM + '\\s*時間'),
      judge: (m) => (parseFloat(m[1]) > 8 ? { tip: '法定劳动时间为每天8小时、每周40小时（劳基法第32条），超过部分为时间外劳动。' } : null),
    },

    // ───────────── 休假 ─────────────
    {
      id: 'annual-holidays',
      level: 'yellow',
      cat: 'holiday',
      label: '年间休日',
      re: r('(?:年間休日数?|年間休暇|年休|年間|(?<!年間)休日数?)\\s*[:：]?\\s*(?:約|合計)?\\s*(\\d{2,3})\\s*日'),
      judge: (m) => {
        const d = parseInt(m[1], 10);
        if (d < 60 || d > 200) return null;
        if (d < 105) return { level: 'red', label: `年間休日 ${d}日（<105）`, tip: '每天8小时、每周40小时的法定工时下，年间休日约105天为下限。土日祝全休约为120天前后。' };
        if (d < 120) return { level: 'yellow', label: `年間休日 ${d}日`, tip: '土日祝全休约为120天前后。' };
        return { level: 'green', label: `年間休日 ${d}日`, tip: '土日祝全休约为120天前后。' };
      },
    },
    {
      id: 'shukyu-futsuka',
      level: 'yellow',
      cat: 'holiday',
      label: '「週休2日制」≠每周双休',
      tip: '「週休2日制」指每月至少有一周休两天；每周都休两天的是「完全週休2日制」。',
      re: r('(?<!完全)週休(?:2|二)日(?:制)?(?![^。\\n]{0,3}毎週)'),
    },
    {
      id: 'kanzen-shukyu',
      level: 'green',
      cat: 'holiday',
      label: '完全周休二日 / 土日祝休',
      tip: '每周固定两天休息。',
      re: r('完全週休(?:2|二)日(?:制)?|週休(?:2|二)日(?:制)?\\s*[:：]?\\s*毎週|完休2日|土日祝(?:日)?(?:休み|休)|休日(?:等)?\\s*[:：]?\\s*土日祝'),
    },
    {
      id: 'holiday-work',
      level: 'yellow',
      cat: 'holiday',
      label: '休日出勤 / 隔周周六',
      tip: '记载有周六或休日上班。',
      re: r('(?:土曜|休日|祝日|日曜)(?:日)?出勤|隔週土曜|第\\d(?:・第\\d)*土曜(?:日)?出勤'),
    },
    {
      id: 'paid-leave-rate',
      level: 'yellow',
      cat: 'holiday',
      label: '有给休假取得率',
      re: r('有給(?:休暇)?(?:の)?(?:消化|取得)率\\s*[:：]?\\s*(?:約)?' + NUM + '\\s*%'),
      judge: (m) => {
        const p = parseFloat(m[1]);
        return p >= 70
          ? { level: 'green', label: `有给取得率 ${p}%`, tip: '' }
          : { level: 'yellow', label: `有给取得率 ${p}%`, tip: '' };
      },
    },

    // ───────────── 话术 / 文化 ─────────────
    {
      id: 'vague-spirit',
      level: 'yellow',
      cat: 'culture',
      label: (m) => `抽象表述「${m[0]}」`,
      tip: '描述氛围或态度的用语，不含具体劳动条件。',
      re: r('アットホーム|家族のような|社員は家族|家族的な(?:雰囲気|職場|会社)|夢を(?:叶え|追|持)|情熱|熱意|気合い?|根性|体育会系|やる気次第|頑張り次第|頑張った分|努力次第|やりがい|仕事も遊びも|少数精鋭|笑顔の絶えない'),
    },
    {
      id: 'young-staff',
      level: 'yellow',
      cat: 'culture',
      label: '员工年龄构成的表述',
      tip: '关于员工年龄的描述，不含工龄或离职率数据。',
      re: r('若手(?:社員)?(?:が|も)?(?:多数)?活躍|20代(?:・?30代)?(?:の(?:若手|社員))?(?:が|も)?(?:多数)?活躍|平均年齢\\s*2\\d(?:\\.\\d)?\\s*歳'),
    },
    {
      id: 'mass-hiring',
      level: 'yellow',
      cat: 'culture',
      label: '大量 / 常年招聘',
      tip: '表示招聘人数多、急招或常年招聘。',
      re: r('大量(?:募集|採用)|積極採用(?:中)?|急募|通年採用|常時募集|大募集'),
    },
    {
      id: 'fast-promotion',
      level: 'yellow',
      cat: 'culture',
      label: '快速升职 / 干部候补',
      tip: '关于晋升速度或干部候补的表述。',
      re: r('(?:スピード|最短|半年|1年)(?:以内に|以内で|で)?[^。\\n]{0,6}?(?:昇格|昇進)|即(?:昇格|管理職)|幹部候補|店長候補'),
    },
    {
      id: 'turnover',
      level: 'yellow',
      cat: 'culture',
      label: '离职率',
      re: r('離職率\\s*[:：は]?\\s*(?:約)?' + NUM + '\\s*%'),
      judge: (m) => {
        const p = parseFloat(m[1]);
        if (p <= 10) return { level: 'green', label: `离职率 ${p}%`, tip: '' };
        if (p >= 20) return { level: 'red', label: `离职率 ${p}%`, tip: '' };
        return { label: `离职率 ${p}%`, tip: '' };
      },
    },
    {
      id: 'retention',
      level: 'yellow',
      cat: 'culture',
      label: '定着率',
      re: r('定着率\\s*[:：は]?\\s*(?:約)?' + NUM + '\\s*%'),
      judge: (m) => {
        const p = parseFloat(m[1]);
        return p >= 90
          ? { level: 'green', label: `定着率 ${p}%`, tip: '' }
          : { label: `定着率 ${p}%`, tip: '' };
      },
    },

    // ───────────── 营业方式 ─────────────
    {
      id: 'sales-hard',
      level: 'yellow',
      cat: 'sales',
      label: (m) => `营业方式「${m[0]}」`,
      tip: 'ノルマ：销售指标；飛び込み：不预约上门推销；テレアポ：电话预约营销。',
      re: r('(?:ノルマ|飛び?込み(?:営業)?|テレアポ)' + NEG_AHEAD),
    },
    {
      id: 'sales-soft',
      level: 'green',
      cat: 'sales',
      label: '无指标 / 无扫街',
      tip: '写明没有个人指标或扫街营业。',
      re: r('(?:個人)?(?:ノルマ|飛び?込み(?:営業)?|テレアポ)[^。\\n]{0,6}?(?:なし|無し|ありません|NG|一切ない)'),
    },
    {
      id: 'penalty',
      level: 'red',
      cat: 'pay',
      label: '罚款 / 违约金 / 自掏腰包',
      tip: '劳基法第16条禁止预先约定违约金或损害赔偿额；「自腹」「自爆営業」指员工自己出钱购买商品或服务。',
      re: r('罰金|違約金|ペナルティ|自腹|自爆営業'),
    },
    {
      id: 'self-cost',
      level: 'yellow',
      cat: 'pay',
      label: '费用自己负担',
      tip: '交通费、制服、研修费等由员工自己负担。',
      re: r('(?:交通費|制服(?:代)?|研修費)[^。\\n]{0,6}?(?:自己負担|自費|支給なし|なし)'),
    },
    {
      id: 'transport-paid',
      level: 'green',
      cat: 'benefit',
      label: '交通费全额',
      tip: '通勤交通费全额（实费）支付。',
      re: r('交通費(?:全額|実費)(?:支給)?'),
    },

    // ───────────── 工作地点 / 岗位变更 ─────────────
    {
      id: 'transfer',
      level: 'yellow',
      cat: 'place',
      label: '有调动（転勤）',
      tip: '记载有转勤（含「当面なし」）。',
      re: r('転勤(?:あり|有|の可能性)|全国転勤|全国への転勤|転勤当面なし'),
    },
    {
      id: 'no-transfer',
      level: 'green',
      cat: 'place',
      label: '无调动',
      tip: '写明没有転勤。',
      re: r('(?<!当面)転勤(?:なし|無し)'),
    },
    {
      id: 'change-scope-wide',
      level: 'yellow',
      cat: 'place',
      label: '变更范围：由公司决定',
      tip: '2024年4月起须明示工作内容和工作地点的「変更の範囲」。此处写的是「会社の定める…」，即变更范围由公司规定。',
      re: r('変更の範囲[)）】\\]]?\\s*[:：]?\\s*(?:会社の定める|当社の定める|会社が定める|全国|全ての|すべての)'),
    },
    {
      id: 'change-scope-none',
      level: 'green',
      cat: 'place',
      label: '「变更范围」：无',
      tip: '工作内容/地点的变更范围写的是「なし」。',
      re: r('変更の範囲[)）】\\]]?\\s*[:：]?\\s*(?:なし|変更なし|無し)'),
    },

    // ───────────── 奖金 / 福利 ─────────────
    {
      id: 'bonus-uncertain',
      level: 'yellow',
      cat: 'pay',
      label: '奖金不确定',
      tip: '奖金的有无或金额随业绩变动，或为「寸志」（少额奖金）。法律上没有支付奖金的义务。',
      re: r('賞与[^。\\n]{0,8}?(?:業績による|業績に応じ|業績連動|業績により|なし|無し)|寸志'),
    },
    {
      id: 'bonus',
      level: 'green',
      cat: 'pay',
      label: '有奖金',
      re: r('賞与[^。\\n]{0,10}?(?:年\\s*(\\d)\\s*回(?:[^。\\n]{0,14}?(\\d(?:\\.\\d+)?)\\s*' + KAGETSU + '分?)?|(\\d(?:\\.\\d+)?)\\s*' + KAGETSU + '分?)'),
      judge: (m) => {
        const moStr = m[2] != null ? m[2] : m[3];
        if (moStr != null) {
          const mo = parseFloat(moStr);
          if (mo < 1) return { level: 'yellow', label: `奖金 ${mo} 个月`, tip: '' };
          return { label: `奖金 ${mo} 个月`, tip: '「○ヶ月分」通常以基本給为基数；「前年度実績」为上一年度的支付实绩。' };
        }
        return { label: `奖金 年${m[1]}回`, tip: '' };
      },
    },
    {
      id: 'no-raise',
      level: 'yellow',
      cat: 'pay',
      label: '无加薪',
      tip: '没有定期加薪。',
      re: r('昇給(?:なし|無し)'),
    },
    {
      id: 'no-retirement',
      level: 'yellow',
      cat: 'benefit',
      label: '无退职金',
      tip: '没有退职金制度。',
      re: r('退職金(?:制度)?(?:なし|無し)'),
    },
    {
      id: 'retirement',
      level: 'green',
      cat: 'benefit',
      label: '有退职金',
      tip: '有退职金或企业年金制度。',
      re: r('退職金(?:制度)?(?:あり|有)|企業型DC|確定拠出年金'),
    },
    {
      id: 'remote-flex',
      level: 'green',
      cat: 'benefit',
      label: (m) => `灵活办公「${m[0]}」`,
      tip: '',
      re: r('フルリモート|リモートワーク(?:可|あり|OK)|在宅勤務(?:可|あり|OK|制度)|フレックス(?:タイム)?(?:制度?)?'),
    },
    {
      id: 'housing',
      level: 'green',
      cat: 'benefit',
      label: '住房补助',
      tip: '有住宅手当 / 房租补助 / 社宅。',
      re: r('住宅手当|家賃補助|借り?上げ社宅|社宅(?:制度)?(?:あり|完備)'),
    },
  ];

  function rangeJudge(lo, hi) {
    if (!(lo > 0 && hi > lo)) return null;
    const ratio = hi / lo;
    if (ratio < 1.8) return null;
    return {
      label: `薪资区间 上限/下限 ×${ratio.toFixed(1)}`,
      tip: `月薪上限为下限的 ${ratio.toFixed(1)} 倍。`,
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
      label: '未找到「超过部分另付」',
      tip: '页面提到固定残业代，未找到超出部分追加支付的记载。职业安定法指针要求写明超出部分追加支付。',
      when: (has) => (has('fixed-ot') || has('fixed-ot-hours') || has('fixed-ot-hours-rev')) && !has('ot-extra-paid') && !has('ot-full-paid'),
    },
    {
      id: 'missing-fixed-ot-hours',
      level: 'yellow',
      label: '固定残业代未写时长',
      tip: '页面提到固定残业代，未找到对应的时长。职业安定法指针要求写明固定残业的时长与金额。',
      when: (has) => has('fixed-ot') && !has('fixed-ot-hours') && !has('fixed-ot-hours-rev'),
    },
    {
      id: 'missing-holidays',
      level: 'yellow',
      label: '未找到年间休日天数',
      tip: '页面中未找到「年間休日○日」的记载。',
      when: (has) => !has('annual-holidays'),
    },
    {
      id: 'missing-ot-average',
      level: 'yellow',
      label: '未找到月均加班时长',
      tip: '页面中未找到「残業 月平均○時間」的记载。',
      when: (has) => !has('ot-average') && !has('ot-average-rev') && !has('no-ot'),
    },
  ];

  /** 判断一段文本是不是求人票（命中至少 3 个字段名） */
  const POSTING_MARKERS = /給与|月給|時給|年収|勤務時間|就業時間|休日|仕事内容|仕事の内容|応募資格|雇用形態|勤務地|就業場所|福利厚生|待遇/g;

  KJR.RULES = RULES;
  KJR.PAGE_CHECKS = PAGE_CHECKS;
  KJR.POSTING_MARKERS = POSTING_MARKERS;
  KJR.LEVELS = ['red', 'yellow', 'green'];
  KJR.CATEGORIES = {
    pay: '薪资', time: '工时', holiday: '休假', contract: '雇佣', culture: '话术', sales: '营业', place: '地点', benefit: '福利', page: '缺失项',
  };

  if (typeof module === 'object' && module.exports) module.exports = KJR;
})(typeof globalThis !== 'undefined' ? globalThis : this);
