import { object } from "./config.js";
import {
  type Grade,
  prepareCriteria,
  type RubricComponent,
  type RubricContext,
} from "./rubric-contract.js";

const DEFAULT_THRESHOLD = 0.5;

/** Promptfoo's TypeSafe provider takes named Noul questions in prompt.config. */
export function prepareDecision(output: unknown, context?: RubricContext) {
  if (context?.config?.rubricPrompt !== undefined)
    throw new Error(
      "llmAssert decisionModel does not support rubricPrompt. Put instructions in each criterion.",
    );
  const { answer: state, components, totalWeight, scoring } = prepareCriteria(output, context);
  const binary = scoring === "binary";
  const questions = Object.fromEntries(
    components.map(({ metric, instructions }) => {
      if (!instructions.trim()) throw new Error(`Empty decision question for ${metric}`);
      return [metric, { type: "noul", instructions }];
    }),
  );
  // A probability has no separate judge verdict. Give graded components a default bar.
  for (const component of components) component.threshold ??= DEFAULT_THRESHOLD;
  return {
    components,
    totalWeight,
    prompt: { raw: state, label: "llmAssert", config: { questions } },
    rendered: JSON.stringify({ state, questions }),
    verdict: (answers: unknown) =>
      answers == null || answers === ""
        ? { error: "Decision model returned no answers" }
        : { readGrades: () => decisionGrades(answers, components, binary) },
  };
}

function decisionGrades(output: unknown, components: RubricComponent[], binary: boolean) {
  const answers = object(output, "Decision model answers");
  if (Object.keys(answers).length !== components.length)
    throw new Error("Decision model must answer every question exactly once");
  const grades = new Map<string, Grade>();
  for (const { metric, threshold } of components) {
    const { noul: probability } = object(answers[metric], `Decision answer for ${metric}`);
    if (
      typeof probability !== "number" ||
      !Number.isFinite(probability) ||
      probability < 0 ||
      probability > 1
    )
      throw new Error(`Invalid Noul probability for ${metric}`);
    const cutoff = binary ? DEFAULT_THRESHOLD : (threshold ?? DEFAULT_THRESHOLD);
    const met = probability >= cutoff;
    grades.set(metric, {
      metric,
      score: binary ? Number(met) : probability,
      reason: `Noul probability ${probability} ${met ? ">=" : "<"} threshold ${cutoff}`,
    });
  }
  return grades;
}
