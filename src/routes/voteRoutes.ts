import { Router } from "express";
import { castVote, checkVoteStatus } from "../controllers/voteController.js";
import { validateVote, validate } from "../middlewares/validation.js";
import { voteLimiter, apiLimiter } from "../middlewares/security.js";

const router = Router();

// POST /api/v1/vote - Cast a vote
router.post("/vote", voteLimiter, validateVote, validate, castVote);

// GET /api/v1/vote/status/:address - Check vote status
router.get("/vote/status/:address", apiLimiter, checkVoteStatus);

export default router;
