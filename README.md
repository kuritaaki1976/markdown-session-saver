# Markdown Session Saver

今日の作業ログを `YYYY-MM-DD.md` に追記する、小さな依存なしCLIです。

## できること

- 日付ごとのMarkdownファイルを自動作成します。
- 要約、本文、決定事項、変更ファイル、次にやることを同じ形式で保存します。
- 標準入力にも対応するため、長いログや別ツールの出力も流し込めます。

## 使い方

```bash
node bin/markdown-session-saver.mjs save "今日の作業メモ"
```

保存先を指定する場合:

```bash
node bin/markdown-session-saver.mjs save \
  --dir ./sessions \
  --date 2026-06-06 \
  --title "終了記録" \
  --summary "READMEとCLIを作成" \
  --decision "依存なしで作る" \
  --file "91_tools/markdown-session-saver/bin/markdown-session-saver.mjs" \
  --next "GitHub公開用のリポジトリ名を決める" \
  "markdown-session-saver の初版を作成した"
```

長文を標準入力から保存する場合:

```bash
pbpaste | node bin/markdown-session-saver.mjs save --stdin --title "チャット要約"
```

## 既定の保存先

カレントディレクトリに `Codex/codex/40_operations/daily/` がある場合:

```text
Codex/codex/40_operations/daily/codex-sessions/YYYY-MM-DD.md
```

ない場合:

```text
sessions/YYYY-MM-DD.md
```

## テスト

```bash
npm test
```

## GitHub公開メモ

このフォルダだけを切り出せば、単体の小さなCLIリポジトリとして公開できます。

```bash
cd 91_tools/markdown-session-saver
npm test
git init
git add .
git commit -m "feat: add markdown session saver"
```
