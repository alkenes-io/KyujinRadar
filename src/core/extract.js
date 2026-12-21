/**
 * KyujinRadar — 从求人票文本里提取计算器要用的数字（尽力而为，提取不到就留空让用户填）
 */
(function (root) {
  'use strict';
  const KJR = (root.KJR = root.KJR || {});

  const YEN = '((?:\\d{1,3}(?:,\\d{3})+|\\d+(?:\\.\\d+)?)(?:\\s*万\\s*(?:\\d{1,4})?)?)\\s*円';

  function first(text, re) {
    const m = text.match(re);
    return m || null;
  }

  /**
   * @param {string} rawText
   * @param {import('./engine').Hit[]} [hits] 已有命中（可复用固定残业、休日、加班的判定结果）
   * @returns {Object} 计算器参数（只包含提取到的字段）
   */
  function extractOffer(rawText, hits) {
    const text = KJR.normalizeWidth(rawText);
    hits = hits || KJR.findHits(rawText);
    const out = {};
    const byRule = (id) => hits.find((h) => h.ruleId === id);

    // 月薪（取下限）。「月給25万円」「月給:242,060円」「月給 430,000円~」「＜月給＞（换行）301,000円~」
    // 跳过试用 / 研修期间的月薪（如「試用期間3ヶ月：月給20万円」）
    let m;
    const monthlyRe = /月給\s*[>＞》】」\])）]?\s*[:：]?\s*(?:約)?\s*((?:\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)(?:\s*万\s*(?:\d{1,4})?)?)\s*(?:円|万)/g;
    while ((m = monthlyRe.exec(text)) !== null) {
      const before = text.slice(Math.max(0, m.index - 25), m.index);
      if (/試用|研修|見習/.test(before.split('\n').pop())) continue;
      let raw = m[1];
      if (/万$/.test(m[0]) && !/万/.test(raw)) raw += '万';
      const v = KJR.parseYen(raw);
      if (v && v >= 50000 && v <= 5000000) { out.monthly = v; break; }
    }
    // 「200,000円 - 340,000円 月給」（Indeed 的写法：金额在前）
    if (!out.monthly) {
      m = first(text, /((?:\d{1,3}(?:,\d{3})+))\s*円[^。\n]{0,20}?月給/);
      if (m) {
        const v = KJR.parseYen(m[1]);
        if (v && v >= 50000 && v <= 5000000) out.monthly = v;
      }
    }
    // 年俸制 → 除以12
    if (!out.monthly) {
      m = first(text, /年俸(?:制)?\s*[:：]?\s*((?:\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*万?)\s*円?/);
      if (m) {
        const yearly = KJR.parseYen(m[1].replace(/\s/g, ''));
        if (yearly && yearly >= 1000000) out.monthly = Math.round(yearly / 12);
      }
    }

    // 固定残业时长
    const fo = byRule('fixed-ot-hours') || byRule('fixed-ot-hours-rev');
    if (fo) {
      const h = parseFloat(fo.ruleId === 'fixed-ot-hours' ? fo.groups[1] : fo.groups[0]);
      if (h > 0) out.fixedOtHours = h;
    }
    // 固定残业代金额
    m = first(text, new RegExp('(?:固定残業|みなし残業|見込み?残業|定額残業|時間外手当として)代?[^。\\n]{0,15}?' + YEN))
      || first(text, new RegExp('時間分[^。\\n]{0,10}?(?:月)?' + YEN));
    if (m) {
      const v = KJR.parseYen(m[1]);
      if (v && v >= 1000 && v < 1000000) out.fixedOtAmount = v;
    }

    // Hello Work：只有「基本給」+「固定残業代」分栏时，月薪 = 基本給 + 固定残业代
    if (!out.monthly) {
      m = first(text, new RegExp('基本給[^。\\n]{0,14}?' + YEN));
      if (m) {
        const v = KJR.parseYen(m[1]);
        if (v && v >= 50000 && v <= 5000000) out.monthly = v + (out.fixedOtAmount || 0);
      }
    }

    // 年间休日
    const hol = byRule('annual-holidays');
    if (hol) out.holidays = parseInt(hol.groups[0], 10);

    // 平均加班
    const avg = byRule('ot-average') || byRule('ot-average-rev');
    if (avg) {
      const g = avg.ruleId === 'ot-average' ? avg.groups.slice(1) : avg.groups;
      const v = parseFloat(g[1] || g[0]);
      if (v >= 0) out.actualOt = v;
    } else if (byRule('no-ot')) {
      out.actualOt = 0;
    }

    // 奖金月数
    const bonus = hits.find((h) => h.ruleId === 'bonus' && (h.groups[1] || h.groups[2]));
    if (bonus) out.bonusMonths = parseFloat(bonus.groups[1] || bonus.groups[2]);

    // 每日所定工时：先找「実働/所定労働時間 N時間」，再用「9:00~18:00」减休息
    m = first(text, /(?:実働|所定労働時間)\s*[:：]?\s*(\d{1,2}(?:\.\d+)?)\s*時間/);
    let brk = null;
    const bm = first(text, /休憩(?:時間)?\s*[:：]?\s*(?:(\d{2,3})\s*分|(\d(?:\.\d+)?)\s*時間)/);
    if (bm) brk = bm[1] ? parseInt(bm[1], 10) : Math.round(parseFloat(bm[2]) * 60);
    if (m) {
      out.hoursPerDay = parseFloat(m[1]);
    } else {
      const t = first(text, /(\d{1,2}):(\d{2})\s*[〜~\-ー－]\s*(\d{1,2}):(\d{2})/);
      if (t) {
        const span = (+t[3] * 60 + +t[4]) - (+t[1] * 60 + +t[2]);
        if (span > 180 && span < 16 * 60) {
          const b = brk != null ? brk : 60;
          out.hoursPerDay = Math.round(((span - b) / 60) * 100) / 100;
        }
      }
    }
    if (brk != null && brk >= 0 && brk <= 180) out.breakMinutes = brk;

    return out;
  }

  KJR.extractOffer = extractOffer;
  if (typeof module === 'object' && module.exports) module.exports = KJR;
})(typeof globalThis !== 'undefined' ? globalThis : this);
