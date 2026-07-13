import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

test("Sites build source declares the Worker runtime and metadata copy", async () => {
    await assert.doesNotReject(access("worker/index.ts"));
    await assert.doesNotReject(access("config/sites-vite-plugin.ts"));

    const [packageSource, workerSource, pluginSource] = await Promise.all([
        readFile("package.json", "utf8"),
        readFile("worker/index.ts", "utf8"),
        readFile("config/sites-vite-plugin.ts", "utf8"),
    ]);
    const packageJson = JSON.parse(packageSource) as {
        scripts?: Record<string, unknown>;
    };

    assert.equal(packageJson.scripts?.dev, "vinext dev");
    assert.equal(packageJson.scripts?.build, "vinext build");
    assert.equal(packageJson.scripts?.start, "vinext start");
    assert.match(workerSource, /vinext\/server\/app-router-entry/);
    assert.match(pluginSource, /dist["']?,\s*["']\.openai/);
    assert.match(pluginSource, /hosting\.json/);
});
