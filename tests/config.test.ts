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

test("direct Cloudflare deployment stays isolated from the Sites binding", async () => {
  const [packageText, directConfigText, viteConfig] = await Promise.all([
    readFile("package.json", "utf8"),
    readFile("wrangler.cloudflare.jsonc", "utf8"),
    readFile("vite.config.ts", "utf8"),
  ]);
  const packageJson = JSON.parse(packageText) as {
    scripts?: Record<string, unknown>;
  };
  const directConfig = JSON.parse(directConfigText) as {
    name?: unknown;
    d1_databases?: readonly Record<string, unknown>[];
  };

  assert.equal(directConfig.name, "bible-word-quest-ket");
  assert.deepEqual(directConfig.d1_databases?.map((binding) => binding.binding), [
    "DB",
  ]);
  assert.equal(
    directConfig.d1_databases?.[0]?.database_name,
    "bible-word-quest-ket-db",
  );
  assert.match(viteConfig, /BIBLE_WORD_QUEST_CLOUDFLARE_DIRECT/);
  assert.match(viteConfig, /wrangler\.cloudflare\.jsonc/);
  assert.equal(
    packageJson.scripts?.["build:cloudflare"],
    "BIBLE_WORD_QUEST_CLOUDFLARE_DIRECT=1 vinext build",
  );
  assert.equal(
    packageJson.scripts?.["deploy:cloudflare"],
    "npm run build:cloudflare && wrangler deploy --config dist/server/wrangler.json",
  );
  assert.match(
    String(packageJson.scripts?.["migrate:cloudflare"]),
    /d1 migrations apply bible-word-quest-ket-db --remote/,
  );
});

test("V17 D1 migration adds only anonymous leaderboard fields and its ranking index", async () => {
  const [migration, journalText, snapshotText] = await Promise.all([
    readFile("drizzle/0001_anonymous_leaderboard.sql", "utf8"),
    readFile("drizzle/meta/_journal.json", "utf8"),
    readFile("drizzle/meta/0001_snapshot.json", "utf8"),
  ]);
  const journal = JSON.parse(journalText) as {
    entries?: readonly { idx?: number; tag?: string }[];
  };
  const snapshot = JSON.parse(snapshotText) as {
    tables?: Record<string, { columns?: Record<string, unknown> }>;
  };

  for (const column of [
    "anonymous_alias",
    "leaderboard_eligible",
    "highest_level",
    "mastered_words",
  ]) {
    assert.ok(migration.includes("ADD `" + column + "`"));
    assert.ok(snapshot.tables?.cloud_profiles?.columns?.[column]);
  }
  assert.match(migration, /cloud_profiles_leaderboard_idx/);
  assert.deepEqual(journal.entries?.at(-1), {
    idx: 1,
    version: "6",
    when: 1784779200000,
    tag: "0001_anonymous_leaderboard",
    breakpoints: true,
  });
  assert.doesNotMatch(migration, /display_name|recovery_code|answer_events/);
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
