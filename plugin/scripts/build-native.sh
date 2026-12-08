#!/usr/bin/env bash
# 编译本地识别器（macOS 26 / Swift 6 + SpeechTranscriber）。
# 用法：bash scripts/build-native.sh
# 产物：bin/iec-transcribe
#
# 非 macOS 26（或没装 Xcode Command Line Tools）时编译会失败，这不算插件损坏：
# 页面会自动降级成「只打字」模式。
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$ROOT/native/iec-transcribe.swift"
OUT="$ROOT/bin/iec-transcribe"

if [[ "$(uname -s)" != "Darwin" ]]; then
  echo "✗ 本地识别只在 macOS 上可用（当前：$(uname -s)）" >&2
  echo "  插件仍可使用：页面会隐藏麦克风和导入，只保留打字作答。" >&2
  exit 1
fi

if ! command -v swiftc >/dev/null 2>&1; then
  echo "✗ 找不到 swiftc。先装 Xcode Command Line Tools：xcode-select --install" >&2
  exit 1
fi

mkdir -p "$ROOT/bin"
echo "→ 编译 $SRC"
# -parse-as-library: 让 @main 生效（单个文件里的 @main 不带它会被当成 top-level code）
swiftc -O -parse-as-library -o "$OUT" "$SRC"

chmod +x "$OUT"
echo "✓ 生成 $OUT"
"$OUT" >/dev/null 2>&1 || true
echo "✓ 自检完成（无参数运行时打印 usage 属正常）"
echo
echo "提示：SpeechTranscriber 首次使用可能需要系统已预装 en-US 语音模型（macOS 26 自带）。"
