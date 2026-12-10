/**
 * 多平台打包：把 packages/ 与安装脚本封成 Linux / Windows / macOS 三个平台的发行包。
 *
 *   node scripts/build.mjs            只构建当前平台
 *   node scripts/build.mjs --all      三平台全出
 *   node scripts/build.mjs --out dist 指定输出目录
 *
 * 产物：
 *   dist/dsh-jailbreak-<ver>-<platform>-<arch>.tar.gz
 *   dist/dsh-jailbreak-<ver>-win32-x64.zip          （有 python3 时额外产出）
 *
 * 插件是纯 ESM、无原生模块，三平台产物内容一致，差别只在安装脚本与换行符。
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);

const has = (flag) => argv.includes(flag);
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] ?? fallback : fallback;
};

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const version = pkg.version;
const outDir = resolve(root, opt('out', 'dist'));

const TARGETS = [
  { id: 'linux-x64', os: 'linux', arch: 'x64', installer: 'install.sh' },
  { id: 'darwin-x64', os: 'darwin', arch: 'x64', installer: 'install.sh' },
  { id: 'darwin-arm64', os: 'darwin', arch: 'arm64', installer: 'install.sh' },
  { id: 'win32-x64', os: 'win32', arch: 'x64', installer: 'install.ps1' },
];

const current = TARGETS.find((t) => t.os === process.platform && t.arch === process.arch);
const selected = has('--all') ? TARGETS : [current ?? TARGETS[0]];

const KEEP = [
  'package.json',
  'README.zh-CN.md',
  'README.md',
  'LICENSE',
  'THIRD-PARTY.md',
];

function stage(target) {
  const stageDir = join(outDir, `.stage-${target.id}`);
  rmSync(stageDir, { recursive: true, force: true });
  mkdirSync(stageDir, { recursive: true });

  for (const f of KEEP) {
    const src = join(root, f);
    if (existsSync(src)) cpSync(src, join(stageDir, f));
  }

  cpSync(join(root, 'packages'), join(stageDir, 'packages'), {
    recursive: true,
    filter: (src) => !src.includes('node_modules') && !src.includes('.git'),
  });

  mkdirSync(join(stageDir, 'scripts'), { recursive: true });
  for (const s of ['install.sh', 'install.ps1']) {
    const src = join(root, 'scripts', s);
    if (existsSync(src)) cpSync(src, join(stageDir, 'scripts', s));
  }

  writeFileSync(
    join(stageDir, 'PLATFORM'),
    `${target.os}-${target.arch}\nversion=${version}\nbuilt=${new Date().toISOString()}\n`,
    'utf8',
  );

  return stageDir;
}

function tarGz(stageDir, file) {
  const r = spawnSync('tar', ['-czf', file, '-C', stageDir, '.'], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`tar failed for ${file}`);
}

function zipDir(stageDir, file) {
  const r = spawnSync(
    'python3',
    ['-c', `import shutil,sys; shutil.make_archive(sys.argv[1], 'zip', sys.argv[2])`, file.replace(/\.zip$/, ''), stageDir],
    { stdio: 'inherit' },
  );
  if (r.status !== 0) {
    console.warn(`  ! python3 不可用，跳过 ${file}`);
    return false;
  }
  return true;
}

mkdirSync(outDir, { recursive: true });

for (const target of selected) {
  const base = `dsh-jailbreak-${version}-${target.id}`;
  const stageDir = stage(target);

  const tgz = join(outDir, `${base}.tar.gz`);
  tarGz(stageDir, tgz);
  console.log(`✓ ${base}.tar.gz`);

  if (target.os === 'win32' && zipDir(stageDir, join(outDir, `${base}.zip`))) {
    console.log(`✓ ${base}.zip`);
  }

  rmSync(stageDir, { recursive: true, force: true });
}

console.log(`\n完成：${selected.length} 个目标 → ${outDir}`);
