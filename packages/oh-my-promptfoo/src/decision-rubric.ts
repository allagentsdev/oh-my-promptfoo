import { object } from "./config.js";
import {
  type Grade,
  prepareCriteria,
  type RubricComponent,
  type RubricContext,
  render,
} from "./rubric-contract.js";

const DEFAULT_THRESHOLD = 0.5;

/** Promptfoo's TypeSafe provider takes named questions in prompt.config. */
export function prepareDecision(output: unknown, context?: RubricContext) {
  if (context?.config?.rubricPrompt !== undefined)
    throw new Error(
      "llmAssert decisionModel does not support rubricPrompt. Put instructions in each criterion.",
    );
  const { answer: state, components, totalWeight, scoring } = prepareCriteria(output, context);
  const binary = scoring === "binary";
  const questions = Object.fromEntries(
    components.map(({ metric, instructions, levels }) => {
      if (!instructions.trim()) throw new Error(`Empty decision question for ${metric}`);
      if (levels === undefined) return [metric, { type: "noul", instructions }];
      if (binary) throw new Error(`Component ${metric} levels require scoring: graded`);
      if (!Array.isArray(levels) || levels.length < 2)
        throw new Error(`Component ${metric} levels must list at least two entries, low to high`);
      const criteria = Array.from(levels, (level, index) => {
        const label = `component ${metric} levels[${index}]`;
        if (typeof level !== "string") throw new Error(`${label} must be a string`);
        const text = render(level, context?.vars ?? {}, label);
        if (!text.trim()) throw new Error(`${label} must not be empty`);
        return text;
      });
      return [metric, { type: "score", instructions, criteria }];
    }),
  );
  // A numeric answer has no separate judge verdict. Give graded components a default bar.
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
  for (const { metric, threshold, levels } of components) {
    const answer = object(answers[metric], `Decision answer for ${metric}`);
    const raw = levels ? answer.score : answer.noul;
    const top = levels ? levels.length - 1 : 1;
    if (typeof raw !== "number" || !Number.isFinite(raw) || raw < 0 || raw > top)
      throw new Error(`Invalid ${levels ? "Score" : "Noul"} answer for ${metric}`);
    // Match Promptfoo's native Score normalization before comparing the threshold.
    const score = levels ? Number((raw / top).toFixed(6)) : raw;
    const cutoff = binary ? DEFAULT_THRESHOLD : (threshold ?? DEFAULT_THRESHOLD);
    const met = score >= cutoff;
    const measurement = levels
      ? `Score ${raw} on levels 0-${top} (${score} normalized)`
      : `Noul probability ${raw}`;
    grades.set(metric, {
      metric,
      score: binary ? Number(met) : score,
      reason: `${measurement} ${met ? ">=" : "<"} threshold ${cutoff}`,
    });
  }
  return grades;
}
