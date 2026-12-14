# 教室シラバス

法政大学市ヶ谷キャンパスの2026年度秋学期を対象とした非公式サイトです。曜日・時限を選び、教室ごとの授業や空き教室候補を検索できます。

[教室シラバスを開く](https://suzuran122124.github.io/kyoshitsu-syllabus/)

## ローカルで開く

リポジトリのルートを VS Code で開き、ターミナルで次のコマンドを実行します。

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory docs
```

ブラウザで [ローカルプレビュー](http://127.0.0.1:8765/) を開きます。

## ファイル構成

| パス | 内容 |
| --- | --- |
| `docs/index.html` | サイトのトップページ |
| `docs/style.css` | レイアウト、色、文字サイズ |
| `docs/app.js` | キャンパス・曜日・時限・教室の画面切り替え |
| `docs/data/` | 公開版の検索データ |
| `docs/assets/` | 校舎写真、案内図、キャラクター画像 |
| `docs/.nojekyll` | 静的ファイルをそのまま配信する設定 |

## GitHub Pages

公開設定は **Deploy from a branch** を選び、`main` ブランチの `/docs` を配信元にします。HTML・CSS・JavaScriptの静的サイトなので、GitHub Actionsのカスタム設定は不要です。[GitHub Pagesの公開元の設定](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## データと素材の出典

授業データは提供された「法政シラバス.xlsx」の2026年度秋学期分をもとにしています。公式原本は未照合です。空き教室候補は取り込み済みの授業予定に基づくため、補講・試験・教室変更などの実際の利用状況は大学の案内をご確認ください。[法政大学の公式シラバス](https://syllabus.hosei.ac.jp/web/show.php?nendo=2026&t_mode=pc)

校舎写真と階別図面は提供資料を使用しています。えこぴょんは法政大学の公式キャラクターです。写真、図面、キャラクターの権利はそれぞれの権利者に帰属します。[法政大学の校舎・施設案内](https://www.hosei.ac.jp/ichigaya/gaiyo/shisetsu/) · [法政大学環境センターのキャラクター紹介](https://www.hosei.ac.jp/kankyoukenshou/kyouikukenkyu/characters/)
