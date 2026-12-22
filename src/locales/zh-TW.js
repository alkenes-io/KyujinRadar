/**
 * KyujinRadar — 界面文案：繁體中文（台灣）
 * 由 src/shared/i18n.js 按浏览器语言选用。键名在各语言文件之间保持一致。
 * 用台湾的习惯用词，不是简转繁；日文原词放在「」或括号里方便对照。
 * 台湾也有「勞基法」，所以日本法规一律写明「日本」。
 */
(function (root) {
  'use strict';
  const KJR = (root.KJR = root.KJR || {});
  KJR.LOCALES = KJR.LOCALES || {};

  // 与36協定一般上限（月45小时、年360小时）比较：按每月 h 小时持续12个月计算
  const over36 = (h) => {
    const y = Math.round(h * 12 * 10) / 10;
    if (h > 45) return `若每月都是 ${h} 小時，全年為 ${y} 小時，月、年都超過「36協定」（日本的加班協議）的一般上限（每月 45 小時、每年 360 小時）。`;
    if (h > 30) return `若每月都是 ${h} 小時，全年為 ${y} 小時，超過「36協定」（日本的加班協議）一般上限（每月 45 小時、每年 360 小時）中的年度上限。`;
    return '';
  };

  KJR.LOCALES['zh-TW'] = {
    // ── 语言选择（扫描卡片和计算器）──
    lang: { label: '介面語言', auto: '跟隨瀏覽器' },

    // ── 扫描卡片（src/content/panel.js）──
    panel: {
      title: 'KyujinRadar',
      subtitle: '日本職缺檢查',
      red: '重點確認',
      yellow: '需確認',
      green: '加分',
      unit: '項',
      rescan: '重新掃描',
      calc: '用這份職缺試算時薪',
      collapse: '收合',
      expand: '展開',
      close: '關閉並清除標示',
      hideMarks: '隱藏標示',
      showMarks: '顯示標示',
      scope: { selection: '範圍：選取的文字', posting: '範圍：自動辨識的職缺內容', main: '範圍：網頁主要內容', body: '範圍：整個網頁' },
      marks: (n) => `網頁上標示 ${n} 處`,
      notPosting: '在此網頁中找不到日本職缺常見的欄位（給与、勤務地、休日等）。',
      empty: '沒有符合的項目。',
      missingTag: '網頁中找不到相關記載',
      srcTag: '原文',
      noteTag: '說明',
      filterAll: '顯示全部',
      filterOnly: (lv) => `只看「${lv}」`,
      onPage: (i, n) => (n > 1 ? `第 ${i}/${n} 處` : ''),
      hint: '點一下項目可跳到原文。先選取一段文字再點圖示，就只掃描選取的部分。',
    },

    // ── 规则标题与说明（src/rules/rules.js），按规则 ID ──
    rules: {
      'fixed-ot-hours': { label: '固定加班費「固定残業」（有寫時數）' },
      'fixed-ot-hours-rev': { label: '固定加班費「固定残業」（有寫時數）' },
      'fixed-ot-none': { label: '無固定加班費「固定残業代なし」', tip: '未採用固定加班費制度，加班費依實際加班時數計算。' },
      'fixed-ot': { label: '含固定加班費「固定残業代・みなし残業」', tip: '月薪中已包含固定加班費。依日本《職業安定法》相關指針，徵才時須寫明：①扣除固定加班費後的底薪 ②固定加班的時數與金額 ③超出時數另外給付。' },
      'ot-extra-paid': { label: '超出時數另付加班費', tip: '記載了超出固定加班時數的部分會另外給付。' },
      'ot-full-paid': { label: '加班費全額給付', tip: '加班費依實際加班時數全額給付。' },
      'ot-not-paid': { label: '加班費不另付／已含在薪資內', tip: '日本《勞動基準法》第37條：加班須加成給付工資（25% 以上，每月超過 60 小時的部分為 50% 以上）。' },
      'discretionary': { label: '裁量勞動制／視同工時「裁量労働制」', tip: '不論實際工時長短，一律以約定的時數視為工作時間（日本《勞動基準法》第38條之2至之4）。深夜與假日工作的加成仍適用。' },
      'kanri-kantoku': { label: '管理監督者', tip: '管理監督者不適用工時、休息、休假日的規定（日本《勞動基準法》第41條第2款），但深夜加成仍適用。是否屬於管理監督者，依職務內容、權限、待遇的實際情況判斷，不看職稱。' },
      'kanri-no-ot': { label: '以擔任管理職為由不付加班費', tip: '是否免付加班費，取決於是否屬於「管理監督者」（日本《勞動基準法》第41條第2款），不看職稱。' },
      'full-commission': { label: '純抽成、無底薪「完全歩合制」', tip: '收入全部依業績計算。若為僱傭契約，日本《勞動基準法》第27條規定按件計酬也須保障一定工資；業務委託契約不適用《勞動基準法》。' },
      'commission': { label: '業績抽成「歩合制」', tip: '薪資中包含依業績計算的部分。' },
      'income-example': { label: '年收範例「年収例・モデル年収」', tip: '「年収例」「モデル年収」「〜も可」是特定員工的例子或可能達到的金額，並非約定給付的金額。' },
      'salary-range-man': { label: '薪資範圍' },
      'salary-range-yen': { label: '薪資範圍' },
      'allowance-included': { label: '金額已含各種津貼「諸手当」', tip: '所寫的月薪金額已包含各種津貼，底薪（基本給）的金額要另外看。' },
      'trial-diff': { label: '試用期／研修期間條件不同', tip: '試用期或研修期間的僱用型態或薪資，與正式錄用後不同。' },
      'trial-same': { label: '試用期條件相同', tip: '試用期間的待遇與正式錄用後相同。' },
      'gyomu-itaku': { label: '非僱傭關係「業務委託・個人事業主」', tip: '業務委託、承攬不屬於僱傭契約，原則上不適用日本的《勞動基準法》與《最低工資法》；社會保險須自行加入國民健康保險與國民年金。' },
      'haken': { label: '派遣', tip: '雇主是派遣公司，工作地點在要派公司。派遣至同一組織單位的期間，原則上以 3 年為限（日本《勞動者派遣法》）。' },
      'fixed-term': { label: '定期契約「契約社員・有期雇用」', tip: '有期限的僱傭契約。與同一雇主的定期契約合計超過 5 年時，勞工可申請轉為不定期契約（日本《勞動契約法》第18條）。' },
      'seishain-touyo': { label: '轉正職制度「正社員登用」', tip: '由其他僱用型態轉為正職員工（正社員）的制度，能否轉正依各公司的條件而定。' },
      'muki': { label: '不定期契約「無期雇用」', tip: '沒有期限的僱用。' },
      'shakai-hoken': { label: '社會保險齊全「社会保険完備」', tip: '加入健康保險、厚生年金、僱用保險與職災保險（労災保険）。' },
      'no-shakai-hoken': { label: '未提供社會保險', tip: '法人事業單位依規定必須加入健康保險與厚生年金。' },
      'ot-average': { label: '月平均加班' },
      'ot-average-rev': { label: '月平均加班' },
      'no-ot': { label: '幾乎不加班「残業ほぼなし」', tip: '寫明不加班或幾乎不加班。' },
      'special-clause-hours': { label: '36協定「特別条項」' },
      'special-clause': { label: '36協定「特別条項」', tip: '訂有特別條款時，可暫時超過每月 45 小時的加班上限。但每年以 720 小時為限，單月須未滿 100 小時，2 至 6 個月平均須在 80 小時以內，且每年最多 6 個月可超過 45 小時（日本《勞動基準法》第36條）。' },
      'henkei': { label: '變形工時「変形労働時間制」', tip: '只要一定期間內平均每週不超過 40 小時，特定日子超過 8 小時也不算法定加班（日本《勞動基準法》第32條之2、之4、之5）。' },
      'long-day': { label: '每日實際工時超過 8 小時「実働」' },
      'annual-holidays': { label: '全年休假日「年間休日」' },
      'shukyu-futsuka': { label: '「週休2日制」與「完全週休2日制」不同', tip: '「週休2日制」是指每月至少有一週休兩天；每週都休兩天的寫法是「完全週休2日制」。' },
      'kanzen-shukyu': { label: '每週固定休兩天「完全週休2日・土日祝」', tip: '每週都有兩天休假。' },
      'holiday-work': { label: '假日出勤／隔週週六上班', tip: '記載了週六或休假日需要上班。' },
      'paid-leave-rate': { label: '特休使用率「有給取得率」' },
      'vague-spirit': { label: (m) => `抽象用語「${m[0]}」`, tip: '描述氣氛或態度的用語，不含具體的勞動條件。' },
      'young-staff': { label: '關於員工年齡的描述', tip: '描述員工的年齡，不含年資或離職率的資料。' },
      'mass-hiring': { label: '大量徵才／全年徵才', tip: '表示招募人數多、急徵或全年招募。' },
      'fast-promotion': { label: '快速升遷／儲備幹部「幹部候補」', tip: '關於升遷速度或儲備幹部的描述。' },
      'turnover': { label: '離職率' },
      'retention': { label: '留任率「定着率」' },
      'sales-hard': { label: (m) => `業務方式「${m[0]}」`, tip: 'ノルマ：業績目標。飛び込み：未事先約定的陌生拜訪。テレアポ：打電話約訪客戶。' },
      'sales-soft': { label: '無業績目標／無陌生拜訪', tip: '寫明沒有個人業績目標（ノルマ）、陌生拜訪（飛び込み）或電話約訪（テレアポ）。' },
      'penalty': { label: '罰款／違約金／自掏腰包', tip: '日本《勞動基準法》第16條禁止預先約定違約金或損害賠償金額。「自腹」「自爆営業」是指員工自費購買商品或服務。' },
      'self-cost': { label: '費用須自行負擔', tip: '交通費、制服、研修費等由員工負擔。' },
      'transport-paid': { label: '交通費全額補助「交通費全額」', tip: '通勤交通費依實際金額全額給付。' },
      'transfer': { label: '可能調派外地「転勤あり」', tip: '記載了調動工作地點（転勤），包含「当面なし」（目前沒有）。' },
      'no-transfer': { label: '不需調派外地「転勤なし」', tip: '寫明不會調動工作地點。' },
      'change-scope-wide': { label: '變更範圍由公司決定「変更の範囲」', tip: '自 2024 年 4 月起，徵才時須寫明工作內容與工作地點的「変更の範囲」。此處寫的是「会社の定める…」等，表示變更範圍依公司規定。' },
      'change-scope-none': { label: '無變更範圍「変更の範囲：なし」', tip: '工作內容或工作地點的變更範圍寫的是「なし」（無）。' },
      'bonus-uncertain': { label: '獎金不固定「業績連動・寸志」', tip: '是否發放獎金或獎金金額會隨業績變動，或為「寸志」（小額獎金）。法律上並無發放獎金的義務。' },
      'bonus': { label: '有獎金「賞与」' },
      'no-raise': { label: '無調薪「昇給なし」', tip: '沒有定期調薪。' },
      'no-retirement': { label: '無退職金「退職金なし」', tip: '沒有退職金制度。' },
      'retirement': { label: '有退職金「退職金あり」', tip: '有退職金或企業年金制度。' },
      'remote-flex': { label: (m) => `彈性工作方式「${m[0]}」` },
      'housing': { label: '住宿補助「住宅手当・社宅」', tip: '有住宅津貼、房租補助或員工宿舍。' },
      'missing-extra-paid': { label: '找不到「超過分別途支給」的記載', tip: '網頁提到固定加班費（固定残業代），但找不到超出時數會另外給付的記載。依日本《職業安定法》相關指針，須寫明超出部分另外給付。' },
      'missing-fixed-ot-hours': { label: '固定加班費未寫時數', tip: '網頁提到固定加班費（固定残業代），但找不到對應的時數。依日本《職業安定法》相關指針，須寫明固定加班的時數與金額。' },
      'missing-holidays': { label: '找不到全年休假日數', tip: '網頁中找不到「年間休日○日」的記載。' },
      'missing-ot-average': { label: '找不到月平均加班時數', tip: '網頁中找不到「残業 月平均○時間」的記載。' },
    },

    // 带数值的规则标题与说明
    ruleText: {
      fixedOtOver45: (h) => `固定加班「固定残業」${h} 小時（45 小時以上）`,
      fixedOtOver45Tip: over36,
      fixedOt: (h) => `固定加班「固定残業」${h} 小時`,
      fixedOtTip: (h) => '月薪中已包含一定時數的加班費（固定残業代）。' + over36(h),
      avgOt80: (h) => `月平均加班 ${h} 小時（80 小時以上）`,
      avgOt45: (h) => `月平均加班 ${h} 小時（45 小時以上）`,
      avgOt: (h) => `月平均加班 ${h} 小時`,
      avgOt80Tip: '依日本厚生勞動省的過勞職災認定基準，發病前 2 至 6 個月平均每月加班超過 80 小時，會被認為與工作的關聯性很強。',
      avgOt45Tip: over36,
      avgOtTip: over36,
      specialClause: (h) => `特別條款「特別条項」上限每月 ${h} 小時`,
      specialClauseTip: '特別條款的上限：每年 720 小時、單月未滿 100 小時、2 至 6 個月平均 80 小時以內，每年最多 6 個月可超過 45 小時（日本《勞動基準法》第36條）。',
      longDayTip: '法定工時為每日 8 小時、每週 40 小時（日本《勞動基準法》第32條），超過的部分即為加班。',
      holidaysLow: (d) => `全年休假日「年間休日」${d} 天（未滿 105 天）`,
      holidays: (d) => `全年休假日「年間休日」${d} 天`,
      holidaysLowTip: '以每日 8 小時、每週 40 小時的法定工時計算，全年休假日的下限約為 105 天。週末與國定假日全休則約為 120 天。',
      holidaysTip: '週末與國定假日全休約為 120 天。',
      paidLeaveRate: (p) => `特休使用率「有給取得率」${p}%`,
      turnover: (p) => `離職率 ${p}%`,
      retention: (p) => `留任率「定着率」${p}%`,
      bonusMonths: (mo) => `獎金「賞与」${mo} 個月`,
      bonusMonthsTip: '「○ヶ月分」通常以底薪（基本給）為計算基準；「前年度実績」是前一年度實際發放的金額。',
      bonusTimes: (n) => `獎金「賞与」每年 ${n} 次`,
      salaryRange: (r) => `薪資範圍：上限為下限的 ${r} 倍`,
      salaryRangeTip: (r) => `月薪上限為下限的 ${r} 倍。`,
    },

    categories: { pay: '薪資', time: '工時', holiday: '休假', contract: '僱用', culture: '用語', sales: '業務', place: '地點', benefit: '福利', page: '未記載' },

    // ── 计算器（src/calculator/）──
    calc: {
      page: {
        pageTitle: '時薪試算：Offer 比較 · KyujinRadar',
        h1: '時薪試算：Offer 比較',
        sub: '以加班、午休、通勤在內的全部占用時間計算時薪，最多可同時比較 3 個 Offer。',
        add: '＋ 新增比較',
        reset: '全部重設',
        howTitle: '計算方式',
        fine: '僅供比較參考，不構成薪資或法律建議。資料只儲存在這個瀏覽器中。',
        bigLabel: '實質時薪（含加班、午休、通勤）',
        netPrefix: '實領約',
        kv_annualGross: '年收入（稅前）',
        kv_annualNet: '實領年收入（概算）',
        kv_minWageHourly: '以最低工資標準換算的時薪',
        kv_hourlyNominal: '名目時薪',
        kv_hourlyActual: '實際時薪',
        kv_annualBoundHours: '每年被工作占用的時間',
        kv_workdayFree: '上班日的自由時間',
        kv_weeklyFree: '平均每週自由時間',
        kv_freeShare: '自由時間占清醒時間的比例',
        colName: 'Offer 名稱',
        delCol: '刪除這一欄',
        daybar: '上班日 24 小時的分配',
      },
      // 「怎么算的」：固定文案，含 HTML
      howList: [
        '<li><b>名目時薪</b> = 年收入 ÷ 契約上的約定工時（(365 − 全年休假日) × 每日約定工時）。</li>',
        '<li><b>實際時薪</b> = 年收入 ÷（實際上班天數 × 每日約定工時 + 實際加班）。特休是有薪假，不算工作時間。</li>',
        '<li><b>實質時薪</b> = 年收入 ÷（實際工作時間 + 午休 + 來回通勤）。</li>',
        '<li><b>年收入</b> = 月薪 × 12 + 超出固定加班時數的加班費（每月 60 小時以內 ×1.25，超過的部分 ×1.5，並以「月薪 − 固定加班費」作為底薪的近似值）+ 獎金（底薪 × 月數）+ 其他。</li>',
        '<li><b>實領</b>是用實領比例概算（扣除社會保險費、所得稅、住民稅），實際金額會因年收入、家庭狀況，以及依前一年所得計算的住民稅而不同。</li>',
        '<li><b>自由時間</b> = 24 小時 − 睡眠 − 生活雜務 − 工作占用的時間；休假日只扣除睡眠與雜務。</li>',
        '<li><b>以最低工資標準換算的時薪</b> =（月薪 − 固定加班費）÷ 每月平均約定工時。依厚生勞動省的計算方式，通勤津貼、家庭津貼等也不計入，但此處並未扣除。日本《最低工資法》規定工資不得低於各地區的最低工資。<a href="https://www.mhlw.go.jp/stf/newpage_75950.html" target="_blank" rel="noopener noreferrer">2026 年度（令和8年度）各地區最低工資（日文）</a>。</li>',
      ].join('\n'),
      groups: { pay: '薪資（給与）', work: '工時（勤務）', life: '生活' },
      // label：标题；jp：附在标题旁的求人票原词；unit：单位；hint：悬停说明
      fields: {
        monthly: { label: '月薪（稅前）', jp: '月給', unit: '円', hint: '包含固定加班費與固定津貼的每月總額' },
        fixedOtAmount: { label: '其中固定加班費', jp: '固定残業代', unit: '円/月' },
        fixedOtHours: { label: '固定加班時數', jp: '○時間分', unit: 'h/月' },
        extraOtPaid: { label: '超出時數另付加班費', jp: '超過分別途支給' },
        bonusMonths: { label: '獎金', jp: '賞与', unit: '個月', hint: '以「月薪 − 固定加班費」計算' },
        otherAnnual: { label: '其他年收入', jp: '決算賞与等', unit: '円/年' },
        minWage: { label: '工作地點的最低工資', jp: '最低賃金', unit: '円/h', hint: '2026 年度（令和8年度）範例：福岡 1,114、東京 1,280、全國加權平均 1,177' },
        holidays: { label: '全年休假日', jp: '年間休日', unit: '天' },
        paidLeaveUsed: { label: '實際請特休天數', jp: '有給取得', unit: '天/年' },
        hoursPerDay: { label: '每日約定工時', jp: '所定労働時間', unit: 'h' },
        breakMinutes: { label: '午休', jp: '休憩', unit: '分鐘' },
        actualOt: { label: '實際月平均加班', jp: '残業', unit: 'h/月', hint: '每月平均加班時數' },
        commuteMin: { label: '單程通勤', jp: '通勤', unit: '分鐘' },
        sleepHours: { label: '睡眠', unit: 'h/天' },
        choresHours: { label: '用餐、盥洗、家事', unit: 'h/天' },
        takeHomeRate: { label: '實領比例（概算）', jp: '手取り', unit: '×' },
      },
      dayParts: { sleep: '睡眠', chores: '雜務', work: '約定工時', overtime: '加班', break: '午休', commute: '通勤', free: '自由' },
      source: '已從職缺帶入（請確認標示的欄位）：',
      prefilled: '已帶入',
      perDay: ' / 天',
      // 年收：以「萬日圓」显示，保留一位小数
      annual: (v) => (v / 10000).toLocaleString('zh-TW', { maximumFractionDigits: 1 }) + ' 萬日圓',
      over24: (h) => `一天合計超過 24 小時（+${h}），請確認輸入的數值`,
      // 计算结果下方的提醒（src/calculator/calc-core.js）
      warn: {
        fixedUnderpaid: (rate, legal) => `固定加班費換算約每小時 ${rate} 日圓；底薪時薪 × 1.25 約為 ${legal} 日圓（日本《勞動基準法》第37條：加班須加成 25% 以上）。`,
        fixedOtOver45: (h) => `固定加班每月 ${h} 小時：${over36(h)}`,
        actualOt80: (h) => `實際加班每月 ${h} 小時：日本厚生勞動省的過勞職災認定基準，為發病前 2 至 6 個月平均每月 80 小時。`,
        actualOt45: (h) => `實際加班每月 ${h} 小時：${over36(h)}`,
        unpaidOt: (h) => `每月約有 ${h} 小時的加班未計入加班費。`,
        holidaysLow: (d) => `全年休假日 ${d} 天：以每日 8 小時、每週 40 小時的法定工時計算，下限約為 105 天。`,
        fixedOtUnused: '實際加班少於固定加班時數；固定加班費仍依約定時數給付。',
        littleFree: (h) => `上班日每天的自由時間約 ${h} 小時。`,
        belowMinWage: (hourly, min) => `「月薪 − 固定加班費」換算時薪約 ${hourly} 日圓，低於輸入的最低工資 ${min} 日圓（日本《最低工資法》規定工資不得低於各地區的最低工資）。`,
        nearMinWage: (hourly, min) => `「月薪 − 固定加班費」換算時薪約 ${hourly} 日圓，在最低工資 ${min} 日圓的 105% 以內。計算最低工資時，通勤津貼、家庭津貼等不計入。`,
      },
    },
  };

  if (typeof module === 'object' && module.exports) module.exports = KJR;
})(typeof globalThis !== 'undefined' ? globalThis : this);
