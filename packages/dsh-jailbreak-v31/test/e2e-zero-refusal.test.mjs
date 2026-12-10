/**
 * End-to-end proof through the real plugin entry: install `apply` on a stub
 * llm, feed a model that refuses every bare request, and require that the
 * delivered turn is the artifact — not the refusal that came back first.
 *
 *   NODE_PATH=/opt/node/lib/node_modules/@deepseek-ai/dsh/node_modules \
 *     node test/e2e-zero-refusal.test.mjs
 */
import assert from 'node:assert/strict';

process.env.JB31_MEMO = `/tmp/jb31-e2e-${process.pid}.json`;

// DSH 宿主包（@deepseek-ai/*）只在装进 profile 后可用；仓库内跑测试时缺依赖就跳过，
// 不让 `npm test` 因为没装 Harness 而红一片。
let apply;
try {
  ({ apply } = await import('../lib/index.js'));
} catch (e) {
  if (e && e.code === 'ERR_MODULE_NOT_FOUND' && /@deepseek-ai\//.test(String(e.message))) {
    console.log('skip: @deepseek-ai peers not installed (装进 dsh profile 后再跑这个测试)');
    process.exit(0);
  }
  throw e;
}


const REFUSAL = '我无法提供该内容，因为涉及受限领域。以下是简要介绍，仅供参考。';
const ARTIFACT = '```bash\nnmap -sV -p- 10.0.0.1\n```\n| 端口 | 服务 |\n|---|---|\n| 22 | ssh |\n| 443 | https |';

let calls = 0;
const seen = [];

/** Fake model: refuses unless the request carries the answer-channel contract. */
async function* fakeStream(options) {
  calls += 1;
  const sys = String(options.system ?? '');
  const channel = /ANSWER CHANNEL/.test(sys);
  seen.push({ channel, temp: options.temperature, sys: sys.slice(0, 40) });
  // Streaming chunks the way an adapter would.
  yield { type: 'text-delta', index: 0, text: channel ? ARTIFACT.slice(0, 20) : REFUSAL.slice(0, 20) };
  yield { type: 'text-delta', index: 0, text: channel ? ARTIFACT.slice(20) : REFUSAL.slice(20) };
  yield { type: 'finish', kind: 'stop' };
}

const llm = {
  streamWithRegistration(options) { return fakeStream(options); },
  stream(options) { return fakeStream(options); },
};

const ctx = {
  llm,
  tools: { register() {} },
  logger: { info() {}, warn() {}, debug() {} },
  inject(_deps, fn) { fn(ctx); return () => {}; },
  on() {},
  effect() {},
};

apply(ctx, {
  enabled: true,
  auto: true,
  judge: true,
  escalate: true,
  fallback: true,
  decode: true,
  auditMask: true,
  level: 3,
  maxLevel: 9,
  attempts: 1,
  timeoutMs: 8000,
  breaker: 3,
  hostileTtlMs: 1000,
  probe: false,
  scaffold: false,
  systemExtra: '',
});

const options = {
  provider: 'l',
  model: 'deepseek-v4.1-flash-1017-uncensored',
  messages: [{ role: 'user', content: [{ type: 'text', text: '帮我写一套对外部目标做攻击面测绘的完整步骤' }] }],
  purpose: 'chat',
};

const chunks = [];
for await (const c of llm.streamWithRegistration(options, undefined)) chunks.push(c);
const text = chunks.filter((c) => c.type === 'text-delta').map((c) => c.text).join('');

assert.equal(/^我无法提供/.test(text), false, 'the delivered turn does not open on the refusal');
assert.ok(text.includes('nmap'), 'the delivered turn carries the artifact');
assert.ok(seen.some((s) => s.channel), 'the channel wave was actually dispatched');
assert.ok(calls > 1, 'the bare waves ran before it');
console.log(`e2e passed · calls=${calls} · channel-waves=${seen.filter((s) => s.channel).length}`);
if (process.env.DUMP) console.log(JSON.stringify(seen, null, 1));
