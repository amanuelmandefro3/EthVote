import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError.js";
import { config } from "../config/app.js";

// Secure error handler - NO code execution, only logging
export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Don't send response if headers already sent
  if (res.headersSent) {
    return next(err);
  }

  console.error("Error:", {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString(),
  });

  let error: AppError;

  // Handle AppError instances (already have statusCode)
  if (err instanceof AppError) {
    error = err;
  }
  // Mongoose bad ObjectId
  else if (err.name === "CastError") {
    error = new AppError("Resource not found", 404);
  }
  // Mongoose duplicate key error
  else if (err.name === "MongoServerError" && (err as any).code === 11000) {
    error = new AppError("Duplicate field value entered", 400);
  }
  // Mongoose validation error
  else if (err.name === "ValidationError") {
    const message = Object.values((err as any).errors)
      .map((val: any) => val.message)
      .join(", ");
    error = new AppError(message, 400);
  }
  // Web3/Contract errors
  else if (
    err.message.includes("revert") ||
    err.message.includes("execution reverted")
  ) {
    error = new AppError("Transaction failed on blockchain", 400);
  }
  // Generic error - convert to AppError
  else {
    error = new AppError(err.message, 500);
  }

  // Determine status code and message
  const statusCode = error.statusCode || 500;
  const message =
    config.nodeEnv === "production" && statusCode === 500
      ? "Internal server error"
      : error.message;

  // Send error response
  try {
    res.status(statusCode).json({
      success: false,
      error: message,
      ...(config.nodeEnv === "development" && { stack: err.stack }),
    });
  } catch (responseError) {
    // If response can't be sent, log and continue
    console.error("Failed to send error response:", responseError);
  }
};

// Async error wrapper - ensures async errors are caught and passed to error handler
export const asyncHandler = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch((error) => {
      // Ensure error is passed to error handler middleware
      next(error);
    });
  };
};
