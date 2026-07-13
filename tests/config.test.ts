import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("the local MVP is served from the root path with next start support", async () => {
  const imported = await import("../next.config.js");
  const config = imported.default as Record<string, unknown>;

  assert.equal(config.basePath, undefined);
  assert.equal(config.output, undefined);
});

test("GitHub automation validates the server build instead of uploading a removed out directory", async () => {
  const workflow = await readFile(".github/workflows/deploy.yml", "utf8");

  assert.doesNotMatch(workflow, /upload-pages-artifact|deploy-pages|path:\s*\.\/out/);
  assert.match(workflow, /npm test/);
  assert.match(workflow, /npm run build/);
});

test("page metadata describes the meaning-only A2 Key first release", async () => {
  const layout = await readFile("app/layout.tsx", "utf8");

  assert.match(layout, /Bible Word Quest｜A2 Key 圣经单词闯关/);
  assert.match(layout, /只练词义理解/);
  assert.doesNotMatch(layout, /KET\/PET|听力、拼读|完整拼词/);
});
