import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

import {
  auditRepository,
  normalizeSourcePartOfSpeech,
} from "../tools/vocab/audit_source_metadata";

const privateMasterPath = resolve(
  "data/derived/private/cambridge-a2-2025-entries.json",
);

test("source POS normalization matches stable source-ID notation", () => {
  const examples = new Map<string, string>([
    ["n", "n"],
    ["n & v", "n+v"],
    ["unc n", "unc-n"],
    ["adj, adv, det & pron", "adj+adv+det+pron"],
    ["phr v", "phr-v"],
    ["prep phr", "prep-phr"],
    ["mv", "modal-v"],
    ["av & v", "auxiliary-v+v"],
    ["adj – for colours", "adj"],
  ]);
  for (const [raw, expected] of examples) {
    assert.equal(normalizeSourcePartOfSpeech(raw), expected, raw);
  }
});

test(
  "full-course source metadata audit covers every variant and retains the first priority set",
  { skip: !existsSync(privateMasterPath) },
  () => {
    const audit = auditRepository({ cwd: process.cwd() });

    assert.deepEqual(audit.mechanicalIssues, []);
    assert.equal(audit.counts.sourceEntries, 1727);
    assert.equal(audit.counts.selectionRows, 1727);
    assert.equal(audit.counts.runtimeWords, 1727);
    assert.equal(audit.counts.cardIds, 1722);
    assert.ok(audit.counts.sourcePosNotationNormalizations > 0);
    assert.equal(audit.matrix.length, 1727);
    assert.equal(new Set(audit.matrix.map((row) => row.questionId)).size, 1727);
    assert.equal(new Set(audit.matrix.map((row) => row.sourceStableId)).size, 1727);
    assert.equal(audit.candidates.length, 44);
    assert.equal(audit.candidates[0]?.questionId, "a2-unhappy");
    assert.equal(
      audit.candidates[0]?.status,
      "approved-source-literal-exception",
    );
    assert.equal(audit.candidates[0]?.sourcePartOfSpeech, "n");
    assert.equal(audit.candidates[0]?.runtimePartOfSpeech, "n");
    assert.match(audit.candidates[0]?.finding ?? "", /教学义应按 adj/u);
    assert.match(audit.candidates[0]?.recommendedNextStep ?? "", /教学 POS 按 adjective/u);

    const candidatesById = new Map(
      audit.candidates.map((candidate) => [candidate.questionId, candidate]),
    );
    for (const questionId of ["a2-excuse", "a2-secretary", "a2-thanks"] as const) {
      assert.equal(candidatesById.get(questionId)?.status, "applied-content-change", questionId);
    }
    assert.equal(
      audit.candidates.filter((candidate) => candidate.status === "confirmed-no-change").length,
      40,
    );
  },
);
