# 规则一览（自动生成）

由 `src/rules/rules.js` 生成。带数值判定的规则（固定残业时长、年间休日、月均加班等）会按数值把等级改成红/黄/绿，表里是默认等级。

| 默认等级 | 分类 | 标题 | ID |
|---|---|---|---|
| 🟡 | 薪资 | 固定残業（含时长） | `fixed-ot-hours` |
| 🟡 | 薪资 | 固定残業（含时长） | `fixed-ot-hours-rev` |
| 🟢 | 薪资 | 无固定残业代 | `fixed-ot-none` |
| 🟡 | 薪资 | 含固定残业代 / みなし残業 | `fixed-ot` |
| 🟢 | 薪资 | 超出部分另付加班费 | `ot-extra-paid` |
| 🟢 | 薪资 | 加班费全额支付 | `ot-full-paid` |
| 🔴 | 薪资 | 加班费不另付 / 含在薪资内 | `ot-not-paid` |
| 🟡 | 工时 | 裁量劳动制 / 视同工时 | `discretionary` |
| 🟡 | 薪资 | 管理监督者 | `kanri-kantoku` |
| 🔴 | 薪资 | 以管理职为由不付加班费 | `kanri-no-ot` |
| 🔴 | 薪资 | 完全提成（无底薪） | `full-commission` |
| 🟡 | 薪资 | 提成制 | `commission` |
| 🟡 | 薪资 | 收入示例 / 可达到的收入 | `income-example` |
| 🟡 | 薪资 | 薪资区间 | `salary-range-man` |
| 🟡 | 薪资 | 薪资区间 | `salary-range-yen` |
| 🟡 | 薪资 | 金额含各种手当 | `allowance-included` |
| 🟡 | 雇佣 | 试用 / 研修期待遇不同 | `trial-diff` |
| 🟢 | 雇佣 | 试用期同待遇 | `trial-same` |
| 🔴 | 雇佣 | 非雇佣（业务委托 / 个人事业主） | `gyomu-itaku` |
| 🟡 | 雇佣 | 派遣 | `haken` |
| 🟡 | 雇佣 | 有期合同 | `fixed-term` |
| 🟡 | 雇佣 | 正社员登用制度 | `seishain-touyo` |
| 🟢 | 雇佣 | 无期雇佣 | `muki` |
| 🟢 | 福利 | 社保完备 | `shakai-hoken` |
| 🔴 | 福利 | 无社保 | `no-shakai-hoken` |
| 🟡 | 工时 | 月均加班 | `ot-average` |
| 🟡 | 工时 | 月均加班 | `ot-average-rev` |
| 🟢 | 工时 | 基本不加班 | `no-ot` |
| 🟡 | 工时 | 36协定特别条款 | `special-clause-hours` |
| 🟡 | 工时 | 36协定特别条款 | `special-clause` |
| 🟡 | 工时 | 变形工时制 | `henkei` |
| 🔴 | 工时 | 单日实际劳动超8小时 | `long-day` |
| 🟡 | 休假 | 年间休日 | `annual-holidays` |
| 🟡 | 休假 | 「週休2日制」≠每周双休 | `shukyu-futsuka` |
| 🟢 | 休假 | 完全周休二日 / 土日祝休 | `kanzen-shukyu` |
| 🟡 | 休假 | 休日出勤 / 隔周周六 | `holiday-work` |
| 🟡 | 休假 | 有给休假取得率 | `paid-leave-rate` |
| 🟡 | 话术 | （按命中词） | `vague-spirit` |
| 🟡 | 话术 | 员工年龄构成的表述 | `young-staff` |
| 🟡 | 话术 | 大量 / 常年招聘 | `mass-hiring` |
| 🟡 | 话术 | 快速升职 / 干部候补 | `fast-promotion` |
| 🟡 | 话术 | 离职率 | `turnover` |
| 🟡 | 话术 | 定着率 | `retention` |
| 🟡 | 营业 | （按命中词） | `sales-hard` |
| 🟢 | 营业 | 无指标 / 无扫街 | `sales-soft` |
| 🔴 | 薪资 | 罚款 / 违约金 / 自掏腰包 | `penalty` |
| 🟡 | 薪资 | 费用自己负担 | `self-cost` |
| 🟢 | 福利 | 交通费全额 | `transport-paid` |
| 🟡 | 地点 | 有调动（転勤） | `transfer` |
| 🟢 | 地点 | 无调动 | `no-transfer` |
| 🟡 | 地点 | 变更范围：由公司决定 | `change-scope-wide` |
| 🟢 | 地点 | 「变更范围」：无 | `change-scope-none` |
| 🟡 | 薪资 | 奖金不确定 | `bonus-uncertain` |
| 🟢 | 薪资 | 有奖金 | `bonus` |
| 🟡 | 薪资 | 无加薪 | `no-raise` |
| 🟡 | 福利 | 无退职金 | `no-retirement` |
| 🟢 | 福利 | 有退职金 | `retirement` |
| 🟢 | 福利 | （按命中词） | `remote-flex` |
| 🟢 | 福利 | 住房补助 | `housing` |

页面级缺失项检查（仅当页面像求人票时）：未找到「超过部分另付」、固定残业代未写时长、未找到年间休日、未找到月均加班。
