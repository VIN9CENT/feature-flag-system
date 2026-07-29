import { afterEach, describe, expect, it, vi } from "vitest";
import { FlagClient } from "../src/client";

describe("sdk client", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns a fallback when the service is unreachable", async () => {
    const client = new FlagClient({
      baseUrl: "http://127.0.0.1:65535",
      environment: "staging",
      fallbackValue: false,
    });
    const result = await client.isEnabled("missing", "user-1");
    expect(result).toBe(false);
  });

  it("uses the service response when available", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ enabled: true }),
      })),
    );

    const client = new FlagClient({
      baseUrl: "http://flag-service.test",
      environment: "staging",
    });
    const result = await client.isEnabled("enabled-flag", "user-1");
    expect(result).toBe(true);
    expect(fetch).toHaveBeenCalledWith(
      "http://flag-service.test/evaluate?flag=enabled-flag&user=user-1&environment=staging",
    );
  });
});
