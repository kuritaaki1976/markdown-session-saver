import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { buildEntry, parseArgs, run, validateDate } from "../bin/markdown-session-saver.mjs";

test("parseArgs collects repeated fields", () => {
  const args = parseArgs([
    "save",
    "本文",
    "--title",
    "終了記録",
    "--decision",
    "Aを採用",
    "--decision",
    "Bは保留",
    "--file",
    "README.md",
    "--next",
    "テスト追加",
  ]);

  assert.equal(args.command, "save");
  assert.equal(args.title, "終了記録");
  assert.deepEqual(args.decisions, ["Aを採用", "Bは保留"]);
  assert.deepEqual(args.files, ["README.md"]);
  assert.deepEqual(args.next, ["テスト追加"]);
  assert.deepEqual(args.bodyParts, ["本文"]);
});

test("validateDate accepts only YYYY-MM-DD", () => {
  assert.equal(validateDate("2026-06-06"), "2026-06-06");
  assert.throws(() => validateDate("2026/06/06"), /YYYY-MM-DD/);
});

test("buildEntry creates expected markdown sections", () => {
  const entry = buildEntry({
    title: "今日のまとめ",
    summary: "小ツールを作成",
    decisions: ["依存なし"],
    files: ["bin/markdown-session-saver.mjs"],
    next: ["README確認"],
  }, "本文です");

  assert.match(entry, /## 今日のまとめ/);
  assert.match(entry, /### 要約/);
  assert.match(entry, /- 小ツールを作成/);
  assert.match(entry, /### 本文/);
  assert.match(entry, /本文です/);
  assert.match(entry, /- 依存なし/);
});

test("run saves a daily markdown file", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "mss-"));
  try {
    await run([
      "save",
      "作業ログ本文",
      "--dir",
      dir,
      "--date",
      "2026-06-06",
      "--title",
      "保存テスト",
      "--summary",
      "保存できる",
    ]);
    const saved = await readFile(path.join(dir, "2026-06-06.md"), "utf8");
    assert.match(saved, /# 2026-06-06 セッションログ/);
    assert.match(saved, /## 保存テスト/);
    assert.match(saved, /作業ログ本文/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
