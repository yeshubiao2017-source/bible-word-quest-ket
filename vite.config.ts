import { cloudflare } from "@cloudflare/vite-plugin";
import vinext from "vinext";
import { defineConfig } from "vite";
import { sites } from "./config/sites-vite-plugin";

const isCodexSeatbeltSandbox = process.env.CODEX_SANDBOX === "seatbelt";
const isDirectCloudflareBuild =
  process.env.BIBLE_WORD_QUEST_CLOUDFLARE_DIRECT === "1";

export default defineConfig(async () => ({
  server: isCodexSeatbeltSandbox
    ? { watch: { useFsEvents: false, usePolling: true } }
    : undefined,
  plugins: [
    vinext(),
    sites(),
    cloudflare({
      configPath: isDirectCloudflareBuild
        ? "./wrangler.cloudflare.jsonc"
        : undefined,
      viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
      config: {
        main: "./worker/index.ts",
        ...(isDirectCloudflareBuild
          ? {}
          : { compatibility_flags: ["nodejs_compat"] }),
      },
    }),
  ],
}));
