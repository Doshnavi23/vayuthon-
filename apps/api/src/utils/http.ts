import crypto from "node:crypto";
import type { Response } from "express";
import type { ApiErrorResponse, ApiSuccessResponse } from "@yuva-bharath/shared";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function createRequestId(): string {
  return `req_${crypto.randomUUID().slice(0, 12)}`;
}

export function sendSuccess<T>(res: Response, data: T, statusCode = 200): void {
  const payload: ApiSuccessResponse<T> = {
    success: true,
    data,
    meta: {
      requestId: (res.locals.requestId as string | undefined) ?? createRequestId(),
      timestamp: new Date().toISOString()
    }
  };
  res.status(statusCode).json(payload);
}

export function sendError(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  details?: unknown
): void {
  const payload: ApiErrorResponse = {
    success: false,
    error: { code, message, details },
    meta: {
      requestId: (res.locals.requestId as string | undefined) ?? createRequestId(),
      timestamp: new Date().toISOString()
    }
  };
  res.status(statusCode).json(payload);
}
