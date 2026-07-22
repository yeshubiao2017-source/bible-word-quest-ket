import handler from "vinext/server/app-router-entry";
import { handleCloudRequest, type D1DatabaseLike } from "../lib/cloud/server";

interface AssetFetcher {
  fetch(request: Request): Promise<Response>;
}

interface Env {
  ASSETS: AssetFetcher;
  DB?: D1DatabaseLike;
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

const worker = {
  async fetch(
    request: Request,
    env: Env,
    context: ExecutionContext,
  ): Promise<Response> {
    const cloudResponse = await handleCloudRequest(request, env);
    if (cloudResponse) return cloudResponse;
    return handler.fetch(request, env, context);
  },
};

export default worker;
