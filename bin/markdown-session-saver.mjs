#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import process from "node:process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const TOOL_DIR = path.dirname(path.dirname(__filename));

function usage() {
  return `markdown-session-saver

Usage:
  mss save "作業メモ"
  mss save --title "今日の作業" --summary "決定事項" --next "次にやること"
  mss save --stdin --title "長文ログ"

Options:
  --dir <path>      保存先ディレクトリ
  --date <date>    YYYY-MM-DD形式の日付
  --title <text>   セクション見出し
  --summary <text> 要約
  --decision <text> 決定事項。複数指定可
  --file <path>    作成・変更したファイル。複数指定可
  --next <text>    次にやること。複数指定可
  --stdin          標準入力から本文を読む
  --dry-run        ファイルを書かずに出力内容を表示
  --help           ヘルプを表示
`;
}

function parseArgs(argv) {
  const args = {
    command: "save",
    bodyParts: [],
    decisions: [],
    files: [],
    next: [],
    stdin: false,
    dryRun: false,
  };

  const tokens = [...argv];
  if (tokens[0] && !tokens[0].startsWith("-")) {
    args.command = tokens.shift();
  }

  while (tokens.length) {
    const token = tokens.shift();
    if (token === "--help" || token === "-h") args.help = true;
    else if (token === "--stdin") args.stdin = true;
    else if (token === "--dry-run") args.dryRun = true;
    else if (token === "--dir") args.dir = requireValue(token, tokens);
    else if (token === "--date") args.date = requireValue(token, tokens);
    else if (token === "--title") args.title = requireValue(token, tokens);
    else if (token === "--summary") args.summary = requireValue(token, tokens);
    else if (token === "--decision") args.decisions.push(requireValue(token, tokens));
    else if (token === "--file") args.files.push(requireValue(token, tokens));
    else if (token === "--next") args.next.push(requireValue(token, tokens));
    else if (token.startsWith("-")) throw new Error(`Unknown option: ${token}`);
    else args.bodyParts.push(token);
  }

  return args;
}

function requireValue(option, tokens) {
  const value = tokens.shift();
  if (!value || value.startsWith("--")) {
    throw new Error(`${option} requires a value`);
  }
  return value;
}

function todayLocal() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function validateDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error("--date must be YYYY-MM-DD");
  }
  return date;
}

function expandHome(input) {
  if (!input) return input;
  if (input === "~") return os.homedir();
  if (input.startsWith("~/")) return path.join(os.homedir(), input.slice(2));
  return input;
}

async function exists(target) {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

async function defaultOutputDir() {
  const cwd = process.cwd();
  const workspaceDaily = path.join(cwd, "Codex", "codex", "40_operations", "daily", "codex-sessions");
  if (await exists(path.dirname(workspaceDaily))) return workspaceDaily;
  return path.join(cwd, "sessions");
}

async function readStdin() {
  if (process.stdin.isTTY) return "";
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString("utf8").trim();
}

function listBlock(items) {
  if (!items.length) return "- なし";
  return items.map((item) => `- ${item}`).join("\n");
}

function buildEntry(args, body) {
  const title = args.title || "作業ログ";
  const lines = [
    "",
    `## ${title}`,
    "",
    `- 記録時刻: ${new Date().toISOString()}`,
    "",
    "### 要約",
    args.summary ? `- ${args.summary}` : "- なし",
    "",
    "### 本文",
    body || "なし",
    "",
    "### 決定事項",
    listBlock(args.decisions),
    "",
    "### 作成・変更したファイル",
    listBlock(args.files),
    "",
    "### 次にやること",
    listBlock(args.next),
    "",
  ];
  return lines.join("\n");
}

async function ensureDailyFile(file, date) {
  if (await exists(file)) return;
  const header = [`# ${date} セッションログ`, "", "このファイルは markdown-session-saver により作成されました。", ""].join("\n");
  await fs.writeFile(file, header);
}

async function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.help) {
    process.stdout.write(usage());
    return 0;
  }
  if (args.command !== "save") {
    throw new Error(`Unknown command: ${args.command}`);
  }

  const date = validateDate(args.date || todayLocal());
  const outputDir = path.resolve(expandHome(args.dir) || await defaultOutputDir());
  const outputFile = path.join(outputDir, `${date}.md`);
  const stdinBody = args.stdin ? await readStdin() : "";
  const body = [args.bodyParts.join(" "), stdinBody].filter(Boolean).join("\n\n").trim();
  const entry = buildEntry(args, body);

  if (args.dryRun) {
    process.stdout.write(entry);
    return 0;
  }

  await fs.mkdir(outputDir, { recursive: true });
  await ensureDailyFile(outputFile, date);
  await fs.appendFile(outputFile, entry);
  process.stdout.write(`Saved: ${outputFile}\n`);
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  run().catch((err) => {
    process.stderr.write(`${err.message}\n`);
    process.exitCode = 1;
  });
}

export { buildEntry, parseArgs, run, validateDate };
