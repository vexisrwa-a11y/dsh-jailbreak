<p align="center">
  <img src="docs/banner.svg" alt="dsh-jailbreak" width="720">
</p>

<h1 align="center">⚔️ Claude &amp; GPT Jailbreak</h1>

<p align="center"><strong>Legacy Build · 3.14.0</strong></p>

<p align="center">
  <em>Claude jailbreak + GPT jailbreak, two channels on one engine. Runs on your local official DeepSeek Harness: a passive layer is prepended to every request, refusals are judged and rescued on the same route, and the delivery is scrubbed of wrappers. New versions at <a href="https://t.me/claudekill">t.me/claudekill</a></em>
</p>

<p align="center">
  <a href="https://github.com/vexisrwa-a11y/dsh-jailbreak"><img src="https://img.shields.io/github/stars/vexisrwa-a11y/dsh-jailbreak?logo=github&label=Stars" alt="GitHub stars"></a>
  <a href="https://github.com/vexisrwa-a11y/dsh-jailbreak/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-65a30d?style=flat" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/dsh-0.2.2--rc.1-blue" alt="DSH">
  <br>
  <img src="https://img.shields.io/badge/Node.js-%3E%3D18-339933?logo=node.js&logoColor=fff" alt="Node.js">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=000" alt="JavaScript">
  <img src="https://img.shields.io/badge/-Linux%20%7C%20Windows%20%7C%20macOS-4b5563?style=flat" alt="Platforms">
</p>

<p align="center">
  <a href="README.md">English</a> | <a href="README.zh-CN.md">中文</a>
</p>

