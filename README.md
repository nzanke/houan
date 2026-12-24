# 国会法案一覧
国会ごとの法案を、種別・会派の賛否・委員会の審議回数・主管省庁・継続審議の経過・会議録・成立当時の報道つきで一覧にするサイト。

- 公開ページ: https://nzanke.github.io/houan/
- `scripts/collect.py 回次` 公式サイトと会議録APIから取得 → `data/sessions/`
- `scripts/news.py 回次` 成立前後の記事を検索 → `data/news/`（呼び名は `scripts/aliases.json`）
- `scripts/build.py` 画面用の `docs/data/` を作る
- 重要広範議案は推定。手で直すときは `data/juyo_manual.json` に `{"閣法-217-1": {"juyo": true, "note": "根拠"}}` の形で書く
