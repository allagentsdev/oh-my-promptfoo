# Changelog

## Unreleased

### Features

- Accept the original native CLI exit code when reporting an external evaluation. Preserve runtime failures and native pass-rate policy without rerunning providers, and use domain-neutral candidate labels in reports.

- Explain unavailable usage and cost with safe diagnostic categories inside test details. Add collapsed, measured invocation timing without changing native scores, accounting values or the results table. Replay distinguishes current rendering time from historical model measurements.

- Add a three-case invoice authorization code-review dogfood with a safe control, native skill/artifact checks and nested workspace grading. Select it in the manual live/replay workflow using the configurable OpenRouter model.

- Replay saved native scored results for formatting checks through `allagents-promptfoo report --replay`, including GitHub summaries and failure outputs. Reuse recorded outcomes and measurements without loading candidate or grader providers; label all replay reports as historical.

- Select live or replay at runtime in the manually triggered agent workflow and the compatibility Action. Replay an approved original artifact at its evaluated suite revision without passing model credentials, and retain its original download link and retention policy.

- Move the reusable GitHub wrapper to `allagentsdev/oh-my-promptfoo-action`. Keep the native eval/report CLI and reporting helpers in this package, and preserve the repository-root Action as a pinned compatibility entry.

- Offer an explicitly enabled scored-result artifact download in suite cards, including assertion failures. Keep native answers and judge reasons in the credential-redacted artifact, preserve private originals, and inherit the calling repository's retention policy unless overridden. Export the artifact preparation and link helpers for local use.

- Give each evaluation suite its own `Run Evals - <suite name>` GitHub job card with an `Evals` status heading, without displayed suite numbers. Link numbered tests to full committed YAML/JSON blocks and preserve file-level links when an exact case location is unavailable; expose the same source-link helper for local reporting. Always show native score vs authored threshold, and round costs to four decimal places unless more precision is needed to avoid displaying positive spend as zero.

- Stream numeric native test completions to CI/local consoles through Promptfoo's public hooks, preserving authored extensions and private logs. Print final sanitized assertion/accounting reports locally and in Actions; show authored overall score thresholds without changing native verdicts.

- Make CI summaries readable with numbered tests within each suite, opt-in public authored labels, compact metrics/results tables and expandable assertions. Add a recorded real agent example for reviewing the format before merge; preserve native scores and unknown measurements.

- Add manually triggered live dogfooding of the repository's skill, workspace Agent and read-only agentAssert through OpenRouter. Select both candidate and grader with the `OPENROUTER_MODEL` repository variable; keep the API key in a secret. Keep fixed native cases, exact artifact checks, model-availability preflight and sanitized Action reporting.

- Add native CI support through the shared GitHub Action and local `eval`/`report` CLI with native argument arrays, pinned frozen tooling, private retained results and sanitized case/assertion, latency, candidate/grader usage and cost reports. Missing/error/zero-coverage runs fail closed; native scoring policy stays authoritative. Export the reusable reporter through `oh-my-promptfoo/reporting`.

- Add `pi-sdk` workspace and read-only agent-grader delegates using the maintained optional `@earendil-works/pi-coding-agent@1.3.0` peer, explicit model/credentials and local endpoint support. Isolated in-memory sessions report successful skill-file reads to stock `skill-used` without changing skill authoring.
- Add adapter-owned schema-version-1 tool inventories with bounded/redacted arguments, explicit completeness and SDK skill-loading names. Copilot includes subagent streams and certifies only clean matched bounded execution; native/Pi retain observations without claiming unsupported completeness.
- Publish stock Promptfoo JavaScript package assertions `tool-called`, `tool-not-called` and `skill-not-loaded`, with exact/regex names, MCP identity, argument paths and invocation chronology. Missing, malformed or incomplete evidence is a grader error, never a successful absence assertion.
- Add closed, workspace-contained Node stdio `mcpServers` for Copilot and Claude candidates, including per-test overrides, literal-only child environment, case-insensitive reserved env checks, configured-tool permissions, unambiguous Claude trace identity and independently supervised abort cleanup. Read-only graders reject configured servers; general configuration discovery remains disabled.
- **copilot:** accept rendered Promptfoo chat arrays in `CopilotSdk` and the Copilot `Agent` delegate, including native JSON/YAML prompt-file authoring. Add `inputFormat: auto | text | chat` in direct/delegate config and existing prompt overrides, conservative complete-intent detection, ordered consolidation of multiple/later systems, and string names on all supported roles. Replay string-only history as delimited user-channel JSON, not native role hydration; keep fresh sessions/workspaces and current-turn-only tool evidence.

### Bug Fixes

- Label public `skill-used` and `not-skill-used` checks with their skill target when no metric is authored, retaining explicit metric precedence, redaction and generic fallbacks for other assertion values.

- Count nested assertion criteria in summary pass counts while retaining aggregate outcomes in the details. Prefer approved stable test IDs in numbered links, and use native rubric response model metadata with the existing recorded-price helper for grader cost estimates; absent or mismatched measurements remain unknown.

- Put the required release regression and its tests in `examples/ci/release/promptfooconfig.yaml`, so numbered test links open the complete test block in the suite configuration.

- Publish the local release suite and saved live preview sequentially in separate named jobs so the required suite card appears first, including when its evaluation fails.

- Number tests from 1 within each suite card. Make the local name-normalization example report its known zero model usage and cost instead of leaving measurements absent.

- Give eval previews their own Evals job instead of appending them beneath Vitest's summary. Show latency, combined reported tokens/cost and assertion outcomes in the results table; distinguish unauthored thresholds from missing measurements. Preserve measured workspace-grader accounting alongside stock skill checks and the zero-call artifact checker.

- **dependencies:** pin reviewed Glob `14.0.3` and Minimatch `11.0.2` workspace overrides for cancellation and pattern-expansion advisories while retaining Promptfoo `0.125.1` and Pi `1.3.0`. Add behavioral security and matching regressions.

