import { Router } from "express";
import { healthCheck, systemStatus } from "../controllers/healthController.js";

const router = Router();

// GET /api/v1/health - Health check
router.get("/health", healthCheck);

// GET /api/v1/status - System status
router.get("/status", systemStatus);

export default router;
