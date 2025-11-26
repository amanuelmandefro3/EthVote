import mongoose, { Schema, Document } from "mongoose";

export interface ICandidate extends Document {
  name: string;
  voteCount: number;
  candidateIndex: number; // Index in the smart contract
  createdAt: Date;
  updatedAt: Date;
}

const candidateSchema = new Schema<ICandidate>(
  {
    name: {
      type: String,
      required: [true, "Candidate name is required"],
      trim: true,
      maxlength: [100, "Candidate name cannot exceed 100 characters"],
    },
    voteCount: {
      type: Number,
      required: true,
      default: 0,
      min: [0, "Vote count cannot be negative"],
    },
    candidateIndex: {
      type: Number,
      required: true,
      min: [0, "Candidate index cannot be negative"],
    },
  },
  {
    timestamps: true,
  }
);

// Index for faster queries (unique index for candidateIndex)
candidateSchema.index({ candidateIndex: 1 }, { unique: true });
candidateSchema.index({ voteCount: -1 });

export const Candidate = mongoose.model<ICandidate>(
  "Candidate",
  candidateSchema
);
