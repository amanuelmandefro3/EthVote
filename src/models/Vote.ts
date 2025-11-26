import mongoose, { Schema, Document } from "mongoose";

export interface IVote extends Document {
  voterAddress: string;
  candidateIndex: number;
  transactionHash?: string;
  blockNumber?: number;
  createdAt: Date;
}

const voteSchema = new Schema<IVote>(
  {
    voterAddress: {
      type: String,
      required: [true, "Voter address is required"],
      lowercase: true,
      trim: true,
      match: [/^0x[a-fA-F0-9]{40}$/, "Invalid Ethereum address format"],
    },
    candidateIndex: {
      type: Number,
      required: [true, "Candidate index is required"],
      min: [0, "Candidate index cannot be negative"],
    },
    transactionHash: {
      type: String,
      trim: true,
      match: [/^0x[a-fA-F0-9]{64}$/, "Invalid transaction hash format"],
    },
    blockNumber: {
      type: Number,
      min: [0, "Block number cannot be negative"],
    },
  },
  {
    timestamps: true,
  }
);

// Ensure one vote per address
voteSchema.index({ voterAddress: 1 }, { unique: true });
voteSchema.index({ candidateIndex: 1 });
voteSchema.index({ transactionHash: 1 });

export const Vote = mongoose.model<IVote>("Vote", voteSchema);
