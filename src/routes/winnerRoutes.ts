import { Router } from "express";
import { getWinner } from "../controllers/winnerController.js";
import { apiLimiter } from "../middlewares/security.js";

const router = Router();

// GET /api/v1/winner - Get winner
router.get("/winner", apiLimiter, getWinner);

export default router;
