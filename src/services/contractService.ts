import { Web3, Contract } from "web3";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { config } from "../config/app.js";
import { Candidate, ICandidate } from "../models/Candidate.js";
import { Vote, IVote } from "../models/Vote.js";
import { AppError } from "../utils/AppError.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load ABI from artifact
const artifactPath = join(
  __dirname,
  "../../artifacts/contracts/Voting.sol/Voting.json"
);
const artifact = JSON.parse(readFileSync(artifactPath, "utf-8"));

export interface CandidateData {
  name: string;
  voteCount: string;
}

export class ContractService {
  private web3: Web3;
  private contract: Contract<typeof artifact.abi>;
  private ownerAccount: any;
  private cachedOwnerAddress: string | null = null;

  constructor() {
    this.web3 = new Web3(config.rpcUrl);

    if (!config.contractAddress) {
      throw new AppError(
        "CONTRACT_ADDRESS environment variable is not set",
        500
      );
    }

    this.contract = new this.web3.eth.Contract(
      artifact.abi,
      config.contractAddress
    ) as Contract<typeof artifact.abi>;

    // Set up owner account if private key is provided
    if (config.ownerPrivateKey) {
      const privateKey = config.ownerPrivateKey.startsWith("0x")
        ? config.ownerPrivateKey
        : "0x" + config.ownerPrivateKey;
      this.ownerAccount =
        this.web3.eth.accounts.privateKeyToAccount(privateKey);
      this.web3.eth.accounts.wallet.add(this.ownerAccount);
      // Cache owner address from config (Account #0 from Hardhat)
      this.cachedOwnerAddress = this.ownerAccount.address.toLowerCase();
    }
  }

  /**
   * Get contract owner address
   * Uses cached address from config first, then tries contract call
   */
  async getOwnerAddress(): Promise<string> {
    // Return cached address if available (from config)
    if (this.cachedOwnerAddress) {
      return this.cachedOwnerAddress;
    }

    // Try to get from contract (fallback)
    try {
      const result = await this.contract.methods.owner().call();
      const ownerAddress = String(result).toLowerCase();

      if (ownerAddress.match(/^0x[a-fA-F0-9]{40}$/i)) {
        this.cachedOwnerAddress = ownerAddress;
        return ownerAddress;
      }

      throw new Error("Invalid address format returned from contract");
    } catch (error: any) {
      throw new AppError(
        `Failed to get contract owner: ${
          error.message || String(error)
        }. Make sure CONTRACT_ADDRESS and OWNER_PRIVATE_KEY are set correctly in .env`,
        500
      );
    }
  }

  /**
   * Add candidate to blockchain and sync with MongoDB
   */
  async addCandidate(name: string): Promise<ICandidate> {
    if (!this.ownerAccount) {
      throw new AppError("Owner private key not configured", 500);
    }

    try {
      const method = this.contract.methods.addCandidate(name);
      const gas = await method.estimateGas({ from: this.ownerAccount.address });

      const receipt = await method.send({
        from: this.ownerAccount.address,
        gas: gas.toString(),
      });

      // Get the candidate index from events or by querying
      const candidateCount = await this.contract.methods
        .getCandidateCount()
        .call();
      const candidateIndex = Number(candidateCount) - 1;

      // Sync with MongoDB
      const candidate = await Candidate.findOneAndUpdate(
        { candidateIndex },
        {
          name: name.trim(),
          candidateIndex,
          voteCount: 0,
        },
        { upsert: true, new: true }
      );

      return candidate;
    } catch (error: any) {
      const errorMsg = error.message || String(error);
      if (errorMsg.includes("Only owner")) {
        throw new AppError("Only owner can perform this action", 403);
      }
      throw new AppError(`Failed to add candidate: ${errorMsg}`, 500);
    }
  }

  /**
   * Get all candidates from blockchain and sync with MongoDB
   */
  async getCandidates(): Promise<CandidateData[]> {
    try {
      const result = await this.contract.methods.getCandidates().call();

      // Web3.js v4 returns arrays - handle both array and single result
      let candidates: any[] = [];

      if (Array.isArray(result)) {
        candidates = result;
      } else if (
        result !== null &&
        result !== undefined &&
        typeof result === "object"
      ) {
        const values = Object.values(result);
        candidates = values.filter(
          (item: any) =>
            item !== null && item !== undefined && typeof item === "object"
        ) as any[];
      }

      const candidateData = candidates
        .map((candidate: any, index: number) => {
          if (
            candidate !== null &&
            candidate !== undefined &&
            typeof candidate === "object"
          ) {
            return {
              name: candidate.name || candidate[0] || "",
              voteCount: (
                candidate.voteCount ||
                candidate[1] ||
                "0"
              ).toString(),
              index,
            };
          }
          return null;
        })
        .filter(
          (c): c is { name: string; voteCount: string; index: number } =>
            c !== null && c.name !== ""
        );

      // Sync with MongoDB
      for (const candidate of candidateData) {
        await Candidate.findOneAndUpdate(
          { candidateIndex: candidate.index },
          {
            name: candidate.name,
            voteCount: parseInt(candidate.voteCount, 10),
            candidateIndex: candidate.index,
          },
          { upsert: true }
        );
      }

      // Return from MongoDB for consistency
      const dbCandidates = await Candidate.find().sort({ candidateIndex: 1 });
      return dbCandidates.map((c) => ({
        name: c.name,
        voteCount: c.voteCount.toString(),
      }));
    } catch (error: any) {
      throw new AppError(
        `Failed to get candidates: ${error.message || String(error)}`,
        500
      );
    }
  }

