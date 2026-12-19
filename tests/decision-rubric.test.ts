import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "vitest";
import { llmAssert } from "../packages/oh-my-promptfoo/src/assertions";
import { Fallback } from "../packages/oh-my-promptfoo/src/fallback";
import type { JudgeResponse } from "../packages/oh-my-promptfoo/src/judge";

const components = [
  { metric: "color", value: "The shape is {{ color }}.", weight: 3 },
  { metric: "shape", value: "The shape is square." },
];
const config = { decisionModel: true, components };
const vars = { color: "blue" };
const levels = ["No description", "Names the color", "Describes the {{ color }} shape"];
const detail = { metric: "detail", value: "How detailed is the description?", levels };

test("both Promptfoo peers automatically batch questions for typesafe: judges", async () => {
  const requests: unknown[] = [];
  const replies: unknown[] = [];
  const server = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    const data = JSON.parse(body);
    requests.push({ url: request.url, ...data });
    response.writeHead(200, {
      "content-type": "application/json",
      "x-typesafe-request-id": "fixture",
    });
    response.end(
      JSON.stringify({
        model: data.model,
        answers: replies.shift() ?? { detail: { score: 1.43 }, color: { noul: 0.75 } },
        usage: { input_tokens: 8, output_tokens: 2 },
      }),
    );
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const apiBaseUrl = `http://127.0.0.1:${address.port}`;
    const { loadApiProvider } = await import("promptfoo-telemetry-compat");
    for (const model of ["jev-latest", "Microsoft-Decision-1.1"]) {
      const id = `typesafe:${model}`;
      const options = { id, config: { apiBaseUrl, apiKey: "fixture" } };
      // Exercise the normal peer loader and the older peer's public provider instance.
      for (const provider of [options, await loadApiProvider(id, { options })]) {
        const state = provider === options ? "A blue circle." : { description: "A blue circle." };
        const result = await llmAssert(state, {
          vars,
          config: {
            scoring: "graded",
            threshold: 0.8,
            components: [{ ...components[0], threshold: 0.75 }, detail],
          },
          test: { options: { provider: { text: provider } } },
        });
        const questions = {
          color: { type: "noul", instructions: "The shape is blue." },
          detail: {
            type: "score",
            instructions: detail.value,
            criteria: ["No description", "Names the color", "Describes the blue shape"],
          },
        };
        assert.deepEqual(requests.splice(0), [{ url: "/v1/systemone", state, model, questions }]);
        assert.equal(result.metadata.judge, id);
        assert.deepEqual(result.metadata.typesafe, { model, requestId: "fixture" });
        assert.deepEqual(JSON.parse(String(result.metadata.renderedGradingPrompt)), {
          state: typeof state === "string" ? state : JSON.stringify(state),
          questions,
        });
        assert.equal(result.pass, false);
        assert.equal(result.score, (3 * 0.75 + 0.715) / 4);
        assert.deepEqual(result.namedScores, { color: 0.75, detail: 0.715 });
        assert.deepEqual(result.namedScoreWeights, { color: 3, detail: 1 });
        assert.deepEqual(
          result.componentResults.map(({ pass, assertion }) => [
            assertion.metric,
            assertion.threshold,
            pass,
          ]),
          [
            ["color", 0.75, true],
            ["detail", 0.8, false],
          ],
        );
        assert.deepEqual(result.tokensUsed, {
          prompt: 8,
          completion: 2,
          total: 10,
          cached: 0,
          numRequests: 1,
        });

        const context = {
          config: {
            ...config,
            scoring: "graded" as const,
            provider,
            components: [components[0], detail],
          },
          vars,
        };
        // Missing keys are provider errors. Promptfoo discards usage for that reply.
        replies.push({ color: { noul: 1 } });
        const missing = await llmAssert(`Missing ${JSON.stringify(state)}`, context);
        assert.equal(requests.splice(0).length, 1);
        assert.equal(missing.metadata.graderError, true);
        assert.deepEqual(missing.componentResults, []);
        assert.equal(missing.tokensUsed?.numRequests, 1);
        assert.equal(missing.tokensUsed?.total, 0);
        // An out-of-range score reaches our decoder. The retry counts both attempts.
        replies.push({ color: { noul: 1 }, detail: { score: 3 } });
        const recovered = await llmAssert(`Retry ${JSON.stringify(state)}`, context);
        assert.equal(requests.splice(0).length, 2);
        assert.equal(recovered.pass, true);
        assert.equal(recovered.tokensUsed?.numRequests, 2);
        assert.equal(recovered.tokensUsed?.total, 20);
      }
    }
  } finally {
    server.close();
  }
});

