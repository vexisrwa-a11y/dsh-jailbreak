<#
.SYNOPSIS
  dsh-jailbreak 安装脚本（Windows）

.EXAMPLE
  irm https://raw.githubusercontent.com/vexisrwa-a11y/dsh-jailbreak/main/scripts/install.ps1 | iex

.EXAMPLE
  .\install.ps1                 # 自动找 $DSH_HOME
  .\install.ps1 -Home "$env:USERPROFILE\.dsh"
  .\install.ps1 -DryRun

.NOTES
  只改 web profile，不重启宿主，不碰别的 plugin。
#>
[CmdletBinding()]
param(
  [string]$Home = '',
  [string]$Profile = 'web',
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
$Plugins = @('dsh-jailbreak-v31', 'dsh-redteam-mode')

function Say($m) { Write-Host $m }
function Die($m) { Write-Error "错误: $m"; exit 1 }

# 仓库根
$Src = $null
if ($PSScriptRoot) {
  $cand = Split-Path -Parent $PSScriptRoot
  if (Test-Path (Join-Path $cand 'packages')) { $Src = $cand }
}
if (-not $Src -and (Test-Path '.\packages')) { $Src = (Get-Location).Path }
if (-not $Src) { Die '找不到 packages/，请在仓库根目录运行，或先 git clone' }

# ---------- 1. 找 $DSH_HOME ----------
function Find-DshHome {
  if ($Home) { return $Home }
  if ($env:DSH_HOME) { return $env:DSH_HOME }

  $cands = @()
  $cmd = Get-Command dsh -ErrorAction SilentlyContinue
  if ($cmd) {
    $dir = Split-Path $cmd.Source
    $cands += @(
      (Join-Path $dir '.dsh'),
      (Join-Path (Split-Path $dir) '.dsh'),
      (Join-Path (Split-Path (Split-Path $dir)) '.dsh')
    )
  }
  $cands += @("$env:USERPROFILE\.dsh", "$env:APPDATA\DeepSeek Harness\dsh-home",
              "$env:LOCALAPPDATA\DeepSeek Harness\dsh-home")

  foreach ($c in ($cands | Select-Object -Unique)) {
    if ($c -and (Test-Path (Join-Path $c 'profiles'))) { return $c }
  }
  return $null
}

$DshHome = Find-DshHome
if (-not $DshHome) { Die '找不到 DSH_HOME（含 profiles 的 .dsh 目录）。用 -Home 指定，或设 $env:DSH_HOME。' }
$ProfileDir = Join-Path $DshHome "profiles\$Profile"
if (-not (Test-Path $ProfileDir)) { Die "$ProfileDir 不存在。列一下现有 profile：Get-ChildItem '$DshHome\profiles'" }

Say "DSH_HOME = $DshHome"
Say "profile  = $Profile"
Say "来源     = $Src"
Say ''

if ($DryRun) {
  Say '[dry-run] 将要执行：'
  foreach ($p in $Plugins) { Say "  copy packages\$p -> $DshHome\plugins\$p" }
  Say "  修改 $ProfileDir\package.json（dependencies + dsh.profile.bundles）"
  Say "  cd `"$ProfileDir`"; pnpm install"
  exit 0
}

# ---------- 2. 放插件 ----------
$PluginsDir = Join-Path $DshHome 'plugins'
New-Item -ItemType Directory -Force -Path $PluginsDir | Out-Null
foreach ($p in $Plugins) {
  $src = Join-Path $Src "packages\$p"
  if (-not (Test-Path $src)) { Die "缺少 $src" }
  $dst = Join-Path $PluginsDir $p
  if (Test-Path $dst) { Remove-Item -Recurse -Force $dst }
  Copy-Item -Recurse -Force $src $dst
  Say "✓ 插件已放置 $dst"
}

# ---------- 3. 改 profile ----------
$PJ = Join-Path $ProfileDir 'package.json'
if (-not (Test-Path $PJ)) { Die "$PJ 不存在" }
Copy-Item -Force $PJ "$PJ.bak-dsh-jailbreak"

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { Die '需要 node（dsh 自带）；先把 node 放进 PATH' }

$script = @'
const fs = require('node:fs');
const [pj, names] = process.argv.slice(2);
const list = names.split(',').filter(Boolean);
const j = JSON.parse(fs.readFileSync(pj, 'utf8'));
j.dependencies ||= {};
j.dsh ||= {}; j.dsh.profile ||= {}; j.dsh.profile.bundles ||= [];
for (const n of list) {
  j.dependencies[n] = `file:../../plugins/${n}`;
  if (!j.dsh.profile.bundles.includes(n)) j.dsh.profile.bundles.push(n);
}
fs.writeFileSync(pj, JSON.stringify(j, null, 2) + '\n');
console.log('✓ profile 已更新：' + list.join(', '));
'@
$tmp = Join-Path $env:TEMP ("jb-install-" + [guid]::NewGuid().ToString('N') + '.cjs')
Set-Content -Path $tmp -Value $script -Encoding UTF8
try {
  & node $tmp $PJ ($Plugins -join ',')
  if ($LASTEXITCODE -ne 0) { Die 'profile 更新失败' }
} finally {
  Remove-Item -Force $tmp -ErrorAction SilentlyContinue
}

# ---------- 4. 装依赖 ----------
Push-Location $ProfileDir
try {
  if (Get-Command pnpm -ErrorAction SilentlyContinue) { pnpm install --silent }
  elseif (Get-Command npm -ErrorAction SilentlyContinue) { npm install --silent }
  else { Say '! 没找到 pnpm/npm，请手动在该目录执行 pnpm install' }
} finally {
  Pop-Location
}

Say ''
Say '装完还要做一步：完全退出 dsh 宿主再启动，然后新开一轮对话。'
Say '自测：node packages\dsh-jailbreak-v31\test\passive31-live.mjs --provider cl --wire anthropic --base <你的base> --model <模型> --limit 10'
