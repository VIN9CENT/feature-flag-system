import express from "express";
import { flagsRouter } from "./routes/flags.routes.js";
import { errorHandler } from "./middleware/error-handler.js";

export function createApp() {
  const app = express();
  app.use(express.json());
  app.use(flagsRouter);
  app.use(errorHandler);
  return app;
}