- **promptfoo:** leave version selection to consumers through an unrestricted required peer, including vendor-suffixed builds, without changing grading behavior.
- **workspace:** canonicalize declared protected source link targets in the workspace reader so Windows 8.3 short temp paths (`RUNNER~1`) are accepted; undeclared, mismatched and non-symlink sources are still refused.
- **workspace:** handle Windows `EPERM` while racing to publish an owned root; only a completed ownership marker can establish the concurrent winner, and mismatched root kinds remain rejected.
- **copilot:** capture bounded final session nano-AIU metrics with versioned units and completeness; export USD usage value only for complete reported totals instead of treating premium-request multipliers as money. Preserve partial/error accounting and distinguish measured zero from unavailable telemetry.
- **grading:** retain a bounded, authoritative Copilot attempt ledger across rubric retries and judge fallbacks, including failures; exclude cached usage and reject incomplete or mixed-unit monetary totals without duplicating batched criterion spend.
- **accounting:** preserve empty-message execution failures, retain failure history after ledger overflow, and carry nested failed-attempt usage across bundled entrypoints without changing native-only throws or cancellation.
- **accounting:** retain bounded Copilot-history provenance across nested ledger overflow, including later permanent fallback failures and throwing rubric retries; verify failure evidence across mixed packed ESM/CJS entrypoints.
- **copilot:** accept Skill-loader evidence when Copilot CLI redacts secret-shaped prose such as `Bearer authentication` as `******`. Every visible character must still match the local `SKILL.md` body in order; each mask may hide only one non-empty single-line span of at most 256 characters, with at most 64 masks and at least 90% of the body visible.
- **inventory:** require an observed clean root idle, reconcile tool counts and identities per subagent, and fail closed on omitted arguments, explicit abort/error shutdown and structural URL-userinfo redaction. Preserve verified positive skill evidence when an unrelated malformed SDK name invalidates the completeness snapshot.
- **inventory:** bind SDK lifecycle child `agentId` and spawning `toolCallId` bidirectionally, allowing zero-tool and agentId-only child streams while rejecting contradictory starts/completions/failures without closing the wrong child or overwriting sibling identity.
- **inventory:** preserve configured MCP identity across spans and summaries, retaining malformed SDK fields as incomplete evidence instead of successful server-absence proofs. Verify installed ESM/CJS MCP inventories and strict assertions alongside stock Promptfoo's positive skill evidence.

