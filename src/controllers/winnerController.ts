import { Request, Response, NextFunction } from "express";
import { ContractService } from "../services/contractService.js";
import { Candidate } from "../models/Candidate.js";
import { asyncHandler } from "../middlewares/errorHandler.js";

const contractService = new ContractService();

/**
 * Get the winning candidate
 */
export const getWinner = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    // Get from blockchain for accuracy
    const winnerName = await contractService.getWinner();

    // Also get from MongoDB for additional details
    const winnerCandidate = await Candidate.findOne({
      name: winnerName,
    }).sort({ voteCount: -1 });

    res.json({
      success: true,
      data: {
        winner: winnerName,
        ...(winnerCandidate && {
          candidate: {
            name: winnerCandidate.name,
            candidateIndex: winnerCandidate.candidateIndex,
            voteCount: winnerCandidate.voteCount,
          },
        }),
      },
    });
  }
);
