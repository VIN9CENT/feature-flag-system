import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { resetStoreForTests } from "../src/db/client";

const app = createApp();

describe("history", () => {
  beforeEach(async () => {
    await resetStoreForTests();
  });

  it("records append-only history for flag changes", async () => {
    await request(app)
      .post("/flags")
      .set("x-actor-id", "alice")
      .send({ key: "audit-flag", description: "Audit" });

    await request(app)
      .patch("/flags/audit-flag/state")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", enabled: true });

    const history = await request(app).get("/flags/audit-flag/history");
    expect(history.status).toBe(200);
    expect(history.body.entries).toHaveLength(2);
    expect(history.body.entries[0].actor).toBe("alice");
    expect(history.body.entries[0].environment).toBe("staging");
  });

  it("records before and after values for rollout changes", async () => {
    await request(app)
      .post("/flags")
      .set("x-actor-id", "alice")
      .send({ key: "rollout-audit", description: "Audit rollout" });
    await request(app)
      .patch("/flags/rollout-audit/rollout")
      .set("x-actor-id", "bob")
      .send({ environment: "production", rollout: 25 });

    const history = await request(app).get("/flags/rollout-audit/history");
    const rolloutEntry = history.body.entries.find((entry: any) => entry.change === "rollout");
    expect(rolloutEntry.actor).toBe("bob");
    expect(rolloutEntry.environment).toBe("production");
    expect(rolloutEntry.before.rollout).toBeUndefined();
    expect(rolloutEntry.after.rollout).toBe(25);
  });

  it("records targeting additions and removals chronologically", async () => {
    await request(app)
      .post("/flags")
      .set("x-actor-id", "alice")
      .send({ key: "target-audit", description: "Target audit" });
    await request(app)
      .post("/flags/target-audit/targeting")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", userId: "user-1" });
    await request(app)
      .delete("/flags/target-audit/targeting/user-1")
      .set("x-actor-id", "carol")
      .query({ environment: "staging" });

    const history = await request(app).get("/flags/target-audit/history");
    expect(history.body.entries.map((entry: any) => entry.change)).toEqual([
      "create",
      "targeting",
      "targeting",
    ]);
    expect(history.body.entries[2].actor).toBe("carol");
    expect(history.body.entries[2].after.targeting).toEqual([]);
  });

  it("does not expose endpoints that can update or delete history entries", async () => {
    await request(app)
      .post("/flags")
      .set("x-actor-id", "alice")
      .send({ key: "append-only", description: "Append only" });

    const patch = await request(app)
      .patch("/flags/append-only/history/append-only-1")
      .set("x-actor-id", "alice")
      .send({ actor: "mallory" });
    const remove = await request(app)
      .delete("/flags/append-only/history/append-only-1")
      .set("x-actor-id", "alice");

    expect(patch.status).toBe(404);
    expect(remove.status).toBe(404);
  });

  it("records creation as a global history entry", async () => {
    await request(app)
      .post("/flags")
      .set("x-actor-id", "dana")
      .send({ key: "create-audit", description: "Create audit" });

    const history = await request(app).get("/flags/create-audit/history");
    expect(history.body.entries[0]).toMatchObject({
      actor: "dana",
      environment: "staging",
      change: "create",
    });
    expect(history.body.entries[0].after.key).toBe("create-audit");
  });
});
