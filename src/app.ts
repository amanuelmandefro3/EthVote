import express, { Application } from "express";
import cors from "cors";
import compression from "compression";
import { config } from "./config/app.js";
import {
  securityHeaders,
  sanitizeInput,
  requestSizeLimit,
} from "./middlewares/security.js";
import { requestLogger, devLogger } from "./middlewares/logger.js";
import { errorHandler } from "./middlewares/errorHandler.js";

// Routes
import candidateRoutes from "./routes/candidateRoutes.js";
import voteRoutes from "./routes/voteRoutes.js";
import winnerRoutes from "./routes/winnerRoutes.js";
import healthRoutes from "./routes/healthRoutes.js";

const app: Application = express();

// Security middleware (must be first)
app.use(securityHeaders);
app.use(sanitizeInput);
app.use(requestSizeLimit);

// CORS configuration
app.use(
  cors({
    origin: config.corsOrigin === "*" ? "*" : config.corsOrigin.split(","),
    credentials: true,
  })
);

// Body parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Compression middleware
app.use(compression());

// Logging middleware
if (config.nodeEnv === "development") {
  app.use(devLogger);
} else {
  app.use(requestLogger);
}

// API Routes
app.use("/api/v1", candidateRoutes);
app.use("/api/v1", voteRoutes);
app.use("/api/v1", winnerRoutes);
app.use("/api/v1", healthRoutes);

// Root endpoint
app.get("/", (req, res) => {
  res.json({
    message: "EthVote API - Decentralized Voting Application",
    version: "1.0.0",
    endpoints: {
      health: "/api/v1/health",
      status: "/api/v1/status",
      candidates: "/api/v1/candidates",
      vote: "/api/v1/vote",
      winner: "/api/v1/winner",
    },
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: "Route not found",
  });
});

// Error handling middleware (must be last)
app.use(errorHandler);

export default app;
