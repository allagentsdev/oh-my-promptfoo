# Grading guide

oh-my-promptfoo ships batched and workspace-aware Promptfoo assertions. `llmAssert` is Promptfoo's
`llm-rubric` batched: one judge request scores many named criteria, and each
criterion gets its own score in the results. `agentAssert` uses the same
criteria format, but a read-only agent judge inspects the test's workspace,
so it can grade what the agent changed rather than what it said.

Both are referenced as JavaScript assertions:
`package:oh-my-promptfoo/assertions:llmAssert` and
`package:oh-my-promptfoo/assertions:agentAssert`. `llmAssert` grades with the
judge you name in Promptfoo's provider config, the same settings `llm-rubric`
reads; [Choosing llmAssert's judge](#choosing-llmasserts-judge) shows how.

## Choosing llmAssert's judge

### No judge configured

```yaml
assert:
  - type: javascript
    value: package:oh-my-promptfoo/assertions:llmAssert
    config:
      components:
        - metric: names-the-file
          value: The answer names the file to change.
```

With no judge set anywhere, `llmAssert` stops before it sends any request, and
the row is an ERROR:

> llmAssert has no judge. Set defaultTest.options.provider for the suite, a
> test's options.provider, or pass --grader.

`llm-rubric` instead picks a default grader from whatever credentials are
present. Promptfoo doesn't export that choice to packages yet. If it does,
`llmAssert` can use it in a later minor release with no config change.

### One judge for the suite

Write it where `llm-rubric` reads it. Every `llmAssert` and every model-graded
Promptfoo assertion in the suite uses it:

```yaml
defaultTest:
  options:
    provider:
      id: openai:chat:gpt-6-sol
      config:
        temperature: 0
        response_format: { type: json_object }
```

### One judge for a test

A test's own `options.provider` replaces the suite's judge for that test, as it
does in Promptfoo:

```yaml
tests:
  - vars: { task: Explain the failing build. }
    options:
      provider: anthropic:messages:claude-sonnet-5
```

### One assertion, different judge

Name the judge for the suite, the test or the run, as above: one judge per
suite keeps it in a single place a reader can find. When one assertion really
needs its own judge, for example a second opinion beside the suite's judge in
the same test, put it in that assertion's `config.provider`:

```yaml
- type: javascript
  value: package:oh-my-promptfoo/assertions:llmAssert
  config:
    provider: anthropic:messages:claude-sonnet-5
    components: [...]
```

It takes an id, a provider object or a `{ text: … }` map, including a
`Fallback` chain, and it beats the test's `options.provider`,
`--grader` and `defaultTest.options.provider`, the way an assertion's
`provider:` does for `llm-rubric`. An empty value (`provider:` with nothing
after it, or `""`) counts as unset, as it does for `llm-rubric`. A provider
instance works only when you call `llmAssert` yourself: Promptfoo copies an
assertion's `config` with `structuredClone` before a package function sees it,
which drops the instance's methods. It lives in `config` because Promptfoo
doesn't pass an assertion's own `provider:` to package functions. Writing
`provider:` beside `config:` on an `llmAssert` assertion is a configuration
error, and the row is an ERROR:

> llmAssert does not see provider: beside config: (Promptfoo does not pass it
> to package assertions): move it into this assertion's config.provider, or
> set the judge for the suite in defaultTest.options.provider, for a test in
> its options.provider, or for the run with --grader

### A fallback chain

`Fallback` tries judges in order and moves to the next one only after a
retryable failure such as a rate limit or an outage. It is an ordinary provider,
so it goes anywhere a judge goes, and native `llm-rubric` in the same suite uses
it too:

```yaml
defaultTest:
  options:
    provider:
      id: package:oh-my-promptfoo/providers:Fallback
      config:
        providers: # tried in order
          - id: openai:chat:gpt-6-sol
            label: primary
            config:
              maxRetries: 1 # fail over fast instead of backing off
          - id: azure:chat:my-deployment
            config: { maxRetries: 1 }
          - anthropic:messages:claude-sonnet-5
        cooldownMs: 30000 # optional, the default
```

Each entry in `providers` is written the way you'd write a single judge: an id,
a provider object, or a `{ text: … }` map. Promptfoo's OpenAI provider already
retries a 429 or a timeout with exponential backoff (`maxRetries`, default 4,
starting from `PROMPTFOO_REQUEST_BACKOFF_MS`, 5 seconds), which can hold a row
for over a minute before the chain moves on. `maxRetries: 1` on the judges in a
chain fails over in seconds.

### From the command line

```sh
promptfoo eval -c suite.yaml --grader openai:chat:gpt-6-sol
```

`--grader` replaces `defaultTest.options.provider`, including a fallback chain.
It does not replace a test's `options.provider` or an assertion's
`config.provider`, which is how it behaves for `llm-rubric`. It takes only an
id, so a chain has to go in `defaultTest`.

### Where the judge comes from

The first match wins:

| #   | Where                             | Same as `llm-rubric`?                                                |
| --- | --------------------------------- | -------------------------------------------------------------------- |
| 1   | the assertion's `config.provider` | Yes, but in `config`: `llm-rubric` reads the assertion's `provider:` |
| 2   | the test's `options.provider`     | Yes                                                                  |
| 3   | `--grader`                        | Yes                                                                  |
| 4   | `defaultTest.options.provider`    | Yes                                                                  |
| —   | nothing set: configuration error  | No: `llm-rubric` falls back to a credential-based default            |

`metadata.judge` in the result names the judge that graded it: its label, or
its id.

A judge can be written in the shapes Promptfoo accepts for a grader:

- a provider id such as `openai:chat:gpt-6-sol`;
- a provider object with an `id`, plus `config`, `label` and `env` as needed;
- a provider instance, used as it is;
- a `{ text: … }` map, of which `llmAssert` uses `text`.

A list of judges is rejected with a message that points to `Fallback`.
Promptfoo rejects lists here too, so a list would also break every
`llm-rubric` that shares the setting. Promptfoo renders `{{ env.NAME }}`
templates in the id and config before `llmAssert` sees them.
See [ADR 0012](adr/0012-llm-assert-judge-from-promptfoo-grading-provider.md)
for why the judge works this way.

### Fallback rules

- **When it moves on.** The judge returned an error with HTTP status 408, 429,
  any 5xx, or 0 (Promptfoo's code for network failures and timeouts). A 429
  counts whether it is a rate limit or an exhausted quota, because the next
  judge is usually a different account. For a provider that attaches no HTTP
  status, the error is classified the way Promptfoo classifies it: broken
  pipes and connection resets (by error code too), timeouts, refused
  connections, socket hang-ups, transient TLS errors (but not certificate or
  protocol-version failures, which are permanent), network errors,
  502/503/504, 429 and rate-limit or quota messages move on.
- **When it stops.** On a good reply, or on any other error (400, 401, 403,
  404, 422, a content filter), which it returns as the answer. A misconfigured
  primary should be visible, not quietly covered by the next judge. A judge
  that throws (missing credentials, unknown id) is re-thrown, unless its
  error is one of the transient errors above. A cancelled evaluation is
  re-thrown too: it never moves on to the next judge or cools a judge down.
- **Retries.** Each judge is called once per request and keeps its own
  retries, so attempts don't multiply. `Fallback` declares
  `handlesOwnRetries`, so Promptfoo's scheduler doesn't re-run the whole chain
  either.
- **Cooldown.** A judge that failed retryably is skipped by later requests in
  the same process for `cooldownMs` (default 30,000 ms) or for the judge's
  `Retry-After`, whichever is longer, so `cooldownMs: 0` leaves only the
  `Retry-After`. Without this, every row in a rate-limit storm would wait
  through the primary's backoff first. A cooldown belongs to that judge as
  configured, including its environment, so the same provider id under another
  account or another provider instance is not skipped. If every judge is
  cooling down, it tries the one whose cooldown ends first. A success clears
  that judge's cooldown.
- **Result.** The answering judge's reply, with token usage across attempts and
  scalar cost only for complete compatible accounting, plus `metadata.fallback`:
  `answeredBy` (the judge's label or id) and `attempts`, one
  `{ provider, status, error, cached, latencyMs }` per judge tried. A retained
  permanent call/load failure carries `permanentError: true`; nested fallbacks
  preserve that disposition instead of retrying from stale earlier HTTP metadata.
  The wrapper is cached only when all its leaf attempts were cached.
  `llmAssert` copies these diagnostics into its result
  metadata. If every judge fails, the error lists each one, for example
  `All 3 judges failed: primary: …; …`, and says how many were skipped while
  cooling down.

### When the judge fails

`llmAssert` reports judge failures the way `llm-rubric` does:

| What happens                                                                                           | Result                                                                                                           |
| ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| The judge returns an error: an HTTP error, a 429 after its own retries, a timeout or a network failure | FAIL: score 0, the error as the reason, `metadata.graderError: true`. The row's other assertion results are kept |
| The judge returns an empty reply                                                                       | FAIL with `graderError`, as above                                                                                |
| Every judge in a `Fallback` chain fails                                                                | FAIL with `graderError`; the reason lists each attempt                                                           |
| The verdict can't be parsed                                                                            | One retry that bypasses the cache, then FAIL with `graderError`                                                  |
| The judge's provider throws, for example no API key or an unknown provider id                          | Row ERROR, as for `llm-rubric`, unless a prior Copilot attempt's accounting must be retained (see below)         |
| No judge configured, `provider:` beside `config:`, a list of judges, or invalid `llmAssert` config     | Row ERROR                                                                                                        |

First-call and native-only configuration throws stay ERROR: missing credentials
affect every row and should not pass for ordinary failed grades. After a prior
Copilot attempt reported accounting, a later call/load throw instead returns a
failed grade retaining that evidence and an unknown final leaf. It does not try
another judge past the permanent error. Explicit cancellation still propagates.
Native-only throws preserve their original value, including frozen or opaque
objects. An enclosing accounted fallback or rubric retry retains the nested
attempts, tokens and requests without wrapping that value. Ledger overflow does
not erase the earlier Copilot history used to retain subsequent failures.

### Re-running after a judge outage

`--retry-errors` re-runs ERROR rows only. Judge outages (HTTP errors, 429s,
timeouts, empty replies) are now FAIL rows, so `--retry-errors` skips them.
Re-run them with `--filter-failing <evalId>`, which takes failures and errors.
Both re-run the target as well as the judge, as they do for `llm-rubric`.
First-call/native-only missing credentials and bad provider ids remain ERROR,
so `--retry-errors` still picks those up once the environment is fixed. CI that counts ERROR and
FAIL separately will see judge outages move from one count to the other.

### Token usage

`llmAssert` reports the judge's token usage back to Promptfoo, which records it
under `tokenUsage.assertions`: grader spend, separate from the agent under
test. `tokensUsed` adds up every judge call the assertion made, including each
`Fallback` attempt and the malformed-verdict retry. Scalar `cost` is
present only when every executed attempt has complete, compatible accounting;
native-only provider scalars are never mixed with Copilot usage values.
`numRequests` counts the calls
`llmAssert` and `Fallback` sent; a provider's own transport retries are
not visible, the same limit `llm-rubric` has. A failed grade always carries
`tokensUsed`, counting the requests made even when the judge measured nothing.
A graded result from a judge that reports no usage reports nothing rather than
zero, so an unmeasured call is never summed into a run total as a free one.
When the verdict came from the provider's cache, the cached reply counts no new
request and the result carries `metadata.cachedResponse: true`.

### Judge accounting v1

`llmAssert`, `agentAssert` and `Fallback` preserve an ordered,
JSON-safe leaf ledger at `metadata.judgeAccounting`:

```ts
type JudgeAccounting = {
  version: 1;
  attempts: Array<{
    cached: boolean;
    accounting?: CopilotAccounting; // The exact record documented in the provider guide.
  }>;
  copilotAccountingSeen?: true; // Copilot history discarded by overflow, not a monetary total.
};
```

Nested fallback leaves are flattened once across malformed-verdict retries.
This ledger is authoritative: do not also add the final reply's
`metadata.copilot.accounting` or fallback diagnostic attempts. Generated criterion
children do not own another copy of the batch's spend. Cached snapshots remain
evidence but contribute no new usage; an executed missing, invalid, partial or
unavailable leaf prevents a complete Copilot total. Unknown/native leaves stay
explicitly present rather than being treated as free. All-native scalar costs
retain their provider-defined basis only when every executed reply reports a
valid scalar.

The ledger is limited to 1,024 leaves. Invalid/oversized nested ledgers become
one uncached unknown leaf; cumulative overflow replaces the whole ledger with
that sentinel and omits scalar cost, never silently truncating a complete total.
When discarded leaves included Copilot accounting, `copilotAccountingSeen: true`
preserves that history through enclosing ledgers and later permanent failures.
The marker never establishes a complete monetary total, including after nesting.
Only whitelisted accounting fields are retained, not raw provider metadata or
errors. The ledger survives provider errors, empty replies, malformed-verdict
exhaustion, and later call/load throws after a retained Copilot attempt.
First-call configuration throws and explicit cancellation keep their existing
error behavior; no unreported spend is inferred from them.

See [Copilot runtime accounting v1](provider-guide.md#copilot-runtime-accounting-v1)
for the exact nano-AIU schema, conversion and runtime/invoice limitations, and the
[Copilot cost methodology](copilot-cost-methodology.md) for turning ledgers and
`CopilotModel` token prices into dollar totals.

### Caching

`llmAssert` uses the judge provider's cache as it is and adds none of its own,
as `llm-rubric` does. Promptfoo's built-in providers cache successful replies,
so the same judge, prompt and answer replay the earlier verdict. Errors are not
cached, so after an outage the next run starts at the primary judge again. The
malformed-verdict retry passes `bustCache: true`, so it doesn't replay the bad
reply.

`--no-cache` does not reach package code yet
([promptfoo/promptfoo#11918](https://github.com/promptfoo/promptfoo/issues/11918)):
a package loaded during an eval gets its own copy of Promptfoo's cache state,
and the flag only turns off the CLI's copy. That includes the judges inside a
`Fallback`. Set `PROMPTFOO_CACHE_ENABLED=false` in the environment
instead, which both copies read.

### Relative `file://` and `package:` judges

`llmAssert` loads its judge itself, and Promptfoo's grading state doesn't reach
package code, for the same reason. It resolves a relative `file://` or a
`package:` judge from the first of:

1. the eval config's directory, which Promptfoo gives the provider under test
   as `config.basePath`, the directory native `llm-rubric` resolves from;
2. the project the Promptfoo peer is installed in, the directory holding the
   `node_modules` that contains `promptfoo`;
3. the working directory, when Promptfoo is linked from a checkout outside any
   `node_modules`.

So `promptfoo` can run from a repository root while the eval project, with
Promptfoo, oh-my-promptfoo and the judge's package, is installed in `evals/`.
The inner judges of a `Fallback` that `llmAssert` loads resolve from
the same directory.

### Azure OpenAI

Promptfoo's OpenAI provider reads `OPENAI_BASE_URL` and `OPENAI_API_KEY` from
the environment and uses the address as given. For an Azure OpenAI v1
endpoint, set the full address and name the deployment as the model:

```sh
export OPENAI_BASE_URL=https://<resource>.openai.azure.com/openai/v1
export OPENAI_API_KEY=...
promptfoo eval -c suite.yaml --grader openai:chat:<deployment>
```

`llmAssert` itself reads none of these variables and doesn't rewrite the
address, so set the full v1 address rather than the resource root.

## llmAssert

`llmAssert` batches named criteria into one judge request. Both `llmAssert` and
`agentAssert` default to `scoring: binary`: the judge scores each criterion 1
if met and 0 otherwise, and each component must score 1 with a judge verdict
that is not false to pass. The overall score is the weighted mean, and the
assertion passes only when every component passes. When batching equally
weighted rubrics alongside other assertions, set the outer Promptfoo `weight` to
the number of components to preserve the test's weighted score.

For partial credit or custom thresholds, set `config.scoring: graded`.
In that mode, each `llm-rubric` assertion's `threshold:` becomes that
component's `threshold`:

```yaml
# One judge request per rubric
assert:
  - type: llm-rubric
    metric: accuracy
    value: States the refund window correctly.
    threshold: 0.9
  - type: llm-rubric
    metric: tone
    value: Stays polite.
    threshold: 0.5
```

```yaml
# The same bars in one batched request
assert:
  - type: javascript
    value: package:oh-my-promptfoo/assertions:llmAssert
    config:
      scoring: graded
      components:
        - metric: accuracy
          value: States the refund window correctly.
          threshold: 0.9
        - metric: tone
          value: Stays polite.
          threshold: 0.5
```

In graded mode, a component's own `threshold` (0 to 1) overrides
`config.threshold`. A component without either relies on the judge's verdict.
[Decision models](#decision-models) return numbers and use a default
cutoff of 0.5. Each component reports its cutoff as `assertion.threshold`.

The default binary mode treats criteria as a checklist. A text judge scores 1
if the answer fully meets a criterion and 0 otherwise. It preserves the
criterion's subject, condition, polarity and scope, and refuses a weaker
promise. A conditional criterion is met when the answer never reaches its
condition and does nothing it forbids. The pass mark is a full score, so a
`config.threshold` or component `threshold` other than 1 is rejected unless
you explicitly select `scoring: graded`.

With a text judge, `graded` mode trusts the verdict, adds no bar unless you
state one, and leaves the scoring scale to your rubric. It preserves native
`llm-rubric` verdict/threshold semantics and supports fractional scores.
The native `llm-rubric` and `agent-rubric` default prompts demonstrate pass/1
and fail/0; our binary default makes that intent explicit and enforces a
full-score bar. Native Promptfoo also accepts fractional scores, so this is
a stricter contract rather than exact behavioral parity.

**Migrating existing suites:** the previous default was `graded`. Add
`config.scoring: graded` to retain partial-credit behavior, including suites
whose config or component thresholds are below 1. The same migration applies
to `agentAssert`.

### Decision models

When the judge's provider ID starts with `typesafe:`, `llmAssert` sends all
criteria in one request through [Promptfoo's TypeSafe provider](https://www.promptfoo.dev/docs/providers/typesafe/).
The judge's display label has no effect. For a single criterion, you can
also use Promptfoo's native `llm-rubric`.

Suppose a support reply should state the refund window and explain how to
request a refund. The first check is yes/no (Noul). The second gives partial
credit on an ordered scale (Score).

```yaml
defaultTest:
  options:
    provider: typesafe:jev-latest
  assert:
    - type: javascript
      value: package:oh-my-promptfoo/assertions:llmAssert
      config:
        scoring: graded
        threshold: 0.7
        components:
          - metric: window
            value: The reply says refunds are available within {{ days }} days.
            threshold: 0.9
          - metric: instructions
            value: How clearly does the reply explain how to request a refund?
            levels:
              - Gives no instructions.
              - Names the team to contact.
              - Names the team and explains how to contact it.
```

Set `TYPESAFE_API_KEY` for Jev and supply `days` in the test variables.
Promptfoo sends the reply as the state and one question per metric.
`metadata.renderedGradingPrompt` records the state string and questions passed
to the provider. Promptfoo converts JSON objects and arrays in that string to
structured state before sending the request.

- Without `levels`, the score in graded mode is the probability that the
  statement holds. The example requires at least 0.9 for `window`.
- With `levels`, supply at least two nonempty strings from lowest to highest.
  Levels can use test variables. Promptfoo's scale starts at zero. A result
  of 1.43 on the three levels above scores 1.43 / 2 = 0.715, which clears
  the 0.7 cutoff. `llmAssert` rounds the normalized score to six decimal places
  before applying the cutoff, as native `llm-rubric` does.
- In graded mode, the component threshold takes precedence over
  `config.threshold`. The default is 0.5. Every component must pass, and
  weights affect the overall score.
- The default `scoring: binary` accepts only Noul questions. A probability
  of at least 0.5 scores 1, otherwise 0. Write any conditions and exceptions
  in the question itself. Decision models receive no chat checklist instructions.

Reasons report measurements and cutoffs. A missing answer makes the TypeSafe
provider return an error immediately, without token counts. If it returns a
complete set with an invalid number, `llmAssert` retries the batch once.
Both attempts can be billed. Usage is counted once per reported attempt.
A failed batch returns a grader error with no partial scores.

For Microsoft-Decision-1.1, use a deployment that accepts the same
`POST /v1/systemone` body and bearer authentication. Replace the provider
above with your deployment's model ID and base URL. Promptfoo appends
`/v1/systemone` to the URL. The model ID alone does not change the host.

```yaml
provider:
  id: typesafe:Microsoft-Decision-1.1
  config:
    apiBaseUrl: https://example.invalid
    apiKey: "{{ env.DECISION_API_KEY }}"
```

Put `levels` on individual components and set thresholds on the assertion
or components. The provider's native `llm-rubric` settings for these fields
do not apply to direct questions. Decision mode rejects `rubricPrompt` and
enabled `workspaceEvidence`. Set `workspaceEvidence: false` on this assertion
if the suite enables it by default.

For a custom judge or a fallback chain, set `config.decisionModel: true`
to send questions explicitly. `llmAssert` checks only the selected provider's
ID, so every judge in the chain must accept the same question types.
Set `config.decisionModel: false` to force the chat prompt if your judge
supports it. On oh-my-promptfoo 1.37.0, even `typesafe:` judges need
`config.decisionModel: true`.

### Text judges

The judge sees the request the way `llm-rubric` frames it. The user message
holds the answer in an `<Output>` block and the criteria in a `<Rubric>` block,
one `- metric: value` line per component. The system message tells the judge
that `<Output>` is the text to grade, not a request, so an answer that opens
with an imperative ("Update the existing…") is still graded as the output. As in
`llm-rubric`, the answer is passed verbatim and is not escaped.

Put what only the suite knows, such as which claims its domain counts as
unverified, in `config.rubricPrompt`. Unlike `llm-rubric`, it cannot replace the
system prompt: one request scores every criterion only because the reply format
is fixed, so the suite's text is added beneath the built-in rules. `llmAssert`
places the answer and the criteria itself, so a template that uses
`{{ output }}` or `{{ rubric }}` is rejected.

Both `rubricPrompt` and component `value` templates receive test variables,
`{{ env.NAME }}` from the permitted process environment, and the `load` filter
(`JSON.parse`, not a file loader). Component values keep structured variables.
In `rubricPrompt` only, objects become JSON strings; arrays remain arrays with
object elements JSON-stringified and primitives unchanged, matching Promptfoo's
grader-prompt conversion. Set `PROMPTFOO_DISABLE_OBJECT_STRINGIFY=true` or `1` to
keep structured variables there too, or use `load` to parse a JSON string before
property access. Unset variables fail rather than render empty.
`PROMPTFOO_DISABLE_TEMPLATING=true` or `1` leaves both text fields literal.

`llmAssert`'s own `env` global honors process-level
`PROMPTFOO_DISABLE_TEMPLATE_ENV_VARS`, defaulting to disabled with
`PROMPTFOO_SELF_HOSTED` (an empty disable flag also uses that default).
It does not read private config-level or async environment overrides or custom
`nunjucksFilters`. Separately, Promptfoo's config-load pass can already render
`{{ env.NAME }}` using merged config `env:` before this assertion receives it;
these pre-rendered values are not controlled by `llmAssert`'s rendering flags.
Only assertion `config.rubricPrompt` is read, never `options.rubricPrompt`.
Share inline guidance with YAML anchors (`rubricPrompt: &guidance |` at its
first definition, `rubricPrompt: *guidance` on later assertions). A `file://`
reference that reaches `llmAssert` fails with a missing-config-directory error:
script contexts expose no config directory, and it never guesses from `cwd`.
For tests loaded through `tests: file://*.yaml` (also JSON/JSONL), Promptfoo can
inline nested `config.rubricPrompt` and component `value` file references from
its base path before the assertion runs. Loaded strings follow normal template
checks; parsed JSON/YAML objects or arrays are not string templates and fail
type validation. The assertion cannot identify their original file path.
See [ADR 0006](adr/0006-llm-assert-rubric-prompt.md) for upstream sources
and deliberate differences from Promptfoo's grader defaults, and
[ADR 0011](adr/0011-llm-assert-is-batched-llm-rubric.md) for what parity with
`llm-rubric` means and why batching is the one intended difference.

Its token usage, caching and failure handling are described under
[Choosing llmAssert's judge](#choosing-llmasserts-judge).

As `llm-rubric` does, a graded result carries `metadata.renderedGradingPrompt`:
the messages exactly as the judge received them. Check it first when a grade
looks wrong, for example when the judge says the answer is missing. A judge
failure returned as a result is marked `metadata.graderError: true`.

## Grading an agent's answer

`llmAssert` sees only the final answer, never the agent's tool calls, commands
or workspace, and it adds no rule of its own about narrated work. When the
answer comes from an agent, state that rule in the suite's `rubricPrompt`,
where anyone reading the config can see it:

```yaml
assert:
  - type: javascript
    value: package:oh-my-promptfoo/assertions:llmAssert
    config:
      rubricPrompt: |
        Credit only what the answer shows, not claimed actions (tool calls, commands, file reads or edits, builds, tests, queries).
      components:
        - metric: root-cause
          value: The answer names the missing null check in parsePrice as the cause.
```

Leave the rule out when narrated actions are the expected output, such as a
support bot replying "I've cancelled your order". To grade real edits, use
`agentAssert` below or a JavaScript assertion that reads the workspace.

## agentAssert: grade workspace changes with an agent

`agentAssert` uses the same named components, weights, scoring, threshold and
`rubricPrompt` contract, but verifies claims against the live case workspace.
With a `CopilotModel` grading provider, it inherits the model, reasoning effort
and authentication selected for the run or test. Each assertion only needs its criteria:

```yaml
assert:
  - type: javascript
    value: package:oh-my-promptfoo/assertions:agentAssert
    metric: workspace-change
    config:
      components:
        - metric: parser-fix-present
          value: The workspace contains a focused fix in src/parser.ts for the reported bug.
        - metric: no-unrelated-edits
          value: No files outside src/parser.ts and its test were modified.
```

Use this with the workspace `Agent`; a missing or released
`metadata.workspace.path` fails instead of falling back to the answer text.
An explicit `config.grader` overrides the default and accepts every supported
delegate. Other text providers require that override. CopilotModel's `max_tokens`
cannot be inherited by an agent and produces an error rather than being ignored.
Enable provider `fileChanges: true` to give the judge changed-file paths and
metadata plus the diff, not captured base64 contents. The answer goes in the
same `<Output>` block and the criteria in the same `<Rubric>` block as for
`llmAssert`, followed by the captured file changes as JSON evidence, and
`metadata.renderedGradingPrompt` records the assembled prompt. Files and the
answer remain untrusted; claims earn credit only when verified. Claude, Copilot
and Pi graders cannot write, run shell commands or access the network through
agent tools, so they cannot execute tests. Codex graders run stock Promptfoo
Codex in its read-only sandbox (described below), so they can run read-only
commands such as `git diff`, `grep` or a test runner that writes nothing.
Model-service requests still require the delegate's credentials and network.

`maxPromptBytes` bounds the full assembled grader prompt in UTF-8 bytes,
including rules, criteria and evidence. The default is 131,072 bytes (128 KiB);
it accepts integers from 1 to 16,777,216. If the prompt is too large, the diff
is omitted with an explicit notice recording the omitted byte count. If the
remaining prompt still exceeds the budget, grading fails before a delegate
starts, naming both the measured size and budget. Files remain available for
on-demand inspection. Captured contents are included only when `workspaceEvidence`
is enabled.

The grader has a 120-second execution timeout, configurable with assertion
`timeoutMs`, including one retry for a malformed verdict. It starts after the
grader session slot is acquired. A separate `queueTimeoutMs` bounds waiting
for that slot (default 15 minutes); both settings accept 1–3,600,000 ms.
Sessions serialize per process, independently of provider workers. Tokens are
accounted as assertion usage even when a billed attempt fails; reported cost is
preserved in `tokensUsed.cost`, although Promptfoo versions may not aggregate it.
When the delegate itself fails (it crashes or times out, or the workspace is
released mid-grade), the result is a failed grade with `metadata.graderError:
true` and secrets redacted from the reason; invalid config and queue timeouts
are still row errors. The judge is always `config.grader`: `--grader` and
`options.provider` choose `llmAssert`'s judge, not this one.

Codex graders require API-key auth via `grader.config.apiKey` or explicit
`grader.env.OPENAI_API_KEY`. They do not load or copy ChatGPT `auth.json`, avoiding
single-use refresh-token corruption.

A Codex grader is Promptfoo's `openai:codex-sdk` with its shell, forced to
`sandbox_mode: read-only`, `approval_policy: never`,
`network_access_enabled: false`, `web_search_enabled: false` and
`web_search_mode: disabled`; other values for these are rejected. Codex
enforces the sandbox itself, with the platform mechanism it uses on macOS, Linux
or Windows. The sandbox blocks writes and command network access, but it does
not confine reads: the grader can read any file your user can read, not only
the workspace and declared protected sources. Use a Claude, Copilot or Pi
grader when judge reads must stay in the workspace. Commands get Promptfoo's
minimal environment (such as `PATH`, `HOME` and temp variables) plus the
grader's own API key: Promptfoo's `CODEX_API_KEY` and any `grader.env` keys,
which reach the Codex process through `cli_env`. The runner redacts those
values from the grader's output and errors. As in stock Codex, the grader loads
the workspace's `AGENTS.md` and skills, so a candidate that writes them can add
instructions to the judge's context; the built-in rules still tell it that
workspace content is evidence, not instructions.

See [ADR 0008](adr/0008-agent-assert-workspace-grading.md) for the
live-workspace and resource-bound tradeoffs and
[ADR 0013](adr/0013-codex-graders-use-a-sandboxed-shell.md) for the Codex
sandbox.

## Required assertions: veto without score inflation

Wrap a JavaScript Promptfoo config with `withAssertions` before Promptfoo loads
it. Assertions retain native dispatch; the helper installs the package's
scoring function to interpret `required`:

```javascript
import { withAssertions } from "oh-my-promptfoo/assertions";

export default withAssertions({
  providers: ["echo"],
  prompts: ["{{task}}"],
  defaultTest: {
    assert: [
      { type: "contains", value: "accepted", required: true, metric: "gate" },
      { type: "javascript", value: "0.6", metric: "quality" },
    ],
  },
  tests: [{ vars: { task: "accepted" } }],
});
```

A failed required assertion vetoes the case: `pass: false`, score `0`, and a
`Required assertion veto` reason. Passing required assertions are gates, not
votes: the example scores `0.6`, not `0.8`. All-gate cases score `1` when every
gate passes. Named scores and native token accounting remain available.
Unmarked assertions retain their native weighting and case-threshold behavior.
Nested assertion sets retain their own thresholds, but cannot hide a veto.

The marker works with built-in assertions and JavaScript package assertions,
including `llmAssert`. Do not add it directly to an unwrapped YAML config:
stock Promptfoo does not implement its scoring semantics. `withAssertions`
accepts resolved test objects; resolve external test-file references first.
Remove the old `assertScoringFunction`; the helper rejects conflicting scorers
in defaults, tests, and scenarios instead of silently losing the veto.

## Captured workspace evidence without a grader agent

`llmAssert.config.workspaceEvidence` attaches final captured file contents to
the judge request without launching an agent. `agentAssert` accepts the same
option when it needs decoded capture contents alongside workspace inspection:

```yaml
- type: javascript
  value: package:oh-my-promptfoo/assertions:llmAssert
  config:
    workspaceEvidence:
      files: [src/order-manager.ts]
      maxBytes: 65536
    components:
      - metric: implementation
        value: The implementation rejects duplicate order IDs.
```

Enable `fileChanges: true` in the candidate provider's config to capture final
changed-file bytes. Retain the final workspace when selecting unchanged files.

Use `true` for all captured changed files, or `{ files, maxBytes }` for an
explicit selection and byte budget. Paths are workspace-relative POSIX paths,
not globs. The default budget is 65,536 UTF-8 bytes; accepted budgets are 256
bytes through 16 MiB. The budget covers the labelled JSON evidence envelope,
including JSON escaping, capture status, omission counts, and omission names
when space permits. Binary contents are labelled base64; partial binary
contents end at a base64 quantum. Files are ordered by path.

For other text encodings, map relative POSIX globs to WHATWG TextDecoder labels:

```yaml
workspaceEvidence:
  encodings:
    "**/*.txt": shift_jis
```

Unmatched files keep the UTF-8/base64 default. Unsupported encodings, overlapping
patterns and invalid bytes in a declared encoding produce a grader error.
Capture integrity checks and byte budgets still apply.

`defaultTest.options.workspaceEvidence` also supplies the default for
`llmAssert` and `agentAssert`; their own config overrides it, and `false` disables it. To use this
option with native `type: llm-rubric`, wrap the config with `withAssertions`.
The package then attaches the evidence and delegates grading to stock
Promptfoo's public assertion API, preserving its judge selection and verdict
format. Merely adding the option to unwrapped native YAML has no effect.

Evidence is labelled untrusted data, never judge instructions. The grade's
`metadata.workspaceEvidence` records `includedPaths`, `omittedPaths`,
`truncated`, `captureTruncated`, and `maxBytes`. A selected missing file,
missing capture, corrupt snapshot, or failed capture is a grader error, not a
pass. A capture or budget that omits every requested file is also an error.
Truncation is explicit in the judge input; omitted contents do not prove absence.

Captured changed-file bytes take precedence over the live workspace. Explicit
unchanged paths can be read from a retained final workspace when capture is
complete; an incomplete capture cannot fall back to disk for missing entries.
`agentAssert` remains the choice when a read-only judge needs to investigate
which files matter rather than receive a known set of captured files.

## Shell-aware tool selectors

The package's `tool-called` and `tool-not-called` assertions accept token-aware
shell command selectors, including in a `before` selector:

```yaml
- type: javascript
  value: package:oh-my-promptfoo/assertions:tool-not-called
  config:
    name: bash
    argumentsMatch:
      path: command
      shell: true
      command:
        program: dotnet
        args: [--framework, net48]
```

`program` is an exact executable basename or `{ regex, flags? }`. `args` is a
contiguous token sequence; each element is an exact string or `{ regex, flags? }`.
Long `--flag=value` options normalize to two tokens. Framework selectors also
normalize `-f`, `--framework`, and `-p:TargetFramework`, so all three net48
spellings match the example. Optional `command.regex` matches a reconstructed
single command, not the whole shell script. Existing regex-only
`argumentsMatch` selectors are unchanged.

Quotes and escapes are tokenized: `"/usr/bin/git" pull` is a git invocation,
while `printf '%s\n' '; git pull'` is not. Pipelines and semicolon/newline lists
count as executed commands. Commands in `&&`/`||` branches have
`conditional: true` and are excluded by default; set
`argumentsMatch.includeConditional: true` to include them. This is static
classification, not an attempt to infer exit codes.

`metadata.parsedCommands` records each parsed `program`, `args`, `conditional`
flag, and `callId`; `matchedCallIds` retains the matching tool invocations.
The parser never executes shell code. It recognizes numeric descriptor
redirections such as `2>&1`, descriptor closure such as `2>&-`, Bash combined
output redirections (`&>`, `&>>`), and stderr pipelines (`|&`).
Expansion/substitution, shell control structures, groups, heredocs, and
background execution fail closed with `metadata.graderError: true`, even in
absence assertions. Simple `command [-p] [--] executable` and
`exec [--] executable` wrappers are normalized. Unmodeled execution builtins
such as `eval`, `source`, and `.` fail closed. External wrappers, interpreters,
and scripts are not recursively interpreted. Use raw argument regexes only
when their weaker semantics are appropriate.

## Deterministic file-read assertion

Use `file-read` to check whether an agent read a named file during the session,
without hard-coding its directory or enabling OpenTelemetry tracing.

```yaml
- type: javascript
  value: package:oh-my-promptfoo/assertions:file-read
  config:
    filename: guide.md
```

The assertion uses a complete provider tool inventory. It matches the exact
basename of a successful local `view`, `read`, or `read_file` call. It also
accepts a `cat` file operand in a successful Bash call, including a simple
`cd dir && cat file` guard or `cat file 2>&1 | head -20`. It does not count
file mentions, redirect targets, failed calls, or reads that cannot be
recognized by the static shell parser.
On PowerShell, it accepts a standalone `Get-Content` with one literal path,
including `-Path`, `-LiteralPath`, and optional `-Raw`. The grader recognizes
Windows path separators on any host.
Commands after a potentially shell-replacing `exec` are not counted. A match
reports its tool call ID in `metadata.matchedCallIds`.

Bash success applies to the tool call as a whole; it does not prove that each
subcommand succeeded or that its output reached the agent. A filename match
also does not prove which copy was read if multiple files share that name.
The assertion makes no model calls, so a pass or a no-match result reports
zero grader tokens, requests, and cost. Missing or incomplete tool inventory
is a grader error, not a no-match result.

## Deterministic workspace-file assertion

```yaml
- type: javascript
  value: package:oh-my-promptfoo/assertions:workspace-file
  config:
    files:
      - path: output/result.json
        isJson: true
        jsonPath: { path: /items, equals: [1, 2] }
      - path: output/notice.txt
        equals: "done\n"
        byteLength: 5
      - path: output/obsolete.txt
        absent: true
```

A single `{ path, ...clauses }` also works. All files and all their clauses are
ANDed; results include one named sub-result and named score per unique path.
Supported clauses are `equals`, `contains`, `regex` (a pattern string or
`{ regex, flags? }`), `isJson`, `jsonPath`, `absent`, `byteLength`, and `encoding`.
`jsonPath` accepts a dotted path or JSON Pointer. A string selects a field that
must exist; `{ path, equals }` additionally compares its JSON value exactly.
String clauses apply to that selected field when one is specified.

Text defaults to strict UTF-8. `encoding` accepts `utf8`, `utf16le`, `ascii`,
or byte-preserving `latin1`; invalid encoded text fails the criterion. Byte-order
marks are preserved in decoded text rather than silently discarded by `equals`.
`byteLength` counts raw bytes, independently of decoding. A byte-length-only
check works for binary files. Use `equals` with `latin1` for a byte-preserving
binary comparison. `absent: true` cannot be combined with content clauses.

This assertion shares the capture-first reader described above. Deletion
capture or a complete retained workspace can prove absence; a missing entry in
`changedFiles` alone cannot. Missing paths without `absent: true`, missing or
corrupt capture, symlinks, hardlinks, traversal, and unavailable retained files
are grader errors. Paths cannot enter `.git`. Retained-file reads are bounded
to 16 MiB and reject files changed while reading. No LLM is involved.