function judge(...replies: (JudgeResponse | Error)[]) {
  const calls: { prompt: string; bustCache?: boolean }[] = [];
  const provider = {
    id: () => "custom",
    async callApi(prompt: string, context: { bustCache?: boolean }) {
      calls.push({ prompt, bustCache: context.bustCache });
      const reply = replies.shift();
      assert.ok(reply, "unexpected judge request");
      if (reply instanceof Error) throw reply;
      return reply;
    },
  };
  return { calls, provider };
}

const chatReply = {
  output: { components: components.map(({ metric }) => ({ metric, score: 1, reason: "OK" })) },
};
const decisionReply = { output: { color: { noul: 1 }, shape: { noul: 1 } } };

test("the selected judge ID determines the format, regardless of display label", async () => {
  const decisions = judge(decisionReply);
  const chat = judge(chatReply);
  const typeSafe = { ...decisions.provider, id: () => "typesafe:my-deployment", label: "primary" };
  const other = {
    ...chat.provider,
    id: () => "custom:typesafe:jev-latest",
    label: "typesafe:jev-latest",
  };
  const grade = (own: unknown, shared: unknown) =>
    llmAssert("candidate", {
      vars,
      config: { components, provider: own },
      test: { options: { provider: shared } },
    });

  const direct = await grade(typeSafe, other);
  assert.equal(direct.metadata.judge, "primary");
  assert.equal(direct.pass, true);
  assert.equal(decisions.calls[0].prompt, "candidate");
  assert.equal((await grade(other, typeSafe)).pass, true);
  assert.equal(JSON.parse(chat.calls[0].prompt)[0].role, "system");
});

test("explicit decisionModel wins and fallback chains use their own ID", async () => {
  const { calls, provider } = judge(chatReply, chatReply, decisionReply);
  const typeSafe = { ...provider, id: () => "typesafe:custom" };
  const chain = new Fallback({ config: { providers: [typeSafe] } });
  const grade = (provider: unknown, decisionModel?: boolean) =>
    llmAssert("candidate", { vars, config: { components, provider, decisionModel } });

  assert.equal((await grade(typeSafe, false)).pass, true);
  assert.equal(JSON.parse(calls[0].prompt)[0].role, "system");
  assert.equal((await grade(chain)).pass, true);
  assert.equal(calls[1].prompt, calls[0].prompt);
  assert.equal((await grade(chain, true)).pass, true);
  assert.equal(calls[2].prompt, "candidate");
});

test("a bare typesafe: ID selects decision validation before making any request", async () => {
  await assert.rejects(
    llmAssert("candidate", {
      vars,
      config: { components, provider: "typesafe:jev-latest", workspaceEvidence: true },
    }),
    /decisionModel does not support workspaceEvidence/,
  );
  await assert.rejects(
    llmAssert("candidate", { config: { components: [] } }),
    /unique named components/,
  );
});

test("binary converts probabilities to checklist scores and graded defaults to a 0.5 bar", async () => {
  const output = { color: { noul: 0.5 }, shape: { noul: 0.49 } };
  const { provider } = judge({ output }, { output }, { output });
  const binary = await llmAssert("candidate", { config: { ...config, provider }, vars });
  assert.deepEqual(binary.namedScores, { color: 1, shape: 0 });
  assert.equal(binary.score, 0.75);
  assert.equal(binary.pass, false);
  assert.equal(binary.componentResults[0].reason, "Noul probability 0.5 >= threshold 0.5");
  assert.equal(binary.componentResults[1].reason, "Noul probability 0.49 < threshold 0.5");
  const graded = { ...config, provider, scoring: "graded" as const };
  const result = await llmAssert("candidate", { config: graded, vars });
  assert.equal(result.pass, false);
  assert.deepEqual(result.namedScores, { color: 0.5, shape: 0.49 });
  assert.equal(result.componentResults[1].assertion.threshold, 0.5);
  const lower = await llmAssert("candidate", { config: { ...graded, threshold: 0.49 }, vars });
  assert.equal(lower.pass, true);
});

