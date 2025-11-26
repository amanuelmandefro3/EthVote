import { Request, Response, NextFunction } from "express";
import { ContractService } from "../services/contractService.js";
import { Candidate } from "../models/Candidate.js";
import { asyncHandler } from "../middlewares/errorHandler.js";
import { AppError } from "../utils/AppError.js";

const contractService = new ContractService();

/**
 * Add a new candidate (owner only)
 */
export const addCandidate = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { name } = req.body;

    const candidate = await contractService.addCandidate(name);

    res.status(201).json({
      success: true,
      message: `Candidate "${name}" added successfully`,
      data: {
        candidate: {
          name: candidate.name,
          candidateIndex: candidate.candidateIndex,
          voteCount: candidate.voteCount,
        },
      },
    });
  }
);

/**
 * Get all candidates with vote counts
 */
export const getCandidates = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const candidates = await contractService.getCandidates();

    res.json({
      success: true,
      count: candidates.length,
      data: {
        candidates,
      },
    });
  }
);

/**
 * Get candidate by index
 */
export const getCandidateByIndex = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { index } = req.params;
    const candidateIndex = parseInt(index, 10);

    if (isNaN(candidateIndex) || candidateIndex < 0) {
      throw new AppError("Invalid candidate index", 400);
    }

    const candidate = await Candidate.findOne({ candidateIndex });

    if (!candidate) {
      throw new AppError("Candidate not found", 404);
    }

    res.json({
      success: true,
      data: {
        candidate: {
          name: candidate.name,
          candidateIndex: candidate.candidateIndex,
          voteCount: candidate.voteCount,
        },
      },
    });
  }
);