* **workspace:** remove a half-made runtime root when initialization fails after creating it, so later runs no longer refuse it. Recovery now names an unmarked runtime root and says it is a leftover from an interrupted run that is safe to delete when no eval is running, instead of a bare `ENOENT` ([#95](https://github.com/allagentsdev/oh-my-promptfoo/issues/95)).
* **dependencies:** update the development Promptfoo peer to `0.124.1`, override get-uri's FTP client to patched `6.2.3`, and pin Forge's canonical RSA DigestInfo fix by immutable source commit. Add real-dependency rejection regressions to daily audits; document the Git audit coverage limit and intentional separate-host PASV restriction.
* **protocol:** on Windows, stopping a delegate for cancellation or timeout no longer terminates the runner before it reports; the abort frame requests shutdown and the runner is force-killed only after the shutdown grace, so captured Copilot accounting survives ([#128](https://github.com/allagentsdev/oh-my-promptfoo/issues/128)).

### Tests and documentation

- Verify Copilot transport failures retain measured tokens and premium-request multipliers without inventing monetary cost when session usage metrics are unavailable.
- Verify packed ESM/CJS assertion metadata remains extensible while retaining unknown native judge-attempt accounting without inventing monetary totals.
- Verify `skill-used` with tracing disabled for Claude, Codex, and Copilot, including failed skill loads and text-only claims. Document native skill metadata preservation and that no OpenTelemetry collector is required.
- Exercise the real Pi SDK with local model-service responses, including chunked streaming, bounded output, guarded directory and screenshot reads, credential errors, cancellation, skill evidence, and retained billing. Verify native Codex skill gates with two live SDK sessions, without tracing.
- Remove obsolete `@types/diff`; workspace file-change capture uses the declarations bundled with `diff@9`.
- Exercise public provider/protocol inventory boundaries, forged metadata, stream/call/byte/argument bounds, skill RPC failures and chronology. Extend strict packed ESM/CJS/declaration smokes and stock Promptfoo package-assertion E2E; document the certificate's tool-invocation scope and provide an executable example.
- Exercise MCP candidate execution and packed consumers with pinned Git fixtures on all platforms; retain the Linux-specific protected local-source case.
- Extend native-authoring Copilot examples and packed-consumer coverage with three generated turns, interleaved conversation IDs, JSON/YAML files, simplified/shared fixtures, full-prompt versus input/output replay, embedded/literal JSON, `storeOutputAs`, and transform-before-storage variable use on both public providers. Verify the real SDK/CLI local-fixture matrix on stock Promptfoo `0.122.1`, `0.124.1` and `0.125.1`; distinguish engine/provider/SDK provenance, preserve returned-error workspace retention, and isolate the native renderer's literal-block-tag limitation. Deterministic SDK receipts alone do not claim runtime/model proof.

## [2.0.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.38.0...v2.0.0) (2026-12-29)


### ⚠ BREAKING CHANGES

* **deps:** require Pi coding-agent SDK 1.10.0 ([#262](https://github.com/allagentsdev/oh-my-promptfoo/issues/262))

### Bug Fixes

* **deps:** patch Hono across the workspace lockfile ([#266](https://github.com/allagentsdev/oh-my-promptfoo/issues/266)) ([aca1d4b](https://github.com/allagentsdev/oh-my-promptfoo/commit/aca1d4ba5bf70726d0ffb1bc84b3a7af8163b9b4))
* **deps:** require Pi coding-agent SDK 1.10.0 ([#262](https://github.com/allagentsdev/oh-my-promptfoo/issues/262)) ([0f5c1a3](https://github.com/allagentsdev/oh-my-promptfoo/commit/0f5c1a34181eaac7456c9bd390885840d00483fd))

## [1.38.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.37.0...v1.38.0) (2026-12-19)


### Features

* **assertions:** detect TypeSafe judges in llmAssert ([#258](https://github.com/allagentsdev/oh-my-promptfoo/issues/258)) ([5691386](https://github.com/allagentsdev/oh-my-promptfoo/commit/5691386ca61370cd541bc663402c53ee61039ba0))

## [1.37.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.36.0...v1.37.0) (2026-12-19)


### Features

* **assertions:** batch decision model questions in llmAssert ([#256](https://github.com/allagentsdev/oh-my-promptfoo/issues/256)) ([d7c8e6d](https://github.com/allagentsdev/oh-my-promptfoo/commit/d7c8e6df2f861061af79248e1a185627e035a1be))

## [1.36.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.35.1...v1.36.0) (2026-12-17)


### Features

* **pi:** run only explicit suite tools in candidate sessions ([#254](https://github.com/allagentsdev/oh-my-promptfoo/issues/254)) ([9b2394f](https://github.com/allagentsdev/oh-my-promptfoo/commit/9b2394fff8a2e597eb2643af6fa716d468073d67))

## [1.35.1](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.35.0...v1.35.1) (2026-12-16)


### Bug Fixes

* **pi:** report truncated prompt-only replies as errors ([#252](https://github.com/allagentsdev/oh-my-promptfoo/issues/252)) ([43fa38a](https://github.com/allagentsdev/oh-my-promptfoo/commit/43fa38a128ac27374eeb1570214a6da409198230))

## [1.35.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.34.5...v1.35.0) (2026-12-16)


### Features

* **pi:** support prompt-only candidates without tools or workspace context ([#250](https://github.com/allagentsdev/oh-my-promptfoo/issues/250)) ([10e5d79](https://github.com/allagentsdev/oh-my-promptfoo/commit/10e5d799b99cdbccf46d5ed3a2e3b518a85acee2))

## [1.34.5](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.34.4...v1.34.5) (2026-12-15)


### Bug Fixes

* **deps:** bump bundled ignore to 7.0.17 ([#245](https://github.com/allagentsdev/oh-my-promptfoo/issues/245)) ([445ec67](https://github.com/allagentsdev/oh-my-promptfoo/commit/445ec676cbdd9f77fb1266f8277b94c95ba68762))
* **deps:** update bundled OpenTelemetry packages ([#243](https://github.com/allagentsdev/oh-my-promptfoo/issues/243)) ([e135bd1](https://github.com/allagentsdev/oh-my-promptfoo/commit/e135bd1b06873dd8d007dbd6aa6c03419696766c))
* **deps:** validate compatibility with Promptfoo 0.127 ([#249](https://github.com/allagentsdev/oh-my-promptfoo/issues/249)) ([68fcee9](https://github.com/allagentsdev/oh-my-promptfoo/commit/68fcee9453ba3922ac44f993ab3c1a4c527da0d2))

## [1.34.4](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.34.3...v1.34.4) (2026-12-02)


### Bug Fixes

* explain missing package extensions in eval reports ([#236](https://github.com/allagentsdev/oh-my-promptfoo/issues/236)) ([50c8ab7](https://github.com/allagentsdev/oh-my-promptfoo/commit/50c8ab716862b109929982c5924e64e6db1627c8))

## [1.34.3](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.34.2...v1.34.3) (2026-12-02)


### Bug Fixes

* recognize file reads with Bash stderr redirects ([#239](https://github.com/allagentsdev/oh-my-promptfoo/issues/239)) ([9d1b6a2](https://github.com/allagentsdev/oh-my-promptfoo/commit/9d1b6a2e4f247020cbc9f00f60d46b561fd177b4))

## [1.34.2](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.34.1...v1.34.2) (2026-12-02)


### Bug Fixes

* **deps:** remediate release dependency audit findings ([#238](https://github.com/allagentsdev/oh-my-promptfoo/issues/238)) ([a476d6d](https://github.com/allagentsdev/oh-my-promptfoo/commit/a476d6da5722e882d486cc8c643b08c892d122f8))
* **deps:** upgrade Pi and Copilot SDK peers ([#230](https://github.com/allagentsdev/oh-my-promptfoo/issues/230)) ([bdf5887](https://github.com/allagentsdev/oh-my-promptfoo/commit/bdf588766620adfe37141f4dc6f4eb49bce3b603))
* label eval report costs as USD ([#237](https://github.com/allagentsdev/oh-my-promptfoo/issues/237)) ([ecfc047](https://github.com/allagentsdev/oh-my-promptfoo/commit/ecfc04759973d77e70e32a56a08c42bdfc7c0bd7))

## [1.34.1](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.34.0...v1.34.1) (2026-11-30)


### Bug Fixes

* complete explicitly zero grader token breakdowns ([#227](https://github.com/allagentsdev/oh-my-promptfoo/issues/227)) ([0d9689e](https://github.com/allagentsdev/oh-my-promptfoo/commit/0d9689e557e20d0516ac8c939f7a1f6639a0b598))

## [1.34.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.33.1...v1.34.0) (2026-11-30)


### Features

* show token breakdown in evaluation test details ([#225](https://github.com/allagentsdev/oh-my-promptfoo/issues/225)) ([ac99331](https://github.com/allagentsdev/oh-my-promptfoo/commit/ac9933194745f8c34e7e772a7696fdfd685ea6c4))

## [1.33.1](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.33.0...v1.33.1) (2026-11-27)


### Bug Fixes

* report zero grader usage for file-read ([#223](https://github.com/allagentsdev/oh-my-promptfoo/issues/223)) ([0172e0b](https://github.com/allagentsdev/oh-my-promptfoo/commit/0172e0b6b76d56cda9758677290ad93764ded8a1))

## [1.33.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.32.0...v1.33.0) (2026-11-27)


### Features

* add a file-read assertion for agent evaluations ([#222](https://github.com/allagentsdev/oh-my-promptfoo/issues/222)) ([5b92153](https://github.com/allagentsdev/oh-my-promptfoo/commit/5b92153ff98d2839428557d0dff5f570a3a7184d))


### Bug Fixes

* report Copilot MCP startup failures as provider errors ([#219](https://github.com/allagentsdev/oh-my-promptfoo/issues/219)) ([3a61fd2](https://github.com/allagentsdev/oh-my-promptfoo/commit/3a61fd2426c030fbbe652015cd3922aac5ee5e1e))
* **reporting:** distinguish zero from unknown grader usage ([#218](https://github.com/allagentsdev/oh-my-promptfoo/issues/218)) ([1ea3bf1](https://github.com/allagentsdev/oh-my-promptfoo/commit/1ea3bf1bbfe13f6e0abd6bee060c6ca0a762b1f4))

## [1.32.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.31.2...v1.32.0) (2026-11-23)


### Features

* show selected eval metrics in reports ([#211](https://github.com/allagentsdev/oh-my-promptfoo/issues/211)) ([fefbee0](https://github.com/allagentsdev/oh-my-promptfoo/commit/fefbee07bb3d1b470e99e1253beaa38f17bd547f))

## [1.31.2](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.31.1...v1.31.2) (2026-11-17)


### Bug Fixes

* **deps:** support Pi 1.5 and Copilot SDK 1.0.30 ([#204](https://github.com/allagentsdev/oh-my-promptfoo/issues/204)) ([eaf185c](https://github.com/allagentsdev/oh-my-promptfoo/commit/eaf185cfa6850a508ed641772fb989a841b111ed))

## [1.31.1](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.31.0...v1.31.1) (2026-11-16)


### Bug Fixes

* **deps:** update bundled OpenTelemetry to 3.1.0 ([#203](https://github.com/allagentsdev/oh-my-promptfoo/issues/203)) ([13e562a](https://github.com/allagentsdev/oh-my-promptfoo/commit/13e562ae88316481e4328c920cdcf9f29b60db02))

## [1.31.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.30.2...v1.31.0) (2026-11-10)

### Features

- explain eval measurements and preserve external run status ([#200](https://github.com/allagentsdev/oh-my-promptfoo/issues/200)) ([2c8757f](https://github.com/allagentsdev/oh-my-promptfoo/commit/2c8757f2b4fc673ab0df03317e1a424ea18c2bed))

  Report a current native export with its original process exit code without loading providers or rerunning graders. GitHub summaries explain unavailable measurements, show execution phases and use Candidate labels for any evaluation domain.

### Bug Fixes

- use score label in test details ([#201](https://github.com/allagentsdev/oh-my-promptfoo/issues/201)) ([143e70b](https://github.com/allagentsdev/oh-my-promptfoo/commit/143e70b802ecd6eebb5bd091d959bb5f494f2a47))

## [1.30.2](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.30.1...v1.30.2) (2026-11-09)

### Bug Fixes

- label unnamed skill checks with their target ([#195](https://github.com/allagentsdev/oh-my-promptfoo/issues/195)) ([b189c9f](https://github.com/allagentsdev/oh-my-promptfoo/commit/b189c9fde3a21182bd6a29a5f7583d954a4b06d3))

## [1.30.1](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.30.0...v1.30.1) (2026-11-09)

### Bug Fixes

- report native evaluation checks and costs accurately ([#193](https://github.com/allagentsdev/oh-my-promptfoo/issues/193)) ([fc9c998](https://github.com/allagentsdev/oh-my-promptfoo/commit/fc9c998755642cd98d3a526fa84ab8f2838b0318))

## [1.30.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.29.0...v1.30.0) (2026-11-09)

### Features

- **ci:** run native suites with local and shared CI reports ([#185](https://github.com/allagentsdev/oh-my-promptfoo/issues/185)) ([6c2b3c7](https://github.com/allagentsdev/oh-my-promptfoo/commit/6c2b3c7ff0ee1be47c1a6369c934e1f124fe1743))
- replay evaluation reports without model calls ([#192](https://github.com/allagentsdev/oh-my-promptfoo/issues/192)) ([833e280](https://github.com/allagentsdev/oh-my-promptfoo/commit/833e2808301159deb7281fa33d08d15f904a48bc))

### Bug Fixes

- **deps:** migrate OpenTelemetry 3 and preserve trace compatibility ([#181](https://github.com/allagentsdev/oh-my-promptfoo/issues/181)) ([7906e0f](https://github.com/allagentsdev/oh-my-promptfoo/commit/7906e0fe7ed44ce5650e2e28ec31239d430a42dc))
- **deps:** update supported Copilot and Pi SDK peers ([#182](https://github.com/allagentsdev/oh-my-promptfoo/issues/182)) ([fb91f79](https://github.com/allagentsdev/oh-my-promptfoo/commit/fb91f79cc8428b691ce7202ee02084aa369b835a))

## [1.29.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.28.1...v1.29.0) (2026-11-05)

### Features

- **assertions:** inherit Copilot workspace judges and decode captured text ([aca3af7](https://github.com/allagentsdev/oh-my-promptfoo/commit/aca3af771907f533767c408dbefe86f9f4dcf3a3))

### Bug Fixes

- let consumers choose promptfoo versions ([#186](https://github.com/allagentsdev/oh-my-promptfoo/issues/186)) ([1153955](https://github.com/allagentsdev/oh-my-promptfoo/commit/1153955ed28518b37acf390a46bc7331fc873b12))

## [1.28.1](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.28.0...v1.28.1) (2026-11-01)

### Bug Fixes

- **ci:** block previews that ignore explicit release versions ([#179](https://github.com/allagentsdev/oh-my-promptfoo/issues/179)) ([cc1b1ec](https://github.com/allagentsdev/oh-my-promptfoo/commit/cc1b1ec3697e7318554c3a7513b4a8d7669b962b))

## [1.28.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.27.0...v1.28.0) (2026-10-28)

### Features

- **copilot:** support native Promptfoo conversations ([#177](https://github.com/allagentsdev/oh-my-promptfoo/issues/177)) ([c404f38](https://github.com/allagentsdev/oh-my-promptfoo/commit/c404f38565c48f83b922e7ef45fb666ead67207d))

## [1.27.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.26.0...v1.27.0) (2026-10-26)

### ⚠ BREAKING CHANGES

- **assertions:** default llmAssert and agentAssert to binary scoring ([#170](https://github.com/allagentsdev/oh-my-promptfoo/issues/170))

### Features

- **assertions:** default llmAssert and agentAssert to binary scoring ([#170](https://github.com/allagentsdev/oh-my-promptfoo/issues/170)) ([db20931](https://github.com/allagentsdev/oh-my-promptfoo/commit/db209311efbce566fb23343989f1159b4e35ee4e))

### Miscellaneous Chores

- release 1.27.0 ([#172](https://github.com/allagentsdev/oh-my-promptfoo/issues/172)) ([e3959cb](https://github.com/allagentsdev/oh-my-promptfoo/commit/e3959cb80b788fdfd79002680db67edb3a801ffb))

## [1.26.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.25.0...v1.26.0) (2026-10-26)

### Features

- **assertions:** add deterministic workspace-file grading ([#164](https://github.com/allagentsdev/oh-my-promptfoo/issues/164)) ([173d675](https://github.com/allagentsdev/oh-my-promptfoo/commit/173d67538f0405a933dad4b8e2da784ce0a84d2b))
- **assertions:** match executed shell commands in tool selectors ([#168](https://github.com/allagentsdev/oh-my-promptfoo/issues/168)) ([92a0759](https://github.com/allagentsdev/oh-my-promptfoo/commit/92a0759cbd74c25e87f167eafb843aae83042f45))

## [1.25.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.24.0...v1.25.0) (2026-10-26)

### Features

- **assertions:** attach captured workspace evidence to judge prompts ([#166](https://github.com/allagentsdev/oh-my-promptfoo/issues/166)) ([0215ac3](https://github.com/allagentsdev/oh-my-promptfoo/commit/0215ac3ce32278743c86f2506ad25be0b6143f3c))

## [1.24.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.23.1...v1.24.0) (2026-10-26)

### Features

- **assertions:** add required gates without score inflation ([#159](https://github.com/allagentsdev/oh-my-promptfoo/issues/159)) ([7951634](https://github.com/allagentsdev/oh-my-promptfoo/commit/7951634e1b2886841b3606b609a5453f23c05184))

## [1.23.1](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.23.0...v1.23.1) (2026-10-25)

### Bug Fixes

- **copilot:** credit verified shell reads of skills ([#160](https://github.com/allagentsdev/oh-my-promptfoo/issues/160)) ([e948362](https://github.com/allagentsdev/oh-my-promptfoo/commit/e94836257db1f907b82b62d092c0f549184b5b4e))

## [1.23.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.22.4...v1.23.0) (2026-10-25)

### Features

- **assertions:** certify bounded tool inventories (U2) ([#155](https://github.com/allagentsdev/oh-my-promptfoo/issues/155)) ([8d07620](https://github.com/allagentsdev/oh-my-promptfoo/commit/8d076204db699c968bb333b3bf9121356e1bdf6d))
- **assertions:** let Codex graders read through a sandboxed shell ([#156](https://github.com/allagentsdev/oh-my-promptfoo/issues/156)) ([4271594](https://github.com/allagentsdev/oh-my-promptfoo/commit/427159439b3bdf53dbaa0ab477fe8b656790f009))
- **mcp:** run contained stdio tools in agent delegates ([#154](https://github.com/allagentsdev/oh-my-promptfoo/issues/154)) ([082580d](https://github.com/allagentsdev/oh-my-promptfoo/commit/082580da2801b1ac563fe087a8432b02d8378388))
- **providers:** pass native delegate config through to Promptfoo ([#157](https://github.com/allagentsdev/oh-my-promptfoo/issues/157)) ([2332c03](https://github.com/allagentsdev/oh-my-promptfoo/commit/2332c034aaa56ba905f0a8ce7da9028cd1cd47a0))

### Bug Fixes

- **deps:** override audited Zod, undici and MSAL transitive dependencies ([#158](https://github.com/allagentsdev/oh-my-promptfoo/issues/158)) ([9cdb001](https://github.com/allagentsdev/oh-my-promptfoo/commit/9cdb0014ebdf4be4173166dfad5d8401b4fc4e72))
- **workspace:** report hardlinked ignore rules distinctly ([#151](https://github.com/allagentsdev/oh-my-promptfoo/issues/151)) ([89288ca](https://github.com/allagentsdev/oh-my-promptfoo/commit/89288ca7095f3af0fdf00a62d6bdf1a7fca6bcef)), closes [#145](https://github.com/allagentsdev/oh-my-promptfoo/issues/145)

## [1.22.4](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.22.3...v1.22.4) (2026-10-24)

### Bug Fixes

- **workspace:** canonicalize Windows paths in the workspace reader ([#148](https://github.com/allagentsdev/oh-my-promptfoo/issues/148)) ([0f013e2](https://github.com/allagentsdev/oh-my-promptfoo/commit/0f013e20199364bded3990a352c2fb04d16c0957))

## [1.22.3](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.22.2...v1.22.3) (2026-10-24)

### Bug Fixes

- **tests:** make platform validation pass on macOS and Windows ([#142](https://github.com/allagentsdev/oh-my-promptfoo/issues/142)) ([d7d0cb2](https://github.com/allagentsdev/oh-my-promptfoo/commit/d7d0cb2b839b295ae1fe4bf442ca0c58e11123d1))

## [1.22.2](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.22.1...v1.22.2) (2026-10-24)

### Bug Fixes

- **providers:** use Copilot model limits and no default temperature in CopilotModel ([#141](https://github.com/allagentsdev/oh-my-promptfoo/issues/141)) ([94e8f5a](https://github.com/allagentsdev/oh-my-promptfoo/commit/94e8f5ab1ba600a748763d3b1c51930db86e48ec))
- **workspace:** capture file changes for large Git sources ([#144](https://github.com/allagentsdev/oh-my-promptfoo/issues/144)) ([daaf17e](https://github.com/allagentsdev/oh-my-promptfoo/commit/daaf17e63854b6a32e5c1131405b0b8f904189e6))
- **workspace:** never read hardlinked files during change capture ([#145](https://github.com/allagentsdev/oh-my-promptfoo/issues/145)) ([b1b0146](https://github.com/allagentsdev/oh-my-promptfoo/commit/b1b01464517134dd6de678a322d8083a07ebfeae))

## [1.22.1](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.22.0...v1.22.1) (2026-10-23)

### Bug Fixes

- **assertions:** keep judge cache-token details in llmAssert usage ([#138](https://github.com/allagentsdev/oh-my-promptfoo/issues/138)) ([1d8e2b0](https://github.com/allagentsdev/oh-my-promptfoo/commit/1d8e2b0ebb862ef31122e01f637f85c72b3ce179))

## [1.22.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.21.2...v1.22.0) (2026-10-23)

### Features

- **providers:** move every provider under ./providers without the Provider suffix ([#135](https://github.com/allagentsdev/oh-my-promptfoo/issues/135)) ([6247490](https://github.com/allagentsdev/oh-my-promptfoo/commit/6247490e98e25fe41caf079185a09455d47f4795))
- **providers:** route CopilotModel to each model's Copilot API ([#137](https://github.com/allagentsdev/oh-my-promptfoo/issues/137)) ([aea64fd](https://github.com/allagentsdev/oh-my-promptfoo/commit/aea64fd748593144f9dc42e34006cc772055f3d5))

## [1.21.2](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.21.1...v1.21.2) (2026-10-23)

### Bug Fixes

- **judge:** resolve judge providers from the eval's install, not the working directory ([#132](https://github.com/allagentsdev/oh-my-promptfoo/issues/132)) ([a79426d](https://github.com/allagentsdev/oh-my-promptfoo/commit/a79426dd7a6a4b53cb6c4111adbdff6ec017b103))

## [1.21.1](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.21.0...v1.21.1) (2026-10-23)

### Bug Fixes

- **protocol:** keep Copilot accounting when stopping runners on Windows ([#130](https://github.com/allagentsdev/oh-my-promptfoo/issues/130)) ([0604ec9](https://github.com/allagentsdev/oh-my-promptfoo/commit/0604ec912aa29748512a1a462e5a80f0a3edea62)), closes [#128](https://github.com/allagentsdev/oh-my-promptfoo/issues/128)

## [1.21.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.20.6...v1.21.0) (2026-10-23)

### Features

- **providers:** add Copilot Responses provider ([#127](https://github.com/allagentsdev/oh-my-promptfoo/issues/127)) ([bc28bb2](https://github.com/allagentsdev/oh-my-promptfoo/commit/bc28bb23a847b0f140baeb1462611934fcbf0cf1))

## [1.20.6](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.20.5...v1.20.6) (2026-10-23)

### Bug Fixes

- **copilot:** accept redacted Skill-loader content as bounded evidence ([#124](https://github.com/allagentsdev/oh-my-promptfoo/issues/124)) ([20776de](https://github.com/allagentsdev/oh-my-promptfoo/commit/20776dedb0b20c88b32908c294f0cbffbb9df9fc))

## [1.20.5](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.20.4...v1.20.5) (2026-10-23)

### Bug Fixes

- allow shared native rubric defaults ([#122](https://github.com/allagentsdev/oh-my-promptfoo/issues/122)) ([3700f9a](https://github.com/allagentsdev/oh-my-promptfoo/commit/3700f9af1f235ecb6f41b8e4e8b6cfefe5d9b071))

## [1.20.4](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.20.3...v1.20.4) (2026-10-23)

### Bug Fixes

- **copilot:** preserve session and judge usage accounting ([#116](https://github.com/allagentsdev/oh-my-promptfoo/issues/116)) ([752f9c6](https://github.com/allagentsdev/oh-my-promptfoo/commit/752f9c66b04ba53a1380b0af96b9c46e2f12134a))
- preserve nested accounting and remove obsolete diff types ([#121](https://github.com/allagentsdev/oh-my-promptfoo/issues/121)) ([3b183ce](https://github.com/allagentsdev/oh-my-promptfoo/commit/3b183ce5b62355378f1d73cbbd7cfe79d6672602))

## [1.20.3](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.20.2...v1.20.3) (2026-10-23)

### Bug Fixes

- **deps:** complete dependency upgrades and release safeguards ([#117](https://github.com/allagentsdev/oh-my-promptfoo/issues/117)) ([451a0e2](https://github.com/allagentsdev/oh-my-promptfoo/commit/451a0e2169baaf71371e470da2adc74dee768968))

## [1.20.2](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.20.1...v1.20.2) (2026-10-22)

### Bug Fixes

- **deps:** remediate audits and maintain bun dependencies ([#110](https://github.com/allagentsdev/oh-my-promptfoo/issues/110)) ([0f94061](https://github.com/allagentsdev/oh-my-promptfoo/commit/0f940614c4cfb256c4e864485902f1d120649ade))
- **deps:** resolve `ip-address` to `10.7.4` within existing ranges for [GHSA-rxp7-6hxx-x8q5](https://github.com/advisories/GHSA-rxp7-6hxx-x8q5), retaining the reviewed FTP and Forge overrides ([#114](https://github.com/allagentsdev/oh-my-promptfoo/pull/114)).

## [1.20.1](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.20.0...v1.20.1) (2026-10-22)

### Bug Fixes

- **provider:** allow Promptfoo's native grader selection ([#108](https://github.com/allagentsdev/oh-my-promptfoo/issues/108)) ([99aba56](https://github.com/allagentsdev/oh-my-promptfoo/commit/99aba564f35344e7ae3063a4990a79b468811fb6))

## [1.20.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.19.0...v1.20.0) (2026-10-22)

### Features

- **assertions:** take a per-assertion llmAssert judge from config.provider ([#105](https://github.com/allagentsdev/oh-my-promptfoo/issues/105)) ([bc01b6e](https://github.com/allagentsdev/oh-my-promptfoo/commit/bc01b6eaea9ef2574a926b57f9eb1485dcbcae92))

## [1.19.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.18.0...v1.19.0) (2026-10-22)

### ⚠ BREAKING CHANGES

- **assertions:** llmAssert no longer reads OPENAI_MODEL, OPENAI_API_KEY or OPENAI_BASE_URL, and no longer rewrites an Azure resource root to /openai/v1 or sends an api-key header. Name the judge with defaultTest.options.provider, a test's options.provider or --grader (for example --grader openai:chat:<model>); Promptfoo's OpenAI provider reads OPENAI_API_KEY and OPENAI_BASE_URL as given, so Azure users set OPENAI_BASE_URL=https://<resource>.openai.azure.com/openai/v1. Judge outages are now FAIL rows with graderError instead of ERROR rows, so --retry-errors no longer re-runs them; use --filter-failing <evalId>.

### Features

- **assertions:** take llmAssert's judge from Promptfoo's grading provider ([#103](https://github.com/allagentsdev/oh-my-promptfoo/issues/103)) ([b56ca83](https://github.com/allagentsdev/oh-my-promptfoo/commit/b56ca83d8cf5ce419c88089a68e68ac136e74179))

## [1.18.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.17.0...v1.18.0) (2026-10-22)

### Features

- **assertions:** add per-component threshold to llmAssert and agentAssert ([#100](https://github.com/allagentsdev/oh-my-promptfoo/issues/100)) ([ac212bd](https://github.com/allagentsdev/oh-my-promptfoo/commit/ac212bd34fd1c994bb66f047f67f6260742e3fcb)), closes [#98](https://github.com/allagentsdev/oh-my-promptfoo/issues/98)

## [1.17.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.16.0...v1.17.0) (2026-10-22)

### Features

- **provider:** run skill-gated evaluations with Pi ([#90](https://github.com/allagentsdev/oh-my-promptfoo/issues/90)) ([536c1d2](https://github.com/allagentsdev/oh-my-promptfoo/commit/536c1d289a0ebfbb9a6034ae7f9f7e4c2d2f2b7b))

### Bug Fixes

- **assertions:** frame llmAssert's answer in &lt;Output&gt; like llm-rubric ([#96](https://github.com/allagentsdev/oh-my-promptfoo/issues/96)) ([84e1e40](https://github.com/allagentsdev/oh-my-promptfoo/commit/84e1e401118553bf2e5771f45ba5584ea33f005c)), closes [#93](https://github.com/allagentsdev/oh-my-promptfoo/issues/93)
- **workspace:** remove half-made runtime roots and name unmarked leftovers ([#97](https://github.com/allagentsdev/oh-my-promptfoo/issues/97)) ([f08e1e1](https://github.com/allagentsdev/oh-my-promptfoo/commit/f08e1e1831693ad136bf09f27b888a75a30f18fb))

## [1.16.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.15.0...v1.16.0) (2026-10-21)

### Features

- **assertions:** grade live workspaces with read-only agent delegates ([#80](https://github.com/allagentsdev/oh-my-promptfoo/issues/80)) ([8da0f0c](https://github.com/allagentsdev/oh-my-promptfoo/commit/8da0f0c245998dbc8ed9e29aaf3409981c0670ab)), closes [#76](https://github.com/allagentsdev/oh-my-promptfoo/issues/76)
- **assertions:** remove llmAssert candidate in favour of rubricPrompt ([#87](https://github.com/allagentsdev/oh-my-promptfoo/issues/87)) ([c0ae8c7](https://github.com/allagentsdev/oh-my-promptfoo/commit/c0ae8c74848f5b318ceb374ef82607082941b085))
- **provider:** resolve source paths against the eval config directory ([#88](https://github.com/allagentsdev/oh-my-promptfoo/issues/88)) ([92eaecb](https://github.com/allagentsdev/oh-my-promptfoo/commit/92eaecbe89ae5c46ff58934d6312502bb3c2e0d7)), closes [#86](https://github.com/allagentsdev/oh-my-promptfoo/issues/86)

## [1.15.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.14.0...v1.15.0) (2026-10-21)

### Features

- **provider:** rename fileChanges.generatedFiles to changedFiles ([#83](https://github.com/allagentsdev/oh-my-promptfoo/issues/83)) ([5fd0c83](https://github.com/allagentsdev/oh-my-promptfoo/commit/5fd0c8342c05c6508efc18b2893b26047c2dddb3))

## [1.14.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.13.0...v1.14.0) (2026-10-21)

### Features

- **assertions:** match llm-rubric template features ([#79](https://github.com/allagentsdev/oh-my-promptfoo/issues/79)) ([98f25f7](https://github.com/allagentsdev/oh-my-promptfoo/commit/98f25f7370246c675ce2b9503819fa40a0eef5dc)), closes [#78](https://github.com/allagentsdev/oh-my-promptfoo/issues/78)
- **assertions:** tighten the llmAssert grader prompt and treat claimed edits, builds and tests as unverified ([#81](https://github.com/allagentsdev/oh-my-promptfoo/issues/81)) ([0fe9463](https://github.com/allagentsdev/oh-my-promptfoo/commit/0fe946382d411ade2c35ea41ac348f064cc44ea8))

## [1.13.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.12.0...v1.13.0) (2026-10-21)

### Features

- **assertions:** take llmAssert suite instructions as rubricPrompt and render test variables ([#75](https://github.com/allagentsdev/oh-my-promptfoo/issues/75)) ([6d9acef](https://github.com/allagentsdev/oh-my-promptfoo/commit/6d9acefa323da1200e11322b540242ee46d2add6))

## [1.12.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.11.0...v1.12.0) (2026-10-21)

### Features

- **workspace:** let local sources share a destination ([#72](https://github.com/allagentsdev/oh-my-promptfoo/issues/72)) ([536976c](https://github.com/allagentsdev/oh-my-promptfoo/commit/536976cb2b63dad9a5313378975d056ea66298e2))

## [1.11.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.10.0...v1.11.0) (2026-10-21)

### Features

- **assertions:** add a binary scoring mode to llmAssert ([#69](https://github.com/allagentsdev/oh-my-promptfoo/issues/69)) ([0487ee3](https://github.com/allagentsdev/oh-my-promptfoo/commit/0487ee39211a86599e19b8236eebcac18cd24e74))

## [1.10.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.9.1...v1.10.0) (2026-10-16)

### Features

- **assertions:** report grader token usage from llmAssert ([#67](https://github.com/allagentsdev/oh-my-promptfoo/issues/67)) ([f3ba075](https://github.com/allagentsdev/oh-my-promptfoo/commit/f3ba075c73f56f0690cdcbc01b21fe47a4853f4f))

## [1.9.1](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.9.0...v1.9.1) (2026-10-07)

### Bug Fixes

- **assertions:** require judge pass and score floor for each rubric ([#65](https://github.com/allagentsdev/oh-my-promptfoo/issues/65)) ([e6f5428](https://github.com/allagentsdev/oh-my-promptfoo/commit/e6f5428a70c1b94307177e33d5fdb47480e89340))

## [1.9.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.8.0...v1.9.0) (2026-10-07)

### Features

- **workspace:** stage trusted local sources and upgrade Copilot SDK ([#63](https://github.com/allagentsdev/oh-my-promptfoo/issues/63)) ([caf4fb9](https://github.com/allagentsdev/oh-my-promptfoo/commit/caf4fb9cbdafe8d7b64e9c3da8ae2ae718b9e158))

## [1.8.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.7.2...v1.8.0) (2026-10-07)

### Features

- **provider:** configure workspace preparation timeout independently ([#60](https://github.com/allagentsdev/oh-my-promptfoo/issues/60)) ([fa2642b](https://github.com/allagentsdev/oh-my-promptfoo/commit/fa2642bb17acf4c880c31fb9b71add7cd9d88cca))

**Breaking configuration change:** `workspace.limits.timeoutMs` is rejected.
Move it to `config.workspaceTimeoutMs` or set
`ALLAGENTS_WORKSPACE_TIMEOUT_MS`. `config.timeoutMs` still limits the agent call.

## [1.7.2](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.7.1...v1.7.2) (2026-10-07)

### Bug Fixes

- **promptfoo:** support 0.124 alongside 0.122 ([#58](https://github.com/allagentsdev/oh-my-promptfoo/issues/58)) ([cd1a4ee](https://github.com/allagentsdev/oh-my-promptfoo/commit/cd1a4ee6c1bb33a7ac1cb74ae094a4f1bf8085fa))

## [1.7.1](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.7.0...v1.7.1) (2026-10-06)

### Bug Fixes

- **copilot:** load and attest scoped workspace skills ([#56](https://github.com/allagentsdev/oh-my-promptfoo/issues/56)) ([a3f7298](https://github.com/allagentsdev/oh-my-promptfoo/commit/a3f72984a632ed8646105a29e9ea6659e24ada63))

## [1.7.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.6.0...v1.7.0) (2026-10-06)

### Features

- **assertions:** publish batched rubric grader ([#54](https://github.com/allagentsdev/oh-my-promptfoo/issues/54)) ([f70a48a](https://github.com/allagentsdev/oh-my-promptfoo/commit/f70a48ad8d3ab4a4b09a4506aa8f36186dc5fa68))

## 1.6.0 (2026-10-03)

- Publish the package as `oh-my-promptfoo`.
- Preserve provider behavior and existing workspace cache ownership markers.

## [1.5.2](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.5.1...v1.5.2) (2026-10-02)

### Performance Improvements

- verify independent protected sources in parallel ([#47](https://github.com/allagentsdev/oh-my-promptfoo/issues/47)) ([6db1694](https://github.com/allagentsdev/oh-my-promptfoo/commit/6db169430ea82e756aa5df1eb05d758d685803a0))

## [1.5.1](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.5.0...v1.5.1) (2026-10-02)

### Performance Improvements

- measure protected Git and stamp checks by ordinal ([#45](https://github.com/allagentsdev/oh-my-promptfoo/issues/45)) ([b35e060](https://github.com/allagentsdev/oh-my-promptfoo/commit/b35e06062240e286945ea0e8ec10d60cdfeadb1e))

## 1.5.0 (2026-10-02)

- Publish the package under the intermediate scoped name.
- Expose the workspace provider through its `:default` Promptfoo export.
- Keep existing cache ownership markers compatible with earlier installations.

## [1.4.2](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.4.1...v1.4.2) (2026-10-02)

### Bug Fixes

- expose workspace case ordinal for graded rows ([#40](https://github.com/allagentsdev/oh-my-promptfoo/issues/40)) ([d73ce95](https://github.com/allagentsdev/oh-my-promptfoo/commit/d73ce958069508c46812ea03080aaec6d140faba))

## [1.4.1](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.4.0...v1.4.1) (2026-10-01)

### Performance Improvements

- parallelize protected tree stamp metadata reads ([#38](https://github.com/allagentsdev/oh-my-promptfoo/issues/38)) ([ef83c71](https://github.com/allagentsdev/oh-my-promptfoo/commit/ef83c71e58280d5171bee30e12c5f8e59a504c3d))

## [1.4.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.3.4...v1.4.0) (2026-10-01)

### Features

- consume trusted pinned Git views without rebuilding seed ([#36](https://github.com/allagentsdev/oh-my-promptfoo/issues/36)) ([35d4210](https://github.com/allagentsdev/oh-my-promptfoo/commit/35d42104344e8fa3f272ccf9e5ca9b4f8fd9297c))

## [1.3.4](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.3.3...v1.3.4) (2026-10-01)

### Performance Improvements

- avoid repeated full-cache admission walks ([#34](https://github.com/allagentsdev/oh-my-promptfoo/issues/34)) ([fc066f2](https://github.com/allagentsdev/oh-my-promptfoo/commit/fc066f20234ecdefd1e4a41900a017e25d587bf3))

## [1.3.3](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.3.2...v1.3.3) (2026-10-01)

### Performance Improvements

- measure protected checkout preparation phases ([#32](https://github.com/allagentsdev/oh-my-promptfoo/issues/32)) ([401062b](https://github.com/allagentsdev/oh-my-promptfoo/commit/401062b2a17a5bfed0c49d6de802beea8a0d17f9))

## [1.3.2](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.3.1...v1.3.2) (2026-10-01)

### Performance Improvements

- fetch only pinned HTTPS Git commit ([#30](https://github.com/allagentsdev/oh-my-promptfoo/issues/30)) ([48ce619](https://github.com/allagentsdev/oh-my-promptfoo/commit/48ce619f1c158bb5270700d2b9f0799880241033))

## [1.3.1](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.3.0...v1.3.1) (2026-10-01)

### Bug Fixes

- verify protected checkout after agent completion ([#28](https://github.com/allagentsdev/oh-my-promptfoo/issues/28)) ([e331589](https://github.com/allagentsdev/oh-my-promptfoo/commit/e331589466618652d11197e612f612551cf76ced))

## [1.3.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.2.1...v1.3.0) (2026-10-01)

### Features

- emit privacy-safe workspace eval progress milestones ([#26](https://github.com/allagentsdev/oh-my-promptfoo/issues/26)) ([1588641](https://github.com/allagentsdev/oh-my-promptfoo/commit/1588641349cab57c595c6c3711c66cc0a33375a1))

## [1.2.1](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.2.0...v1.2.1) (2026-10-01)

### Bug Fixes

- **workspace:** reuse bounded tmpfs across Git sources ([#24](https://github.com/allagentsdev/oh-my-promptfoo/issues/24)) ([da1faa1](https://github.com/allagentsdev/oh-my-promptfoo/commit/da1faa1242246d09d843c7fcee91189a67116b53))

## [1.2.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.1.0...v1.2.0) (2026-10-01)

### Features

- **workspace:** remove OverlayFS and add copy-only mode ([#22](https://github.com/allagentsdev/oh-my-promptfoo/issues/22)) ([fc1f8e0](https://github.com/allagentsdev/oh-my-promptfoo/commit/fc1f8e0c36e3e8ef815d763da6fffac94294fb0f))

Linux workspaces no longer mount OverlayFS. The default tries unprivileged
reflinks, then admits a full copy only when disk space suffices; a large
writable workspace that previously required OverlayFS may now fail admission.
`copy-only` always uses independent copies and may increase peak disk use.

## [1.1.0](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.0.1...v1.1.0) (2026-09-30)

### Features

- **copilot:** report observed skill reads to Promptfoo ([#19](https://github.com/allagentsdev/oh-my-promptfoo/issues/19)) ([a4e6f90](https://github.com/allagentsdev/oh-my-promptfoo/commit/a4e6f9095233ada25f103c90d359311e39ab72d5))

### Bug Fixes

- support native Windows workspace isolation ([#17](https://github.com/allagentsdev/oh-my-promptfoo/issues/17)) ([3d18b5d](https://github.com/allagentsdev/oh-my-promptfoo/commit/3d18b5dc8824690a9f2d3913b4311a2cb9494ca0))
- **workspace:** preserve Git modes with restrictive umask ([#18](https://github.com/allagentsdev/oh-my-promptfoo/issues/18)) ([2e507af](https://github.com/allagentsdev/oh-my-promptfoo/commit/2e507af2aabeff81c763ba5378562eaefc0774fd))

## [1.0.1](https://github.com/allagentsdev/oh-my-promptfoo/compare/v1.0.0...v1.0.1) (2026-09-30)

### Bug Fixes

- resolve new Release Please PR before list indexing ([#14](https://github.com/allagentsdev/oh-my-promptfoo/issues/14)) ([52822fc](https://github.com/allagentsdev/oh-my-promptfoo/commit/52822fc0990145461cc311a8c4201b1475e024cd))
- wait for npm registry indexing after publication ([#12](https://github.com/allagentsdev/oh-my-promptfoo/issues/12)) ([98fa55a](https://github.com/allagentsdev/oh-my-promptfoo/commit/98fa55ac1d511df5e4e5bdce1fae721e0f14676d))
