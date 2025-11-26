import { Request, Response, NextFunction } from "express";
import { ContractService } from "../services/contractService.js";
import { asyncHandler } from "../middlewares/errorHandler.js";
import { AppError } from "../utils/AppError.js";

const contractService = new ContractService();

/**
 * Cast a vote for a candidate
 */
export const castVote = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { candidateIndex, accountAddress } = req.body;

    // Check if already voted
    const hasVoted = await contractService.hasVoted(accountAddress);
    if (hasVoted) {
      throw new AppError("This address has already cast a vote", 400);
    }

    const vote = await contractService.vote(candidateIndex, accountAddress);

    res.json({
      success: true,
      message: `Vote cast successfully for candidate at index ${candidateIndex}`,
      data: {
        vote: {
          voterAddress: vote.voterAddress,
          candidateIndex: vote.candidateIndex,
          transactionHash: vote.transactionHash,
          blockNumber: vote.blockNumber,
        },
      },
    });
  }
);

/**
 * Check if an address has voted
 */
export const checkVoteStatus = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const { address } = req.params;

    if (!address || !address.match(/^0x[a-fA-F0-9]{40}$/i)) {
      throw new AppError("Invalid Ethereum address format", 400);
    }

    const hasVoted = await contractService.hasVoted(address);

    res.json({
      success: true,
      data: {
        address,
        hasVoted,
      },
    });
  }
);
