import { Request, Response } from "express";
import { ContractService } from "../services/contractService.js";
import { config } from "../config/app.js";

/**
 * Health check endpoint
 */
export const healthCheck = (req: Request, res: Response): void => {
  res.json({
    status: "ok",
    service: "EthVote API",
    timestamp: new Date().toISOString(),
    environment: config.nodeEnv,
  });
};

/**
 * System status endpoint
 */
export const systemStatus = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const contractService = new ContractService();
    const candidates = await contractService.getCandidates();

    res.json({
      status: "ok",
      service: "EthVote API",
      timestamp: new Date().toISOString(),
      environment: config.nodeEnv,
      blockchain: {
        connected: true,
        contractAddress: config.contractAddress,
        rpcUrl: config.rpcUrl,
      },
      database: {
        connected: true,
        candidatesCount: candidates.length,
      },
    });
  } catch (error: any) {
    res.status(503).json({
      status: "error",
      service: "EthVote API",
      timestamp: new Date().toISOString(),
      error: error.message,
    });
  }
};
