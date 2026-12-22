# 隐私政策 / プライバシーポリシー / Privacy Policy

最后更新 / 最終更新 / Last updated: 2026-12-23

## 中文

KyujinRadar 求人排雷（以下简称「本插件」）不收集、不上传、不出售任何用户数据。

- **网页内容**：只有在你点击插件图标、按快捷键或在图标上使用右键菜单时，本插件才读取当前标签页的文字，并在你的浏览器内用本地正则表达式匹配。读取的内容不会发送到任何服务器。
- **计算器**：计算器里填写的数值，以及从求人页带入的标题和网址，保存在你本机浏览器的 localStorage 中，只供计算器下次打开时恢复。点计算器里的「全部重置」或卸载插件即可清除。
- **语言选择**：你手动选择的界面语言保存在本机浏览器的扩展存储（`chrome.storage.local`）中，卸载插件即清除。
- **网络**：本插件不发起任何网络请求，不使用第三方统计或分析服务，不加载远程代码。计算器页面中有一个指向厚生劳动省网站的链接，只有你点击时才会打开。
- **权限**：`activeTab` 和 `scripting` 用于在你主动操作时把扫描脚本注入当前页面；`contextMenus` 用于在插件图标的右键菜单里加入「打开 Offer 真实时薪计算器」；`storage` 只用于保存语言选择。本插件没有申请任何网站的常驻访问权限。

如有疑问，请在 GitHub 仓库提交 Issue：https://github.com/alkenes-io/KyujinRadar/issues

## 日本語

KyujinRadar（以下「本拡張機能」）は、ユーザーデータを収集・送信・販売しません。

- **ページの内容**：アイコンのクリック、ショートカットキー、アイコンの右クリックメニューを操作したときにのみ、表示中のタブのテキストを読み取り、ブラウザ内のローカル正規表現で照合します。読み取った内容をサーバーへ送信することはありません。
- **シミュレーター**：シミュレーターに入力した数値と、求人ページから取り込んだタイトル・URL は、お使いのブラウザの localStorage に保存され、次回シミュレーターを開いたときの復元にのみ使われます。シミュレーターの「すべてリセット」ボタンまたはアンインストールで消去されます。
- **表示言語**：手動で選んだ表示言語は、お使いのブラウザの拡張機能ストレージ（`chrome.storage.local`）に保存され、アンインストールで消去されます。
- **通信**：本拡張機能はネットワーク通信を行わず、第三者の解析サービスやリモートコードも使用しません。シミュレーターページには厚生労働省サイトへのリンクがあり、クリックしたときにのみ開きます。
- **権限**：`activeTab` と `scripting` は、ユーザーが操作したときに表示中のページへスキャン用スクリプトを挿入するために使います。`contextMenus` はアイコンの右クリックメニューに「時給シミュレーターを開く」を追加するため、`storage` は言語の選択を保存するためだけに使います。特定サイトへの常時アクセス権限は要求しません。

お問い合わせは GitHub の Issue からお願いします：https://github.com/alkenes-io/KyujinRadar/issues

## English

KyujinRadar ("the extension") does not collect, transmit or sell any user data.

- **Page content**: Only when you click the toolbar icon, press the keyboard shortcut or use the icon's context menu, the extension reads the text of the current tab and matches it with local regular expressions inside your browser. Nothing is sent to any server.
- **Hourly wage simulator**: Values you enter in the simulator, and the title and URL carried over from a job posting, are stored in your browser's localStorage only to restore the simulator next time. The simulator's "Reset all" button or uninstalling the extension clears them.
- **Display language**: The language you choose is stored in the extension's local storage in your browser (`chrome.storage.local`) and is removed when you uninstall the extension.
- **Network**: The extension makes no network requests, uses no third-party analytics and loads no remote code. The simulator page contains a link to the website of Japan's Ministry of Health, Labour and Welfare, opened only if you click it.
- **Permissions**: `activeTab` and `scripting` inject the scanning script into the current page when you act on it; `contextMenus` adds "Open the hourly wage simulator" to the icon's context menu; `storage` is used only to save your language choice. No persistent host permissions are requested.

Questions: please open an issue at https://github.com/alkenes-io/KyujinRadar/issues