  /**
   * Cast a vote on blockchain and sync with MongoDB
   */
  async vote(candidateIndex: number, voterAddress: string): Promise<IVote> {
    try {
      // Check if already voted in MongoDB
      const existingVote = await Vote.findOne({
        voterAddress: voterAddress.toLowerCase(),
      });

      if (existingVote) {
        throw new AppError("You have already voted", 400);
      }

      // Check if already voted on blockchain
      const hasVotedOnChain = await this.hasVoted(voterAddress);
      if (hasVotedOnChain) {
        throw new AppError("You have already voted", 400);
      }

      // Verify candidate exists
      const candidates = await this.getCandidates();
      if (candidateIndex < 0 || candidateIndex >= candidates.length) {
        throw new AppError(
          `Invalid candidate index. Available candidates: 0-${
            candidates.length - 1
          }`,
          400
        );
      }

      // Get the account for the voter from Hardhat node
      const accounts = await this.web3.eth.getAccounts();
      const normalizedVoterAddress = voterAddress.toLowerCase();
      const voterAccount = accounts.find(
        (acc) => acc.toLowerCase() === normalizedVoterAddress
      );

      if (!voterAccount) {
        throw new AppError(
          "Voter address not found in available accounts. Make sure the Hardhat node is running and the address is one of the test accounts.",
          400
        );
      }

      const method = this.contract.methods.vote(candidateIndex);

      // Estimate gas with better error handling
      let gas;
      try {
        gas = await method.estimateGas({ from: voterAccount });
      } catch (gasError: any) {
        const errorMsg = gasError.message || String(gasError);
        if (
          errorMsg.includes("already voted") ||
          errorMsg.includes("You have already voted")
        ) {
          throw new AppError("You have already voted on the blockchain", 400);
        }
        if (
          errorMsg.includes("Invalid candidate index") ||
          errorMsg.includes("out of bounds")
        ) {
          throw new AppError(`Invalid candidate index: ${candidateIndex}`, 400);
        }
        throw new AppError(`Transaction will fail: ${errorMsg}`, 400);
      }

      // Send transaction with better error handling
      let receipt;
      try {
        receipt = await method.send({
          from: voterAccount,
          gas: gas.toString(),
        });
      } catch (sendError: any) {
        const errorMsg = sendError.message || String(sendError);
        console.error("Transaction send error:", errorMsg);
        if (
          errorMsg.includes("already voted") ||
          errorMsg.includes("You have already voted")
        ) {
          throw new AppError("You have already voted", 400);
        }
        if (errorMsg.includes("Invalid candidate index")) {
          throw new AppError(`Invalid candidate index: ${candidateIndex}`, 400);
        }
        if (errorMsg.includes("Internal error")) {
          throw new AppError(
            `Blockchain internal error. This might mean: 1) You already voted, 2) Invalid candidate index, or 3) Contract error. Please check the candidate index and your vote status.`,
            500
          );
        }
        throw new AppError(`Transaction failed: ${errorMsg}`, 500);
      }

      // Sync with MongoDB
      // Convert BigInt to Number for MongoDB (Web3.js v4 returns BigInt)
      const blockNumber = receipt.blockNumber
        ? Number(receipt.blockNumber.toString())
        : undefined;

      const vote = await Vote.create({
        voterAddress: normalizedVoterAddress,
        candidateIndex,
        transactionHash: receipt.transactionHash,
        blockNumber,
      });

      // Update candidate vote count in MongoDB
      await Candidate.findOneAndUpdate(
        { candidateIndex },
        { $inc: { voteCount: 1 } }
      );

      return vote;
    } catch (error: any) {
      if (error instanceof AppError) {
        throw error;
      }
      const errorMsg = error.message || String(error);
      if (
        errorMsg.includes("already voted") ||
        errorMsg.includes("You have already voted")
      ) {
        throw new AppError("You have already voted", 400);
      }
      if (errorMsg.includes("Invalid candidate index")) {
        throw new AppError("Invalid candidate index", 400);
      }
      throw new AppError(`Failed to cast vote: ${errorMsg}`, 500);
    }
  }

  /**
   * Get winner from blockchain
   */
  async getWinner(): Promise<string> {
    try {
      const result = await this.contract.methods.getWinner().call();
      return String(result);
    } catch (error: any) {
      throw new AppError(
        `Failed to get winner: ${error.message || String(error)}`,
        500
      );
    }
  }

  /**
   * Check if address has voted (from MongoDB for faster lookup)
   */
  async hasVoted(address: string): Promise<boolean> {
    try {
      const vote = await Vote.findOne({
        voterAddress: address.toLowerCase(),
      });
      return !!vote;
    } catch (error: any) {
      // Fallback to blockchain if MongoDB fails
      try {
        const result = await this.contract.methods.hasVoted(address).call();
        return Boolean(result);
      } catch {
        throw new AppError(
          `Failed to check voting status: ${error.message || String(error)}`,
          500
        );
      }
    }
  }

  /**
   * Sync MongoDB with blockchain (useful for recovery)
   */
  async syncWithBlockchain(): Promise<void> {
    try {
      const candidates = await this.getCandidates();
      console.log(`✅ Synced ${candidates.length} candidates with blockchain`);
    } catch (error: any) {
      throw new AppError(
        `Failed to sync with blockchain: ${error.message || String(error)}`,
        500
      );
    }
  }
}
