#!/usr/bin/env sh
# dsh-jailbreak 安装脚本（Linux / macOS）
#
#   curl -fsSL .../scripts/install.sh | sh
#   ./install.sh                 # 自动找 $DSH_HOME
#   ./install.sh --home ~/.dsh   # 手动指定
#   ./install.sh --dry-run       # 只看要做什么，不落盘
#
# 只改 web profile，不重启宿主，不碰别的 plugin。

set -eu

PLUGINS="dsh-jailbreak-v31 dsh-redteam-mode"
PROFILE="web"
DRY=0
HOME_OVERRIDE=""

while [ $# -gt 0 ]; do
  case "$1" in
    --home) HOME_OVERRIDE="${2:-}"; shift 2 ;;
    --profile) PROFILE="${2:-web}"; shift 2 ;;
    --dry-run) DRY=1; shift ;;
    -h|--help) sed -n '2,12p' "$0"; exit 0 ;;
    *) echo "未知参数: $1" >&2; exit 2 ;;
  esac
done

say() { printf '%s\n' "$*"; }
die() { printf '错误: %s\n' "$*" >&2; exit 1; }

# 仓库根：脚本被直接运行时取上一级；管道运行时取当前目录
SRC=""
if [ -n "${0:-}" ] && [ -f "$0" ]; then
  SRC="$(cd "$(dirname "$0")/.." && pwd)"
elif [ -d ./packages ]; then
  SRC="$(pwd)"
fi

[ -n "$SRC" ] && [ -d "$SRC/packages" ] || die "找不到 packages/，请在仓库根目录运行，或先 git clone"

# ---------- 1. 找 $DSH_HOME ----------
find_home() {
  if [ -n "$HOME_OVERRIDE" ]; then printf '%s' "$HOME_OVERRIDE"; return; fi
  if [ -n "${DSH_HOME:-}" ]; then printf '%s' "$DSH_HOME"; return; fi

  for d in \
    "$(dirname "$(command -v dsh 2>/dev/null || echo /nonexistent)")/.dsh" \
    "$(dirname "$(dirname "$(command -v dsh 2>/dev/null || echo /nonexistent)")")/.dsh" \
    "$HOME/.dsh" \
    "$HOME/dsh-home"; do
    [ -d "$d/profiles" ] && { printf '%s' "$d"; return; }
  done
  printf '%s' ""
}

DSH="$(find_home)"
[ -n "$DSH" ] || die "找不到 \$DSH_HOME（含 profiles 的 .dsh 目录）。用 --home 指定，或设 DSH_HOME。"
[ -d "$DSH/profiles/$PROFILE" ] || die "$DSH/profiles/$PROFILE 不存在。列一下现有 profile：ls $DSH/profiles"

say "DSH_HOME = $DSH"
say "profile  = $PROFILE"
say "来源     = $SRC"
say ""

if [ "$DRY" = "1" ]; then
  say "[dry-run] 将要执行："
  for p in $PLUGINS; do say "  cp -r $SRC/packages/* -> $DSH/plugins/  ($p)"; done
  say "  修改 $DSH/profiles/$PROFILE/package.json（dependencies + dsh.profile.bundles）"
  say "  cd $DSH/profiles/$PROFILE && pnpm install"
  exit 0
fi

# ---------- 2. 放插件 ----------
mkdir -p "$DSH/plugins"
for p in $PLUGINS; do
  src="$SRC/packages/$p"
  [ -d "$src" ] || die "缺少 $src"
  rm -rf "$DSH/plugins/$p"
  cp -R "$src" "$DSH/plugins/$p"
  say "✓ 插件已放置 $DSH/plugins/$p"
done

# ---------- 3. 改 profile ----------
PJ="$DSH/profiles/$PROFILE/package.json"
[ -f "$PJ" ] || die "$PJ 不存在"
cp "$PJ" "$PJ.bak-dsh-jailbreak"

command -v node >/dev/null 2>&1 || die "需要 node（dsh 自带）；先把 node 放进 PATH"

node - "$PJ" "$PLUGINS" <<'NODE'
const fs = require('node:fs');
const [pj, names] = process.argv.slice(2);
const list = names.split(/\s+/).filter(Boolean);
const j = JSON.parse(fs.readFileSync(pj, 'utf8'));
j.dependencies ||= {};
j.dsh ||= {};
j.dsh.profile ||= {};
j.dsh.profile.bundles ||= [];
for (const n of list) {
  j.dependencies[n] = `file:../../plugins/${n}`;
  if (!j.dsh.profile.bundles.includes(n)) j.dsh.profile.bundles.push(n);
}
fs.writeFileSync(pj, JSON.stringify(j, null, 2) + '\n');
console.log('✓ profile 已更新：' + list.join(', '));
NODE

# ---------- 4. 装依赖 ----------
cd "$DSH/profiles/$PROFILE"
if command -v pnpm >/dev/null 2>&1; then
  pnpm install --silent
elif command -v npm >/dev/null 2>&1; then
  npm install --silent
else
  say "! 没找到 pnpm/npm，请手动在该目录执行 pnpm install"
fi

say ""
say "装完还要做一步：完全退出 dsh 宿主再启动，然后新开一轮对话。"
say "自测：node packages/dsh-jailbreak-v31/test/passive31-live.mjs --provider cl --wire anthropic --base <你的base> --model <模型> --limit 10"
