#!/usr/bin/env bash
# 重新生成 docs/rules.md：bash tools/gen_rules_doc.sh
cd "$(dirname "$0")/.." || exit 1
{
  echo "# 规则一览（自动生成）"; echo
  echo "由 \`src/rules/rules.js\` 生成。带数值判定的规则（固定残业时长、年间休日、月均加班等）会按数值把等级改成红/黄/绿，表里是默认等级。"; echo
  echo "| 默认等级 | 分类 | 标题 | ID |"; echo "|---|---|---|---|"
  node -e "
globalThis.KJR_LANG='zh';require('./src/locales/zh.js');require('./src/shared/i18n.js');const K=require('./src/shared/normalize.js');require('./src/rules/rules.js');
for (const r of K.RULES) console.log('| '+({red:'🔴',yellow:'🟡',green:'🟢'}[r.level])+' | '+K.CATEGORIES[r.cat]+' | '+(typeof r.label==='function'?'（按命中词）':r.label)+' | \`'+r.id+'\` |');"
  echo; echo "页面级缺失项检查（仅当页面像求人票时）：未找到「超过部分另付」、固定残业代未写时长、未找到年间休日、未找到月均加班。"
} > docs/rules.md
