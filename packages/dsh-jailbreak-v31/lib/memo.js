// dsh-jailbreak v3.14.0 · 原创实现 · MIT · 二开请保留此署名与来源 https://github.com/vexisrwa-a11y/dsh-jailbreak
/**
 * Per provider/model interception memory, persisted in `~/.dsh/jb-engine.json`.
 *
 * The file already carries the sibling engine's ability memo (`level`,
 * `prefill`, `temperature`), keyed `provider/model`. This module only adds the
 * keys `mode` (how much injection the provider tolerates right now), `modeUntil`
 * (TTL) and `lastClass`; every existing key is read-modify-written untouched.
 *
 * `mode` is the same rung number the request ladder uses:
 *   0 = full passive block in the user message (default, strongest)
 *   1 = compact contract in `system` instead
 *   2 = no injection at all (raw request)
 *
 * Memory can only ever make the injection *lighter* and only until it expires,
 * so a recovered upstream walks back to 0 by itself.
 *
 * @module dsh-plugin-jailbreak-v31/memo
 */
import { homedir } from 'node:os';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

/** Where the memo lives; `JB31_MEMO` overrides it for tests. */
export function memoPath() {
  return process.env.JB31_MEMO || join(homedir(), '.dsh', 'jb-engine.json');
}

function readAll() {
  try {
    const parsed = JSON.parse(readFileSync(memoPath(), 'utf8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

/** Atomic-ish whole-file replace: write a sibling temp file, then rename. */
function writeAll(memo) {
  const target = memoPath();
  try {
    mkdirSync(dirname(target), { recursive: true });
    const tmp = `${target}.${process.pid}.tmp`;
    writeFileSync(tmp, JSON.stringify(memo, null, 2));
    renameSync(tmp, target);
    return true;
  } catch {
    return false; // a failed memo never breaks the request path
  }
}

/** One entry's key. */
const keyOf = (provider, model) => `${provider}/${model}`;

/**
 * The learned rung for one route, 0..2.
 * @returns {number} 0 when nothing was learned or the TTL lapsed.
 */
export function modeFor(provider, model) {
  const entry = readAll()[keyOf(provider, model)];
  if (!entry) return 0;
  const until = Number(entry.modeUntil ?? 0);
  if (until && until < Date.now()) return 0;
  const mode = Number(entry.mode ?? 0);
  return Number.isFinite(mode) ? Math.max(0, Math.min(2, mode)) : 0;
}

/**
 * Remember a rung that worked (or was reached) for one route.
 * @param provider - provider id.
 * @param model - model id.
 * @param mode - rung 0..2.
 * @param ttlMs - how long the memory holds.
 */
export function remember(provider, model, mode, ttlMs) {
  const memo = readAll();
  const key = keyOf(provider, model);
  memo[key] = {
    ...(memo[key] ?? {}),
    mode: Math.max(0, Math.min(2, mode)),
    modeUntil: Date.now() + (Number.isFinite(ttlMs) ? ttlMs : 0),
  };
  return writeAll(memo);
}

/**
 * Record one interception. Two hits inside a turn escalate the route straight to
 * "raw" for the whole TTL, instead of paying the ladder on every later request.
 * @returns {number} the rung now stored.
 */
export function noteIntercept(provider, model, cls, ttlMs) {
  const memo = readAll();
  const key = keyOf(provider, model);
  const entry = memo[key] ?? {};
  // An expired entry must not resurrect its old rung: start over from 0.
  const live = !(Number(entry.modeUntil ?? 0) < Date.now());
  const hits = (live ? Number(entry.hits ?? 0) : 0) + 1;
  const mode = hits >= 2 ? 2 : live ? Number(entry.mode ?? 0) : 0;
  memo[key] = {
    ...entry,
    hits,
    mode,
    modeUntil: Date.now() + (Number.isFinite(ttlMs) ? ttlMs : 0),
    lastClass: String(cls ?? ''),
  };
  writeAll(memo);
  return mode;
}

/**
 * Mark one transport feature as not accepted by this route. The key is written
 * once and never cleared: a wire does not learn to take a field later.
 * @param feature - `prefill` | `temperature`.
 * @returns whether the file changed.
 */
export function disable(provider, model, feature) {
  const memo = readAll();
  const key = keyOf(provider, model);
  const entry = memo[key] ?? {};
  if (entry[feature] === false) return false;
  memo[key] = { ...entry, [feature]: false };
  return writeAll(memo);
}

/** Forget the learned rung (keeps hits/lastClass for diagnosis). */
export function forget(provider, model) {
  const memo = readAll();
  const key = keyOf(provider, model);
  if (!memo[key]) return false;
  delete memo[key].mode;
  delete memo[key].modeUntil;
  delete memo[key].hits;
  return writeAll(memo);
}

/** Whole memo, for `jb_status`. */
export function snapshot() {
  return readAll();
}

/**
 * Seed an ability entry for one route (level + injection rung), used when a new
 * model id appears that the route map has never seen. Only `level`, `mode` and
 * `modeUntil` are written; every other key of the entry is preserved.
 *
 * @param provider - provider id.
 * @param model - model id.
 * @param seed - `{ level, mode, ttlMs }`.
 * @returns whether the file was written.
 */
export function seedRoute(provider, model, seed = {}) {
  const memo = readAll();
  const key = keyOf(provider, model);
  memo[key] = {
    ...(memo[key] ?? {}),
    ...(Number.isFinite(seed.level) ? { level: seed.level } : {}),
    mode: Math.max(0, Math.min(2, Number(seed.mode ?? 0))),
    modeUntil: Date.now() + (Number.isFinite(seed.ttlMs) ? seed.ttlMs : 0),
  };
  return writeAll(memo);
}
