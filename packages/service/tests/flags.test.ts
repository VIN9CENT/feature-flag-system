import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { resetStoreForTests } from "../src/db/client";

const app = createApp();

describe("flag management", () => {
  beforeEach(async () => {
    await resetStoreForTests();
  });

  it("creates, lists, and reads flags", async () => {
    const create = await request(app)
      .post("/flags")
      .set("x-actor-id", "alice")
      .send({ key: "checkout-redesign", description: "New checkout flow" });

    expect(create.status).toBe(201);
    expect(create.body.flag.key).toBe("checkout-redesign");

    const list = await request(app).get("/flags");
    expect(list.status).toBe(200);
    expect(list.body.flags).toHaveLength(1);

    const read = await request(app).get("/flags/checkout-redesign");
    expect(read.status).toBe(200);
    expect(read.body.flag.description).toBe("New checkout flow");
  });

  it("rejects duplicate keys and anonymous mutations", async () => {
    const first = await request(app)
      .post("/flags")
      .set("x-actor-id", "alice")
      .send({ key: "checkout-redesign", description: "First" });
    expect(first.status).toBe(201);

    const duplicate = await request(app)
      .post("/flags")
      .set("x-actor-id", "alice")
      .send({ key: "checkout-redesign", description: "Second" });
    expect(duplicate.status).toBe(409);

    const anonymous = await request(app)
      .post("/flags")
      .send({ key: "another", description: "No actor" });
    expect(anonymous.status).toBe(400);
  });

  it("validates flag input and mutation payloads", async () => {
    const badKey = await request(app)
      .post("/flags")
      .set("x-actor-id", "alice")
      .send({ key: "bad key", description: "Bad" });
    expect(badKey.status).toBe(400);
    expect(badKey.body.error).toBe("invalid-flag-key");

    await request(app)
      .post("/flags")
      .set("x-actor-id", "alice")
      .send({ key: "validated", description: "Validated" });

    const invalidEnabled = await request(app)
      .patch("/flags/validated/state")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", enabled: "yes" });
    expect(invalidEnabled.status).toBe(400);

    const invalidRollout = await request(app)
      .patch("/flags/validated/rollout")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", rollout: 101 });
    expect(invalidRollout.status).toBe(400);
  });
});
