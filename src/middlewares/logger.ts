import { Request, Response, NextFunction } from "express";
import morgan from "morgan";

// Custom morgan token for request ID
morgan.token("id", (req: Request) => {
  return (req as any).id || "unknown";
});

// Development logger
export const devLogger = morgan("dev");

// Production logger
export const prodLogger = morgan("combined", {
  skip: (req: Request, res: Response) => res.statusCode < 400,
});

// Request logger middleware
export const requestLogger = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path} - IP: ${req.ip}`);
  next();
};
