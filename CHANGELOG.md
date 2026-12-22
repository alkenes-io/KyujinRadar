# Changelog

## 0.5.0

- English UI for English browsers, and Traditional Chinese (Taiwan) UI for zh-TW / zh-HK / zh-MO browsers. Other languages still show Japanese.
- Language menu on the scan card and in the simulator. It follows the browser by default; the choice is saved locally (new `storage` permission).
- Neutral English store name: "Japanese Job Posting Checker".
- Overtime notes now compare the monthly and yearly 36協定 limits separately (45 h/month is at the monthly limit, but 540 h/year is over the yearly one).
- Plainer wording in the Japanese store summary.

## 0.4.0

- Japanese UI, now the default language. Chinese browsers still show Simplified Chinese.
- UI text moved to `src/locales/` (one file per language).
- Header buttons on the scan card now use icons of the same size.
- Salary ranges are now found when 「月給」 is a heading on its own line (e.g. 「＜月給＞」) and the amount is on the next line.
- Japanese README (`README.ja.md`), linked from the top of `README.md`.

## 0.3.0

- First public release: scan a job posting on any site, highlight items by level, and compare offers in the hourly wage simulator.
