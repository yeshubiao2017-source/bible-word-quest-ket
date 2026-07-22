import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

test("Sites deployment build declares the protected D1 learning-record binding", async () => {
  await assert.doesNotReject(access(".openai/hosting.json"));

  const [packageText, hostingText, viteConfig, worker] = await Promise.all([
    readFile("package.json", "utf8"),
    readFile(".openai/hosting.json", "utf8"),
    readFile("vite.config.ts", "utf8"),
    readFile("worker/index.ts", "utf8"),
  ]);
  const packageJson = JSON.parse(packageText) as {
    scripts?: Record<string, unknown>;
  };
  const hosting = JSON.parse(hostingText) as Record<string, unknown>;

  assert.equal(packageJson.scripts?.build, "vinext build");
  assert.equal(hosting.d1, "DB");
  assert.equal(hosting.r2, null);
  assert.match(viteConfig, /vinext\(\)/);
  assert.match(viteConfig, /sites\(\)/);
  assert.match(worker, /vinext\/server\/app-router-entry/);
  assert.match(worker, /handleCloudRequest/);
});

test("GitHub automation validates the server build instead of uploading a removed out directory", async () => {
  const workflow = await readFile(".github/workflows/deploy.yml", "utf8");

  assert.doesNotMatch(workflow, /upload-pages-artifact|deploy-pages|path:\s*\.\/out/);
  assert.match(workflow, /npm test/);
  assert.match(workflow, /npm run build/);
});

test("page metadata describes the meaning-only A2 Key course and parent record feature", async () => {
  const layout = await readFile("app/layout.tsx", "utf8");

  assert.match(layout, /Bible Word Quest｜A2 Key 圣经单词闯关/);
  assert.match(layout, /只练词义理解/);
  assert.match(layout, /家长可恢复的学习记录/);
  assert.doesNotMatch(layout, /KET\/PET|听力、拼读|完整拼词/);
});