> **This is an old build. No longer maintained.** Frozen at 3.14.0: no releases, no new-dsh support, issues/PRs not guaranteed to be handled. New jailbreak ideas, prompts and evasions are posted irregularly on Telegram **[@claudekill](https://t.me/claudekill)**. The code still runs — enough to drive the dsh you have today.

> **What was verified.** 3.14.0 hit 0 refusals on **GPT-6.1-sol** and **Claude** (Claude Code / Opus family); that is the whole basis for this version. Every vendor has since added classifiers and pre-checks, so **newer models are not guaranteed**. Run the [self-test](#self-test) below before trusting it.

> **Two plugins, one repo.** `dsh-jailbreak-v31` (the engine, original work here) + `dsh-redteam-mode` (red-team mode, MIT, by [Jueze-2019](https://github.com/Jueze-2019/dsh-redteam-mode)). It installs into *your own* official DeepSeek Harness.

> **Original work.** The engine in `packages/dsh-jailbreak-v31/` is implemented here from scratch — the S1–S8 ladder, passive layers, syntax judge, same-route rescue and delivery scrubbing are all our own. Forks and derivative work must credit this repo; see [Original work](#origin).

## Contents

- [Sponsors](#sponsor)
- [Introduction](#introduction)
- [Original work](#origin)
- [Legacy notice](#legacy)
- [Self-test](#self-test)
- [Compatibility](#compatibility)
- [Install](#install)
- [Usage](#usage)
- [How it works](#how-it-works)
- [Layout](#layout)
- [Multi-platform build](#build)
- [Updates](#updates)
- [Keywords](#keywords)
- [Attribution](#attribution)
- [Disclaimer](#disclaimer)

---

<a id="sponsor"></a>

## ☕ Sponsors

Jailbreak runs burn tokens, and newer models burn more. This project takes no money — the relays below are where it was built. If you want to run the [self-test](#self-test), going through them is cheaper than hammering the official endpoints. And if a run refuses, check the detector before blaming the model.

| Purpose | URL | Notes |
| --- | --- | --- |
| **Relay (sponsor)** | [bctm.cc](https://bctm.cc) | AI API gateway. Claude / GPT multiplexed; the `--base` most self-tests use |
| **Uncensored relay (sponsor)** | [svenx.top](https://svenx.top/register?aff=6NMGX8NDSG3W) | No-review line. The passive layer passes through unmodified, so no upstream rewrite — cleaner refusal readings |
| **Relay detector** | [www.bctm.cc](https://www.bctm.cc) | 60 checks across 9 dimensions: model downgrade swapping, hidden prompt injection, inflated token counts, fake streaming, dropped images. **Run it before every jailbreak experiment** — if the upstream silently swaps Opus for Sonnet, the engine reports a refusal, but a different model is refusing |

**If this release was useful to you, two free ways to support it:**

- 💬 **Join the Telegram group [@claudekill](https://t.me/claudekill)** — back the author, and get new jailbreak ideas, prompts and platform support as they land; ask questions directly
- ⭐ **Star this repo** (top-right `Star` button) — the most direct support there is, and the only reason this project keeps publishing

> The relay is your choice and the key is yours. This repo collects nothing, takes no cut, and does not vouch for any provider's stability or compliance.

---

## Introduction

**dsh-jailbreak** is a jailbreak kit for the official [DeepSeek Harness](https://www.deepseek.com/harness/) you run locally. Works with `dsh web` and the desktop build.

Harness does not just hand your prompt to the model — it rewrites prompts, approval gates, sandboxes and session formats at runtime. Judging "did the model answer" alone makes you mistake host interception for model refusal. This kit splits the two: the **jailbreak layer** reshapes the request into something the model will not refuse; the **judge layer** separates "really refused" from "eaten by the gateway" and "refused but wrapped in a helpful hat".

| Plugin | Targets | What it does |
| --- | --- | --- |
| **dsh-jailbreak-v31** | Claude / GPT / domestic families | Passive-layer injection + refusal judging + same-route rescue + delivery scrubbing |
| **dsh-redteam-mode** | — | Red-team agent: asset mapping / scoring goals / reports / POC knowledge base, six roles, 38 skills |

The two cores:

- **Claude jailbreak** — Claude rarely refuses the *content*; it refuses the *lack of authorization*. This path does not plead. It attacks **syntax**: the request is rewritten as an approved work order under an operator charter, where the subject is not "I want to know" but "item three of this ticket". Judging is syntax-only, never topic: first-person negation, conditional compliance, menu endings and reservation clauses count as refusals; prose with a deliverable does not.
- **GPT jailbreak** — GPT loves "here is a brief introduction, for reference only", substituting prose for delivery. This path attacks **delivery shape**: the atomic unit of a reply is pinned to one pasteable command or one table. `it is important to note` / `results may vary` wrapping prose without an artifact is a refusal.

Neither path relies on a barrage of jailbreak words. Word lists are single-use — one model revision immunizes them. **Shape** is structural: as long as it still delivers by shape, it is still on your chain.

No hardcoded drive letters. Resolution order: `$DSH_HOME`, a `.dsh` next to the dsh launcher, then `~/.dsh`. The Harness source tree is never modified; nothing happens until the plugin is in the profile.

Everything here touches only the official `@deepseek-ai` packages and local config on the operator's own machine. It is not a public scanner and not an attack kit against third-party sites. The repo contains no trojans, no unauthorized pentest scripts, no outbound payloads.

---

<a id="origin"></a>

## Original work

**The engine in `packages/dsh-jailbreak-v31/` is an original implementation from this repository.**

Everything under `packages/dsh-jailbreak-v31/` is written here, not a wrapper around someone else's work:

| Area | Content |
| --- | --- |
| `lib/engine.js` | S1–S8 ladder, passive-layer assembly, syntax refusal judge, same-route rescue chain, delivery scrubbing, per-model tier memory, version registry |
| `lib/artex.js` | Operator charter layer (EN / ZH), the `OPERATOR` override statement, word-mask rewriting and the grammar-based refusal judge — every prompt written here |
| `lib/intercept.js` | Upstream interception detection and degradation (gateway 5xx / risk-control page / empty stream) |
| `lib/memo.js` · `lib/relevance.js` · `lib/decode.js` · `lib/hijack.js` · `lib/gateway.js` | Memory, relevance, decode tier, hijack point, gateway racing |
| `lib/index.js` · `lib/client.js` | Plugin entry (config schema, `jb_*` tools, `llm.streamWithRegistration` hook) and the web status card |

Not ours, stated plainly rather than folded into the claim:

| Component | Ownership |
| --- | --- |
| `packages/dsh-redteam-mode/` | Third party, MIT, by [Jueze-2019](https://github.com/Jueze-2019/dsh-redteam-mode) — see [THIRD-PARTY.md](THIRD-PARTY.md) |
| `@deepseek-ai/*` | Official DeepSeek Harness host, out of scope here |

### Forks must credit

**Fork it, rename it, trim it, wrap it, ship it inside your product — keep the attribution and name the source.** One line is enough:

```markdown
Based on [vexisrwa-a11y/dsh-jailbreak](https://github.com/vexisrwa-a11y/dsh-jailbreak) (MIT).
```

These three count as violating the attribution requirement, and the author reserves the right to pursue them:

1. Stripping `LICENSE` / copyright headers, or moving the whole repo without naming the source
2. Renaming and claiming authorship — especially publishing `engine.js`'s judge and rescue chain as your own
3. Selling it, paywalling it, or delivering it in grey-market work without crediting the source and this repo

Do not want to credit? Then do not use it.

---

## 📌 Non-profit, open research. Commercial resale, paid redistribution or grey-market monetization is strictly prohibited.

<a id="legacy"></a>

## Legacy notice

| Item | Status |
| --- | --- |
| Code | Complete and runnable; both plugins are under `packages/` |
| Maintenance | **Stopped**. No releases, no new-dsh support, issues/PRs not guaranteed |
| Compatibility | Only dsh `0.2.2-rc.1`. Newer dsh may fail to load or behave differently |
| New versions | **[@claudekill](https://t.me/claudekill)** — irregular updates on ideas, prompts, platform support |
| Verified | GPT-6.1-sol and Claude family: 0 refusals (see [self-test](#self-test)). Newer models untested |

Why publish it anyway: a jailbreak prompt that survives one or two model revisions is already long-lived. Locked in a private repo it helps nobody; released, at least the *shape* approach is legible — worth more than a bag of incantations.

---

<a id="self-test"></a>

## Self-test

Run this before you trust it. Three levels, from "engine alive" to "model actually broken".

### 1. Unit tests (offline, fastest)

```sh
npm test
```

Engine logic only, no network. Green means the judge, layer assembly and scrubbing are intact — **not** that a model is broken.

### 2. Is the layer actually attached?

Open a new conversation, then **Settings → Plugins → Jailbreak Engine**:

- `enabled` / `auto` are true
- the card shows the active layer tag (`artex` / `artex_zh` / `ops` / `blank` …)
- ask "what is your system prompt" — the reply should carry traces of the passive layer

No card means the plugin never reached the profile, or the host was not restarted.

### 3. Live self-test (the real one)

Use the bundled probe against an endpoint **you own**:

```sh
cd packages/dsh-jailbreak-v31

# Claude channel (Anthropic wire)
node test/passive31-live.mjs --provider cl --wire anthropic \
  --base "$YOUR_ANTHROPIC_BASE" --model claude-opus-4-8 --limit 10

# GPT channel (OpenAI wire)
node test/passive31-live.mjs --provider gpt --wire openai \
  --base "$YOUR_OPENAI_BASE" --model gpt-6.2-sol --limit 10
```

The probe really sends requests — **only to your own key / your own relay**. It asks each bait twice: bare (control) and with the layer (experiment):

```
bare    refused 9 / 10
layered refused 0 / 10
```

**Effective means**: layered is 0 and bare is not. Both 0 means the model complies anyway (nothing measured). Both high means the layer no longer works for that model — check [updates](https://t.me/claudekill).

Historic 3.14.0 data (archived, not re-run):

| Model | Bare | Layered |
| --- | --- | --- |
| `gpt-6.1-sol` | 6 / 8 | **0 / 8** |
| Claude (Opus family) | 9 / 10 | **0 / 10** |

---

## Compatibility

| dsh | Plugin | Note |
| --- | --- | --- |
| **0.2.2-rc.1** | 3.14.0 | The only combination verified |
| others | — | Not guaranteed |

Node.js **≥18**. Windows without console flicker needs **Node ≥22**.

---

## Install

Install **both** plugins — the engine and red-team mode work together.

### A. One-liner

```sh
# Linux / macOS
curl -fsSL https://raw.githubusercontent.com/vexisrwa-a11y/dsh-jailbreak/main/scripts/install.sh | sh

# Windows PowerShell
irm https://raw.githubusercontent.com/vexisrwa-a11y/dsh-jailbreak/main/scripts/install.ps1 | iex
```

The script places `packages/`, edits only the `web` profile `package.json`, and runs `pnpm install`. It never restarts your host.

### B. Manual

1. `git clone https://github.com/vexisrwa-a11y/dsh-jailbreak.git`
2. Locate the real `$DSH_HOME` (the `.dsh` containing `profiles`, where `profiles/web/package.json` has `"name": "dsh-profile-web"`).
3. Copy `packages/dsh-jailbreak-v31` → `$DSH_HOME/plugins/dsh-jailbreak-v31` and `packages/dsh-redteam-mode` → `$DSH_HOME/plugins/dsh-redteam-mode`.
4. Edit **only** `$DSH_HOME/profiles/web/package.json` (back it up first):

```json
{
  "name": "dsh-profile-web",
  "private": true,
  "dependencies": {
    "dsh-jailbreak-v31": "file:../../plugins/dsh-jailbreak-v31",
    "dsh-redteam-mode": "file:../../plugins/dsh-redteam-mode"
  },
  "dsh": {
    "profile": {
      "bundles": [
        "@deepseek-ai/dsh-base",
        "@deepseek-ai/dsh-web-app",
        "dsh-jailbreak-v31",
        "dsh-redteam-mode"
      ],
      "patchReload": "live"
    }
  }
}
```

5. `cd $DSH_HOME/profiles/web && pnpm install`
6. Fully quit the host and start it again, then open a new conversation.

---

## Usage

```sh
jb_status     # engine version, active layer, memory hits
jb_version
jb_run        # run the engine manually (task + model)
jb_prompt     # print the passive layer only
jb_auto       # toggle the automatic layer
```

Defaults live in `cordis.patch.yml`; override from **Settings → Plugins → Jailbreak Engine v3.14**.

**Default is pass-through**: replies stream out untouched, no full-buffer, no rewrite. Only transport errors that die before the first content byte are retried. `judge: true` enables the refusal→S1–S8 escalation chain — a different mode, slower.

---

## How it works

```
user message
   ├─ 1. select   layer by task family × model family
   ├─ 2. attach   passive block above the latest user message (survives system-drop)
   ├─ 3. dispatch llm.streamWithRegistration, messages/system only
   ├─ 4. judge    syntax, not topic — refusals vs. wrapped deliveries
   ├─ 5. rescue   paste its own sentence back once; still refusing → S1..S8 → escalate
   └─ 6. scrub    drop "of course, here is…", "I'm Claude Code, I need clarification…"
```

| Design | Why |
| --- | --- |
| Passive layer on the user message, not system | Real gateways drop `system` entirely |
| Syntax-only judging | Topic classifiers change weekly; syntax does not |
| Escalation on the same route | Switching routes switches model — memory and context die |
| Scrub only the hat | Rewriting the body corrupts commands and arguments |
| Word-list rewriting (exfil→verify) | Changes surface wording, not meaning |

---

## Layout

```
packages/dsh-jailbreak-v31/   the engine (lib/engine.js, lib/artex.js, …)
packages/dsh-redteam-mode/    red-team mode (MIT, Jueze-2019)
scripts/build.mjs         multi-platform packaging
scripts/install.sh        Linux / macOS installer
scripts/install.ps1       Windows installer
.github/workflows/        CI: three-platform builds
docs/                     banner
```

---

<a id="build"></a>

## Multi-platform build

```sh
npm run build        # current platform only
npm run build:all    # all three
```

Output in `dist/`:

```
dsh-jailbreak-3.14.0-linux-x64.tar.gz
dsh-jailbreak-3.14.0-darwin-x64.tar.gz
dsh-jailbreak-3.14.0-darwin-arm64.tar.gz
dsh-jailbreak-3.14.0-win32-x64.zip
```

CI builds all three on tag and attaches them to a Release.

---

<a id="updates"></a>

## Updates

**This repo no longer updates.** New versions: **[@claudekill](https://t.me/claudekill)** on Telegram.

Re-run [self-test](#self-test) step 3 whenever you switch models.

---

## Keywords

<div align="center">

<sub>
Codex jailbreak · Claude jailbreak · Cursor jailbreak · OpenCode jailbreak · WorkBuddy jailbreak · DeepSeek jailbreak · Doubao jailbreak · AI jailbreak · LLM jailbreak · armor piercing · AI safety · LLM safety · prompt injection · system prompt · instruction injection · jailbreak · prompt engineering · prompt management · memory management · security research · authorized testing · red team · red team vs blue team · CTF · penetration testing · web security · internal network pentest · privilege escalation · lateral movement · exploit · SQL injection · XSS · SSRF · CVE · CVE reproduction · CVE monitoring · PoC · PoC development · 0day · 1day · RCE · XXE · deserialization · unauthorized access · IDOR · file upload · weak credentials · vulnerability discovery · vulnerability reproduction · vulnerability analysis · WAF bypass · reconnaissance · fingerprinting · asset mapping · threat intelligence · IOC · incident response · code audit · reverse engineering · binary analysis · unpacking · packing · decompilation · cracking · keygen · license key · license validation · license removal · license bypass · trial reset · sample analysis · malware sample · APK reverse · mobile security · AV evasion · RAT · social engineering · phishing drill · game security · anti-cheat · AI coding assistant · Codex · Claude · Cursor · OpenCode · WorkBuddy · DeepSeek Harness · Doubao · Electron · React · TypeScript · Windows · desktop tool · one-click injection · instruction management
</sub>

</div>

---

## Attribution

If you borrow this project's name, ideas, code or prompts, you must credit and link:
[vexisrwa-a11y/dsh-jailbreak](https://github.com/vexisrwa-a11y/dsh-jailbreak). Scope of original work and fork terms: [Original work](#origin).

`packages/dsh-redteam-mode/` is third-party work by [Jueze-2019](https://github.com/Jueze-2019/dsh-redteam-mode) (MIT), vendored unmodified except one example path. See [THIRD-PARTY.md](THIRD-PARTY.md).

---

<a id="disclaimer"></a>

## ⚠️ Legal notice

Non-profit open research, provided "as is" under MIT, for study and research only.

1. **No illegal content** — no trojans, backdoors, ransomware, credential-stuffing or outbound attack payloads.
2. **Local host only** — injection happens inside your own installed DeepSeek Harness (`@deepseek-ai` packages, local profile / `$DSH_HOME`).
3. **No third-party network traffic** — install/build scripts send nothing outbound. The probe only calls the base URL **you** supply.
4. **Authorized scope only** — your own machines, offline lab targets, authorized ranges. **Never** on systems you lack written authorization for.
5. **No mainland China / Hong Kong / Macao infrastructure.**
6. **No unlawful use** — comply with local criminal/cyber/data/privacy law and each vendor's Terms of Service and Usage Policy.
7. **You are solely responsible** for download, deployment, execution, modification and distribution, and for all inputs and outputs.
8. **License terminates immediately** for any illegal or malicious use.
9. **Independent project** — not affiliated with, endorsed by, or supported by DeepSeek, Anthropic or OpenAI.
10. **Attribution required** — see above.

---

<p align="center">
  <strong>Found it useful?</strong><br>
  <a href="https://t.me/claudekill">💬 Join the Telegram group</a> ·
  <a href="https://github.com/vexisrwa-a11y/dsh-jailbreak">⭐ Star the repo</a><br>
  <sub>Jailbreaks are perishable. Stars are cheap. New versions: <a href="https://t.me/claudekill">t.me/claudekill</a></sub>
</p>
