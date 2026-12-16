import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError, createRequestId, sendError } from "../utils/http.js";

export function attachRequestId(_req: Request, res: Response, next: NextFunction): void {
  res.locals.requestId = createRequestId();
  next();
}

export function notFoundHandler(req: Request, res: Response): void {
  sendError(res, 404, "NOT_FOUND", `Route ${req.method} ${req.originalUrl} does not exist.`);
}

export function globalErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.code, err.message, err.details);
    return;
  }

  if (err instanceof ZodError) {
    sendError(res, 400, "VALIDATION_ERROR", "Request validation failed.", err.flatten());
    return;
  }

  if (err instanceof SyntaxError && "status" in err && (err as { status?: number }).status === 400) {
    sendError(res, 400, "INVALID_JSON", "Malformed JSON request body.");
    return;
  }

  const message = err instanceof Error ? err.message : "Internal server error";
  console.error("[API Error]", err);
  sendError(res, 500, "INTERNAL_SERVER_ERROR", message);
}
