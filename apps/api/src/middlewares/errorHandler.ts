import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/errors.js";

export { AppError } from "../utils/errors.js";

/** Placeholder for endpoints scaffolded but not yet implemented (F1–F9). */
export function notImplemented(
  _req: Request,
  _res: Response,
  next: NextFunction,
): void {
  next(new AppError(501, "Endpoint not implemented yet", "NOT_IMPLEMENTED"));
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: { code: "NOT_FOUND", message: `Route ${req.path} not found` },
  });
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (error instanceof ZodError) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid request payload",
        issues: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
    });
    return;
  }

  if (error instanceof AppError) {
    res
      .status(error.statusCode)
      .json({ error: { code: error.code ?? "ERROR", message: error.message } });
    return;
  }

  // Never leak stack traces or request bodies (may contain NIK/passwords).
  res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "Internal server error" },
  });
}