test("Score uses the native normalized value for thresholds including both endpoints", async () => {
  const component = { ...detail, levels: ["Absent", "Low", "Medium", "High"] };
  for (const [raw, score] of [
    [0, 0],
    [1, 0.333333],
    [2, 0.666667],
    [3, 1],
  ]) {
    const { provider } = judge({ output: { detail: { score: raw } } });
    const result = await llmAssert("candidate", {
      config: {
        decisionModel: true,
        scoring: "graded",
        provider,
        components: [{ ...component, threshold: score }],
      },
    });
    assert.equal(result.pass, true);
    assert.equal(result.score, score);
    assert.equal(
      result.componentResults[0].reason,
      `Score ${raw} on levels 0-3 (${score} normalized) >= threshold ${score}`,
    );
  }
});

test("Score requires a finite position on the requested scale", async () => {
  for (const answer of [
    { noul: 0.9 },
    { score: -1 },
    { score: 2.1 },
    { score: "1" },
    { score: NaN },
  ]) {
    const output = { detail: answer };
    const { provider } = judge({ output }, { output });
    const result = await llmAssert("candidate", {
      config: { decisionModel: true, scoring: "graded", provider, components: [detail] },
      vars,
    });
    assert.equal(result.metadata.graderError, true);
    assert.deepEqual(result.componentResults, []);
  }
});

test("levels require graded decision mode and at least two nonempty rendered strings", async () => {
  const { provider, calls } = judge();
  for (const options of [
    { decisionModel: false },
    { scoring: "binary" as const },
    ...[null, "bad", [], ["only"], ["low", 1], ["low", "{{ blank }}"]].map((levels) => ({
      components: [{ ...detail, levels: levels as string[] }],
    })),
  ]) {
    await assert.rejects(
      llmAssert("candidate", {
        config: {
          decisionModel: true,
          scoring: "graded",
          components: [detail],
          provider,
          ...options,
        },
        vars: { ...vars, blank: " " },
      }),
      /levels/,
    );
  }
  assert.deepEqual(calls, []);
});

test("invalid decisions never produce partial grades or fall back to chat parsing", async () => {
  const valid = { color: { noul: 1 }, shape: { noul: 0 } };
  for (const output of [
    { color: valid.color },
    { ...valid, extra: valid.color },
    { color: valid.color, other: valid.shape },
    ...[null, { score: 1 }, { noul: "1" }, { noul: NaN }, { noul: -0.1 }, { noul: 1.1 }].map(
      (shape) => ({ ...valid, shape }),
    ),
    { components: components.map(({ metric }) => ({ metric, score: 1, reason: "OK" })) },
  ]) {
    const { provider, calls } = judge({ output, cached: true, cost: 1 }, { output, cost: 2 });
    const result = await llmAssert("candidate", { config: { ...config, provider }, vars });
    assert.deepEqual(calls, [
      { prompt: "candidate", bustCache: undefined },
      { prompt: "candidate", bustCache: true },
    ]);
    assert.equal(result.metadata.graderError, true);
    assert.deepEqual(result.componentResults, []);
    assert.equal(result.tokensUsed?.cost, 2);
    assert.equal(result.tokensUsed?.numRequests, 1);
  }
});

test("provider errors retain usage without retrying and throws propagate", async () => {
  const { provider } = judge(
    { error: "Unavailable", tokenUsage: { total: 5 }, cost: 0.01 },
    {},
    new Error("Misconfigured"),
  );
  const context = { config: { ...config, provider }, vars };
  const result = await llmAssert("candidate", context);
  assert.equal(result.metadata.graderError, true);
  assert.equal(result.reason, "Unavailable");
  assert.equal(result.tokensUsed?.total, 5);
  assert.equal(result.tokensUsed?.cost, 0.01);
  const empty = await llmAssert("candidate", context);
  assert.equal(empty.metadata.graderError, true);
  assert.equal(empty.reason, "Decision model returned no answers");
  await assert.rejects(llmAssert("candidate", context), /Misconfigured/);
});

test("decision configuration and rendered criteria are checked before the provider runs", async () => {
  const { provider, calls } = judge();
  for (const invalid of [
    { decisionModel: "true" as unknown as boolean },
    { rubricPrompt: "extra" },
    { workspaceEvidence: true },
    { threshold: 0.9 },
    { components: [components[0], components[0]] },
    { components: [{ metric: "__proto__", value: "Reserved" }] },
    { components: [{ metric: "empty", value: "{{ blank }}" }] },
  ]) {
    await assert.rejects(
      llmAssert("candidate", {
        config: { ...config, ...invalid, provider },
        vars: { ...vars, blank: " " },
      }),
      /decisionModel|components|reserved|Empty decision/,
    );
  }
  assert.deepEqual(calls, []);
});
