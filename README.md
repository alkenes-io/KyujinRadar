# KyujinRadar 求人信息检查

**简体中文** | [日本語](README.ja.md)

**[从 Chrome 应用商店安装](https://chromewebstore.google.com/detail/gmfolbiaiibabniceigfdcoklblhjpeo)**

帮助阅读日本求人票的 Chrome 插件。点一下图标，扫描当前网页正文，用纯本地正则找出固定残业、年间休日、雇佣形态等条目，在原文上红/黄/绿高亮，并在右下角浮出汇总卡片；另附 Offer 真实时薪计算器。

- **全网通用**：不针对任何招聘网站写 DOM 解析规则，只读文本节点，网站改版不影响使用。已在 doda、マイナビ転職、エン転職、ハローワーク、Green、Indeed 的真实求人页上验证过扫描范围（见 [docs/research-notes.md](docs/research-notes.md)）。
- **完全本地**：不联网、不上传，不申请任何网站的常驻权限（只用 `activeTab`）。
- **上下文截取**：命中后自动带出前后约 18 个字，比如命中「固定残業代」会连同「（7万円／45時間分）を含む」一起显示。
- **不下结论**：卡片里每条分成「原文」（页面截取的片段）和「说明」（用语定义、相关法规），不写建议，也不推测企业情况。

![sample](docs/screenshot-sample.png)

## 安装（开发版）

1. 打开 `chrome://extensions`，右上角打开「开发者模式」
2. 「加载已解压的扩展程序」→ 选择本文件夹（含 `manifest.json` 的那一层）
3. 打开任意求人页面，点工具栏里的雷达图标，或按 `Alt+Shift+K`

本地 HTML 文件需要在扩展详情里打开「允许访问文件网址」。

## 用法

| 操作 | 效果 |
|---|---|
| 点图标 / `Alt+Shift+K` | 扫描并高亮；再点一次 = 重新扫描（适合翻页或动态加载后） |
| 先选中一段文字再点图标 | 只扫描选中部分 |
| 点卡片里的「高危 / 需核实 / 加分」 | 只看该等级 |
| 点某条命中 | 滚动到原文并闪烁；同一条命中多处时依次跳转。原文在页面内的独立滚动区域里（如 Indeed 右侧详情栏）时，只滚动该区域 |
| ◐ | 暂时隐藏/显示页面上的高亮 |
| ▾ / 拖动标题栏 | 折叠卡片 / 移动卡片位置 |
| ✕ | 关闭卡片并完全还原页面 |
| 「¥ 用这份求人算真实时薪」 | 把扫描到的月薪、固定残业、年间休日等带入计算器 |
| 右键图标「打开 Offer 真实时薪计算器」 | 直接打开计算器 |

**等级**：🔴 高危｜🟡 需核实｜🟢 加分。页面没有写的常见项目（年间休日、月均加班、固定残业时长等）也会列出，「原文」处显示「页面中未找到相关记载」。

## Offer 真实时薪与自由时间计算器

按加班、午休、通勤在内的全部占用时间计算时薪：

- **名义时薪**：年收 ÷ 合同所定工时
- **实际时薪**：年收 ÷（所定 + 实际加班）
- **真实时薪**：年收 ÷（所定 + 加班 + 午休 + 通勤），另给出到手（粗估）版本
- **自由时间**：工作日每天、平均每周、占清醒时间的比例，并画出一个工作日的 24 小时分配

自动计算超出固定残业部分的加班费（月 60h 内 ×1.25，超过 ×1.5）。在固定残业代单价低于基本給时薪×1.25、低于填写的最低工资、加班达到 45h/80h、年间休日少于 105 天等情况下，列出对应数值和法规。最多 3 个 Offer 并排，数据只保存在本机。从求人票带入时，优先填进还没改过的空白列。

从扫描卡片点「¥ 用这份求人算真实时薪」会带入提取到的月薪、固定残业代/时长、年间休日、月均加班、奖金月数、每日工时、午休（黄色标出「已带入」，请核对）。

![calculator](docs/screenshot-calculator.png)

## 扫描范围

1. 有选中文字（≥20 字）→ 只扫选中部分
2. 否则，**自动识别求人正文**：找出「仕事内容・給与・勤務地・休日…」等字段名种类最集中的最小区域（按种类而不是次数统计，推荐卡片里重复的「職種・勤務地」不会干扰），再向上扩到职位介绍，遇到有独立滚动条的区域（如 Indeed 右侧详情栏）、「ほかの求人」「おすすめ」之类的标题、链接很多的区域或文字量暴增时停止
3. 识别不出来时，用足够长的 `<main>` / `<article>`，再不行用整个 `body`

非选中模式下始终跳过：`nav / footer / aside`、面包屑（类名或「>」分隔的链接串）、「この企業が募集中のほかの求人」「まだ見ていない求人」等相关/推荐区块、所有链接文字、隐藏元素、输入框、脚本样式，以及插件自己的卡片。块级元素之间插入换行，正则不会跨段落误匹配。

**无法扫描**：`chrome://` 页面、Chrome 网上应用店、Chrome 内置 PDF 查看器（PDF 版求人票请复制文字到网页或用选中扫描）。跨域 iframe 内的内容暂不扫描。

## 架构

```
manifest.json                 MV3；权限：activeTab, scripting, contextMenus
src/background/service-worker.js   点击图标时注入内容脚本、角标、右键菜单、打开计算器
src/locales/                  界面文案：ja.js 日语、zh.js 简体中文、zh-TW.js 繁体中文（台湾）、en.js 英文，键名一致
src/shared/i18n.js            按浏览器语言选文案：英文、繁体中文、简体中文各用对应文案，其他显示日语
src/shared/normalize.js       全角→半角（一字换一字，保证高亮位置不偏移）、日元金额解析
src/rules/rules.js            规则库（正则 + 数值判定）
src/core/engine.js            纯函数：匹配、去重、上下文截取、缺失项检查、分组统计
src/core/extract.js           从正文提取月薪/固定残业/休日等，供计算器预填
src/content/dom-scan.js       收集文本节点、包裹 <mark> 高亮、清除
src/content/panel.js          Shadow DOM 悬浮卡片
src/content/main.js           内容脚本入口：KJR.run()
src/calculator/               Offer 真实时薪与自由时间计算器（扩展内页面）
tests/                        Node 单元测试 + 样例求人页 + Playwright 端到端检查
docs/                         调研笔记、规则一览
```

- 界面语言：日语（默认）、简体中文、繁体中文（台湾）和英文。界面文案在 `src/locales/`，商店名称和简介在 `_locales/`。加一种语言：照着 `ja.js` 多放一个文件，再加进 `service-worker.js` 的注入列表、`calculator.html`、`i18n.js` 的语言判断和 `panel.js` 的字体表。
- 语言：纯 JavaScript（ES2020+，无构建步骤、无依赖），可以直接加载。
- 核心逻辑（`normalize / rules / engine / extract / calc-core`）不依赖 DOM，在 Node 里直接测试。
- 内容脚本挂在 `globalThis.KJR` 命名空间下，运行在扩展的隔离环境，不污染网页。

## 改规则

规则都在 `src/rules/rules.js`，一条规则长这样：

```js
{
  id: 'annual-holidays',
  level: 'yellow',               // 默认等级
  cat: 'holiday',
  re: /(?:年間休日数?|年休)\s*(\d{2,3})\s*日/,
  judge: (m) => +m[1] < 105 ? { level: 'red', label: X.holidaysLow(m[1]) } : {},
}
```

标题和说明不写在规则里，按规则 ID 写在 `src/locales/` 各语言文件的 `rules` 里；带数值的标题是 `ruleText`（上面的 `X`）里的函数。

- 文本已做全角→半角，正则里数字写半角即可。
- 间隔用 `[^。\n]{0,N}?`，避免跨句。
- `judge` 返回 `null` = 这次匹配作废；返回对象可改等级/标题/说明。
- 改完跑 `npm test`，再用 `bash tools/gen_rules_doc.sh` 更新 `docs/rules.md`。

## 测试

```bash
npm test                 # 规则与引擎单元测试（Node 18+）
npm run test:e2e         # 无头浏览器打开 tests/fixtures/ 里的样例页，检查扫描范围、高亮、卡片、还原和计算器（需 Python playwright；用本机 Chrome 时设置环境变量 CHROME_PATH）
```

## 依据

规则依据和各平台正文写法的调研见 [docs/research-notes.md](docs/research-notes.md)，完整规则表见 [docs/rules.md](docs/rules.md)。

## 隐私

不收集、不上传任何数据，详见 [PRIVACY.md](PRIVACY.md)。

## 许可

[MIT License](LICENSE)

## 免责

本工具仅根据页面文字做模式匹配，可能误报或漏报，不构成法律意见。计算器的到手金额为粗估。

本项目由 AI（Claude）协助开发。
