import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError.js";
import { ContractService } from "../services/contractService.js";
import { asyncHandler } from "./errorHandler.js";

// Cache for contract owner address (to avoid repeated blockchain calls)
let cachedOwnerAddress: string | null = null;

/**
 * Middleware to restrict endpoints to contract owner only
 * Verifies that the caller's Ethereum address matches the contract owner address.
 * The caller must provide their address in the "X-Caller-Address" header.
 */
export const requireOwner = asyncHandler(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Get caller's Ethereum address from header (trim whitespace)
    const callerAddress = (req.headers["x-caller-address"] as string)?.trim();

    if (!callerAddress) {
      throw new AppError(
        "Unauthorized: Contract owner address required. Provide 'X-Caller-Address' header with your Ethereum address.",
        403
      );
    }

    // Validate Ethereum address format (case-insensitive, allow with or without 0x prefix)
    const normalizedAddress = callerAddress.startsWith("0x")
      ? callerAddress
      : `0x${callerAddress}`;

    if (!normalizedAddress.match(/^0x[a-fA-F0-9]{40}$/i)) {
      throw new AppError(
        `Invalid Ethereum address format in X-Caller-Address header. Received: "${callerAddress}". Expected format: 0x followed by 40 hexadecimal characters.`,
        400
      );
    }

    // Get contract owner address (uses cached address from config)
    if (!cachedOwnerAddress) {
      const contractService = new ContractService();
      cachedOwnerAddress = await contractService.getOwnerAddress();
      console.log(`✅ Contract owner verified: ${cachedOwnerAddress}`);
    }

    // Verify caller address matches contract owner (use normalized address)
    if (normalizedAddress.toLowerCase() !== cachedOwnerAddress.toLowerCase()) {
      throw new AppError(
        `Unauthorized: Only contract owner can perform this action. Contract owner: ${cachedOwnerAddress}, Caller: ${normalizedAddress}`,
        403
      );
    }

    next();
  }
);
