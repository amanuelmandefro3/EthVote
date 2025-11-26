import { body, validationResult, ValidationChain } from "express-validator";
import { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError.js";

// Validation result handler
export const validate = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map((err) => err.msg);
    throw new AppError(errorMessages.join(", "), 400);
  }
  next();
};

// Candidate validation rules
export const validateCandidate: ValidationChain[] = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Candidate name is required")
    .isLength({ min: 1, max: 100 })
    .withMessage("Candidate name must be between 1 and 100 characters")
    .matches(/^[a-zA-Z0-9\s\-_]+$/)
    .withMessage("Candidate name contains invalid characters"),
];

// Vote validation rules
export const validateVote: ValidationChain[] = [
  body("candidateIndex")
    .notEmpty()
    .withMessage("Candidate index is required")
    .isInt({ min: 0 })
    .withMessage("Candidate index must be a non-negative integer")
    .toInt(),
  body("accountAddress")
    .notEmpty()
    .withMessage("Account address is required")
    .matches(/^0x[a-fA-F0-9]{40}$/i)
    .withMessage("Invalid Ethereum address format"),
];
