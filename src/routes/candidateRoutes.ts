import { Router } from "express";
import {
  addCandidate,
  getCandidates,
  getCandidateByIndex,
} from "../controllers/candidateController.js";
import { validateCandidate, validate } from "../middlewares/validation.js";
import { apiLimiter } from "../middlewares/security.js";

const router = Router();

// POST /api/v1/candidates - Add candidate (owner only)
router.post(
  "/candidates",
  apiLimiter,
  validateCandidate,
  validate,
  addCandidate
);

// GET /api/v1/candidates - Get all candidates
router.get("/candidates", apiLimiter, getCandidates);

// GET /api/v1/candidates/:index - Get candidate by index
router.get("/candidates/:index", apiLimiter, getCandidateByIndex);

export default router;
