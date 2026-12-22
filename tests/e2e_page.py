"""
页面端到端检查（开发用，不打包进扩展）。
在无头 Chrome 里打开样例页，按 background 的顺序注入内容脚本，运行扫描并截图。

用法：python3 tests/e2e_page.py [输出目录]
界面语言：默认日语；设置环境变量 KJR_LOCALE（如 en-US、zh-TW、zh-CN）可换
依赖：pip install playwright，再运行 playwright install chromium；或设置 CHROME_PATH 指向本机 Chrome
"""
import json
import os
import pathlib
import sys
from urllib.parse import quote

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'tests' / 'out'
LOCALE = os.environ.get('KJR_LOCALE', 'ja-JP')
OUT.mkdir(parents=True, exist_ok=True)

FILES = [
    'src/locales/zh.js', 'src/locales/zh-TW.js', 'src/locales/ja.js', 'src/locales/en.js', 'src/shared/i18n.js', 'src/shared/normalize.js', 'src/rules/rules.js', 'src/core/engine.js', 'src/core/extract.js',
    'src/content/dom-scan.js', 'src/content/panel.js', 'src/content/main.js',
]


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROME_PATH') or None, headless=True)
        page = browser.new_page(locale=LOCALE, viewport={'width': 1280, 'height': 900})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto((ROOT / 'tests/fixtures/sample-page.html').as_uri())
        for f in FILES:
            page.add_script_tag(path=str(ROOT / f))
        res = page.evaluate('() => KJR.run()')
        params = page.evaluate("""() => {
            const c = KJR.dom.collect();
            const p = KJR.extractOffer(c.text);
            p.title = document.title; p.url = 'https://example.com/job/1';
            return p;
        }""")
        marks = page.evaluate("""() => Array.from(document.querySelectorAll('mark.kjr-mark')).map(m => [m.className.replace('kjr-mark ',''), m.textContent])""")
        groups = page.evaluate("""() => {
            const host = document.getElementById('kjr-host');
            return Array.from(host.shadowRoot.querySelectorAll('.item')).map(i => i.className + ' :: ' + i.querySelector('.label').textContent);
        }""")
        removed_ui = page.evaluate("() => { const r = document.getElementById('kjr-host').shadowRoot; return ['.grade', '.secondary'].filter(q => r.querySelector(q)).concat(Array.from(r.querySelectorAll('button')).map(b => b.textContent).filter(t => t === '⚙')); }")
        stats = page.evaluate("() => document.getElementById('kjr-host').shadowRoot.querySelector('.stats').textContent")
        page.screenshot(path=str(OUT / 'sample-page.png'))

        # 点击第一条，确认能跳转并闪烁
        page.evaluate("() => document.getElementById('kjr-host').shadowRoot.querySelector('button.item').click()")
        page.wait_for_timeout(300)
        flashed = page.evaluate("() => document.querySelectorAll('mark.kjr-flash').length")

        # エン転職风格：推荐卡片里重复的「職種・勤務地・給与」比正文还多，正文仍应被识别
        ep = browser.new_page(locale=LOCALE, viewport={'width': 1280, 'height': 900})
        ep.on('pageerror', lambda e: errors.append('en: ' + str(e)))
        ep.goto((ROOT / 'tests/fixtures/en-like-page.html').as_uri())
        for f in FILES:
            ep.add_script_tag(path=str(ROOT / f))
        en_like = ep.evaluate("""() => { KJR.run(); const all = Array.from(document.querySelectorAll('mark.kjr-mark'));
            return { scope: KJR.dom.pickScope().kind, total: all.length, outside: all.filter(m => !m.closest('.posting')).map(m => m.textContent) }; }""")
        ep.close()

        # 左右分割布局（类似 Indeed）：只扫右侧详情栏；点条目时只滚动详情栏，整个页面不动
        sp = browser.new_page(locale=LOCALE, viewport={'width': 1280, 'height': 800})
        sp.on('pageerror', lambda e: errors.append('split: ' + str(e)))
        sp.goto((ROOT / 'tests/fixtures/split-pane-page.html').as_uri())
        for f in FILES:
            sp.add_script_tag(path=str(ROOT / f))
        sp.evaluate('() => KJR.run()')
        sp.evaluate('() => window.scrollTo(0, 400)')
        sp.wait_for_timeout(200)
        split_marks_in_list = sp.evaluate("() => document.querySelectorAll('.list mark.kjr-mark').length")
        n_items = sp.evaluate("() => document.getElementById('kjr-host').shadowRoot.querySelectorAll('button.item').length")
        split = []
        for i in range(n_items):
            sp.evaluate(f"() => document.getElementById('kjr-host').shadowRoot.querySelectorAll('button.item')[{i}].click()")
            sp.wait_for_timeout(900)
            split.append(sp.evaluate("""() => { const m = document.querySelector('mark.kjr-flash'); const d = document.getElementById('detail').getBoundingClientRect(); const r = m.getBoundingClientRect();
                return { y: window.scrollY, visible: r.top >= d.top && r.bottom <= d.bottom }; }"""))
        sp.close()
        split_ok = split_marks_in_list == 0 and n_items >= 5 and all(x['y'] == 400 and x['visible'] for x in split)

        # 关闭后应完全恢复原文
        before_text = page.evaluate("() => document.querySelector('main').innerText")
        page.evaluate('() => KJR.close()')
        after = page.evaluate("() => ({marks: document.querySelectorAll('mark.kjr-mark').length, host: !!document.getElementById('kjr-host'), text: document.querySelector('main').innerText})")

        # 计算器：用扫描结果预填，再加一列对比
        calc = browser.new_page(locale=LOCALE, viewport={'width': 1280, 'height': 1500})
        # 模拟 chrome.storage，让语言选单像在扩展里一样显示
        calc.add_init_script("window.chrome = Object.assign(window.chrome || {}, { storage: { local: { get: async () => ({}), set: async () => {} }, onChanged: { addListener() {} } } });")
        calc.on('pageerror', lambda e: errors.append('calc: ' + str(e)))
        calc.goto((ROOT / 'src/calculator/calculator.html').as_uri() + '#' + quote(json.dumps(params, ensure_ascii=False)))
        calc.wait_for_timeout(200)
        calc.click('#add')
        calc.fill('.col[data-i="1"] input[name="monthly"]', '280000')
        calc.fill('.col[data-i="1"] input[name="holidays"]', '125')
        calc.fill('.col[data-i="1"] input[name="actualOt"]', '10')
        calc.wait_for_timeout(100)
        lang_options = calc.evaluate("() => Array.from(document.querySelectorAll('#lang option')).map(o => o.value)")
        calc_state = calc.evaluate("""() => Array.from(document.querySelectorAll('.col')).map(c => ({
            name: c.querySelector('.name').value,
            real: c.querySelector('[data-r=hourlyReal]').textContent,
            prefilled: Array.from(c.querySelectorAll('.field.prefilled input')).map(i => i.name + '=' + i.value),
            warns: Array.from(c.querySelectorAll('.warns li')).map(l => l.className + ':' + l.textContent),
        }))""")
        calc.screenshot(path=str(OUT / 'calculator.png'), full_page=True)

        # 「全部重置」后从求人票带入：应填进空白的 Offer A，而不是另开一列；改过的列不被覆盖
        calc_url = (ROOT / 'src/calculator/calculator.html').as_uri()
        hp = lambda t: '#' + quote(json.dumps({'title': t, 'monthly': 300000}, ensure_ascii=False))
        col_names = lambda: calc.evaluate("() => Array.from(document.querySelectorAll('.col .name')).map(e => e.value)")
        calc.click('#reset')
        calc.goto('about:blank'); calc.goto(calc_url + hp('求人X'))
        after_reset = col_names()
        calc.click('#reset'); calc.fill('.col input[name="monthly"]', '310000')
        calc.goto('about:blank'); calc.goto(calc_url + hp('求人Y'))
        after_edit = col_names()
        # doda 风格页面：面包屑、「这家公司的其他求人」、推荐卡片都不应被扫描
        noise = {}
        for variant in ('posting', 'fallback'):
            dp = browser.new_page(locale=LOCALE, viewport={'width': 1280, 'height': 1000})
            dp.on('pageerror', lambda e: errors.append('doda: ' + str(e)))
            dp.goto((ROOT / 'tests/fixtures/doda-like-page.html').as_uri())
            if variant == 'fallback':
                dp.evaluate("() => document.querySelectorAll('dl.detail dt').forEach(d => d.remove())")
            for f in FILES:
                dp.add_script_tag(path=str(ROOT / f))
            noise[variant] = dp.evaluate("""async () => { await KJR.run();
                const all = Array.from(document.querySelectorAll('mark.kjr-mark'));
                return { scope: KJR.dom.pickScope().kind, total: all.length,
                         outside: all.filter(m => m.closest('.crumbs-x,.otherJobs,.reco')).map(m => m.textContent) }; }""")
            if variant == 'posting':
                dp.screenshot(path=str(OUT / 'doda-like.png'), full_page=True)
            dp.close()

        browser.close()

    report = {
        'doda_like': noise, 'en_like': en_like, 'split_pane': {'ok': split_ok, 'items': len(split), 'marks_in_list': split_marks_in_list}, 'removed_ui_found': removed_ui, 'reset_fill': [after_reset, after_edit],
        'run': res, 'stats': stats, 'marks': marks, 'groups': groups,
        'params': params, 'calc': calc_state,
        'flashed': flashed, 'after_close': {'marks': after['marks'], 'host': after['host'], 'text_restored': after['text'] == before_text},
        'errors': errors,
    }
    print(json.dumps(report, ensure_ascii=False, indent=1))
    ok = (lang_options == ['auto', 'ja', 'en', 'zh-TW', 'zh'] and all(not v['outside'] and v['total'] >= 8 for v in noise.values()) and noise['posting']['scope'] == 'posting' and
          split_ok and en_like['scope'] == 'posting' and not en_like['outside'] and en_like['total'] >= 4 and not removed_ui and after_reset == ['求人X'] and after_edit == ['Offer A', '求人Y'] and len(calc_state) == 2 and calc_state[0]['prefilled'] and not errors and after['marks'] == 0 and not after['host'] and after['text'] == before_text and flashed >= 1)
    # 导航/侧栏/页脚/隐藏元素里的词不应出现
    texts = ' '.join(t for _, t in marks)
    for bad in ('残業なし', '業務委託', '年間休日140日', '年間休日125日', '残業月平均5時間'):
        if bad in texts:
            print('FAIL: picked up text outside main content:', bad)
            ok = False
    print('E2E', 'PASS' if ok else 'FAIL')
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
