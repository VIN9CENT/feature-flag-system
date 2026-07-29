import { Router } from "express";
import { evaluateFlag } from "../engine/evaluate.js";
import { getFlag } from "../db/client.js";
import { FlagsService } from "../services/flags.service.js";

const router = Router();
const service = new FlagsService();

router.get("/flags", async (_req, res, next) => {
  try {
    res.json({ flags: await service.listFlags() });
  } catch (error) {
    next(error);
  }
});

router.post("/flags", async (req, res, next) => {
  try {
    const actor = req.get("x-actor-id");
    const { key, description } = req.body ?? {};
    const flag = await service.createFlag(key, description, actor ?? "");
    res.status(201).json({ flag });
  } catch (error) {
    next(error);
  }
});

router.get("/flags/:key", async (req, res, next) => {
  try {
    res.json({ flag: await service.getFlag(req.params.key) });
  } catch (error) {
    next(error);
  }
});

router.patch("/flags/:key/state", async (req, res, next) => {
  try {
    const actor = req.get("x-actor-id");
    const { environment = "staging", enabled } = req.body ?? {};
    const flag = await service.updateState(
      req.params.key,
      environment,
      enabled,
      actor ?? "",
    );
    res.json({ flag });
  } catch (error) {
    next(error);
  }
});

router.patch("/flags/:key/rollout", async (req, res, next) => {
  try {
    const actor = req.get("x-actor-id");
    const { environment = "staging", rollout } = req.body ?? {};
    const flag = await service.updateRollout(
      req.params.key,
      environment,
      Number(rollout),
      actor ?? "",
    );
    res.json({ flag });
  } catch (error) {
    next(error);
  }
});

router.post("/flags/:key/targeting", async (req, res, next) => {
  try {
    const actor = req.get("x-actor-id");
    const { environment = "staging", userId } = req.body ?? {};
    const flag = await service.updateTargeting(
      req.params.key,
      environment,
      userId,
      actor ?? "",
    );
    res.json({ flag });
  } catch (error) {
    next(error);
  }
});

router.delete("/flags/:key/targeting/:userId", async (req, res, next) => {
  try {
    const actor = req.get("x-actor-id");
    const environment =
      (req.query.environment as string | undefined) ?? "staging";
    const flag = await service.removeTargeting(
      req.params.key,
      environment,
      req.params.userId,
      actor ?? "",
    );
    res.json({ flag });
  } catch (error) {
    next(error);
  }
});

router.get("/flags/:key/history", async (req, res, next) => {
  try {
    res.json({ entries: await service.getHistory(req.params.key) });
  } catch (error) {
    next(error);
  }
});

router.get("/evaluate", async (req, res) => {
  const flag = await getFlag(req.query.flag as string);
  const userId = req.query.user as string | undefined;
  const environment =
    (req.query.environment as string | undefined) ?? "staging";
  const result = evaluateFlag(flag, userId ?? "", environment);
  res.json(result);
});

router.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

export { router as flagsRouter };
