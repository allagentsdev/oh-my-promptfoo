import { prepareDecision } from "./decision-rubric.js";
import { JUDGE_LIST_ERROR, judgeName, loadJudge } from "./judge.js";
import {
  type BatchedRubricConfig,
  gradeRubric,
  type PreparedRubric,
  prepareCriteria,
  prepareRubric,
} from "./rubric-contract.js";
import {
  type CapturedWorkspaceEvidence,
  EVIDENCE_RULE,
  type WorkspaceEvidenceOption,
  workspaceEvidence,
} from "./workspace-evidence.js";

export { type AgentRubricConfig, agentAssert } from "./agent-assert.js";
export { withAssertions } from "./assertion-integration.js";
export type { BatchedRubricConfig, RubricComponent } from "./rubric-contract.js";
export type { ParsedCommand, ShellCommandSelector } from "./shell-selector.js";
export {
  type FileReadConfig,
  fileRead as "file-read",
  type SkillNotLoadedConfig,
  skillNotLoaded as "skill-not-loaded",
  type ToolAssertionConfig,
  type ToolName,
  type ToolSelector,
  toolCalled as "tool-called",
  toolNotCalled as "tool-not-called",
} from "./tool-assertions.js";
export type { ToolCall, ToolInventory } from "./tool-inventory.js";
export type { WorkspaceEvidenceOption } from "./workspace-evidence.js";
export {
  type WorkspaceFileConfig,
  type WorkspaceFileCriterion,
  workspaceFile as "workspace-file",
} from "./workspace-file.js";

/** llmAssert's config: the rubric, and optionally this assertion's own judge. */
export interface LlmAssertConfig extends BatchedRubricConfig {
  /** A judge for this assertion only, in any shape `options.provider` takes. */
  provider?: unknown;
  /** Override decision grading, which defaults to true for typesafe: judge IDs. */
  decisionModel?: boolean;
  workspaceEvidence?: WorkspaceEvidenceOption;
}

interface LlmAssertionContext {
  config?: LlmAssertConfig;
  vars?: Record<string, unknown>;
  /** Promptfoo merges test `options.provider`, `--grader` and `defaultTest` into this. */
  test?: {
    options?: { provider?: unknown; workspaceEvidence?: WorkspaceEvidenceOption };
    assert?: unknown;
  };
  providerResponse?: { metadata?: unknown };
  /** The provider under test; Promptfoo loads it with the eval's `config.basePath`. */
  provider?: { config?: { basePath?: unknown } };
}

const SELF = /^package:oh-my-promptfoo\/assertions:llmAssert$/;

const MISPLACED_PROVIDER_ERROR =
  "llmAssert does not see provider: beside config: (Promptfoo does not pass it to package assertions): move it into this assertion's config.provider, or set the judge for the suite in defaultTest.options.provider, for a test in its options.provider, or for the run with --grader";

/** Whether any llmAssert entry in these assertions carries `provider:` beside `config:`. */
function misplacedProvider(assertions: unknown): boolean {
  if (!Array.isArray(assertions)) return false;
  return assertions.some(
    (entry) =>
      typeof entry === "object" &&
      entry !== null &&
      (("value" in entry &&
        typeof entry.value === "string" &&
        SELF.test(entry.value) &&
        "provider" in entry &&
        entry.provider !== undefined) ||
        ("assert" in entry && misplacedProvider(entry.assert))),
  );
}

/**
 * The judge, first match wins, as `llm-rubric` picks its grader: this assertion's
 * `config.provider`, then the test's `options.provider`, which Promptfoo has already
 * merged over `--grader` and `defaultTest.options.provider`. The per-assertion judge sits
 * in `config` because Promptfoo does not pass an assertion's own `provider:` to package
 * functions, so that spelling is detected only to reject it.
 */
function judgeSpec(context: LlmAssertionContext | undefined): unknown {
  if (misplacedProvider(context?.test?.assert)) throw new Error(MISPLACED_PROVIDER_ERROR);
  // Absent when falsy, as llm-rubric's `assertion.provider || test?.options?.provider`
  // reads it; any other malformed value, or a list, is rejected by loadJudge by name.
  const own = context?.config?.provider;
  if (own) return own;
  const spec = context?.test?.options?.provider;
  if (spec === undefined || spec === null || spec === "")
    throw new Error(
      "llmAssert has no judge. Set defaultTest.options.provider for the suite, a test's options.provider, or pass --grader.",
    );
  if (Array.isArray(spec)) throw new Error(JUDGE_LIST_ERROR);
  return spec;
}

function chatRequest(rubric: PreparedRubric) {
  const raw = JSON.stringify([
    { role: "system", content: rubric.system },
    { role: "user", content: rubric.user },
  ]);
  return {
    ...rubric,
    prompt: { raw, label: "llmAssert" },
    rendered: raw,
    verdict: (output: unknown) => ({
      text: typeof output === "string" ? output : JSON.stringify(output ?? undefined),
    }),
  };
}

/** Score all named criteria with one judge request; every criterion must pass. */
export async function llmAssert(output: unknown, context?: LlmAssertionContext) {
  const decision = context?.config?.decisionModel;
  if (decision !== undefined && typeof decision !== "boolean")
    throw new Error("llmAssert config.decisionModel must be a boolean");
  const criteria = prepareCriteria(output, context);
  const spec = judgeSpec(context);
  // Promptfoo gives every provider it loads the eval's base path, the directory its own
  // grader resolves judges from; the provider under test carries it to package code.
  const basePath = context?.provider?.config?.basePath;
  const judge = await loadJudge(spec, typeof basePath === "string" ? { basePath } : {});
  const option = context?.config?.workspaceEvidence ?? context?.test?.options?.workspaceEvidence;
  const includeEvidence = option !== undefined && option !== false;
  let evidence: CapturedWorkspaceEvidence | undefined;
  let request: ReturnType<typeof prepareDecision> | ReturnType<typeof chatRequest>;
  if (decision ?? judge.id().startsWith("typesafe:")) {
    if (includeEvidence)
      throw new Error("llmAssert decisionModel does not support workspaceEvidence");
    request = prepareDecision(criteria);
  } else {
    const rubric = prepareRubric(criteria);
    if (includeEvidence) {
      try {
        evidence = await workspaceEvidence(option, context);
      } catch (cause) {
        return {
          pass: false,
          score: 0,
          reason: cause instanceof Error ? cause.message : String(cause),
          namedScores: {},
          namedScoreWeights: {},
          componentResults: [],
          metadata: { graderError: true as const },
        };
      }
      rubric.system += `\n\n${EVIDENCE_RULE}`;
      rubric.user += `\n\n${evidence.block}`;
    }
    request = chatRequest(rubric);
  }
  const { prompt, rendered, verdict } = request;
  const result = await gradeRubric(request, rendered, async (attempt) => {
    // A provider that throws (no API key, unknown id) fails the row, as in llm-rubric.
    const response = await judge.callApi(prompt.raw, {
      prompt,
      vars: context?.vars ?? {},
      // The malformed-verdict retry must not replay the cached bad reply.
      ...(attempt > 0 ? { bustCache: true } : {}),
    });
    const { error, output } = response;
    return {
      ...(error ? { error } : verdict(output)),
      ...(response.tokenUsage || response.cost !== undefined
        ? { usage: { ...response.tokenUsage, cost: response.cost } }
        : {}),
      cached: response.cached === true,
      metadata: response.metadata,
    };
  });
  // With judges set at four levels, the result says which one graded it.
  result.metadata.judge = judgeName(spec, judge);
  if (evidence) result.metadata.workspaceEvidence = evidence.metadata;
  return result;
}
