import type { ErrorRequestHandler } from "express";
import { AppError } from "../errors/index.js";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    res
      .status(error.status)
      .json({ error: error.code, message: error.message });
    return;
  }

  res
    .status(500)
    .json({ error: "internal-error", message: "Unexpected error" });
};
