# EthVote - Decentralized Voting Application

A decentralized voting application built with Solidity smart contracts, Node.js backend using Web3.js, and MongoDB Atlas.

## Features

- ✅ Smart contract with owner access control
- ✅ One vote per voter enforcement
- ✅ MongoDB Atlas integration for data persistence
- ✅ Secure API with rate limiting and input validation
- ✅ Professional modular architecture

## Quick Start

**📖 For complete setup instructions, see [SETUP.md](./SETUP.md)**

### Prerequisites

- Node.js (v18+)
- pnpm
- MongoDB Atlas account

### Steps

1. **Install dependencies:**

   ```bash
   pnpm install
   ```

2. **Setup MongoDB Atlas** (see [SETUP.md](./SETUP.md))

3. **Compile contracts:**

   ```bash
   pnpm run compile
   ```

4. **Start Hardhat node** (Terminal 1):

   ```bash
   pnpm run node
   ```

5. **Deploy contract** (Terminal 2):

   ```bash
   pnpm run deploy
   ```

6. **Create `.env` file:**

   ```bash
   cp .env.example .env
   # Edit .env with your MongoDB Atlas connection string and contract details
   ```

7. **Start API server** (Terminal 3):
   ```bash
   pnpm run server
   ```

## API Endpoints

- `GET /api/v1/health` - Health check
- `GET /api/v1/status` - System status
- `POST /api/v1/candidates` - Add candidate (owner only)
- `GET /api/v1/candidates` - Get all candidates
- `POST /api/v1/vote` - Cast a vote
- `GET /api/v1/winner` - Get winner

## Environment Variables

Copy `.env.example` to `.env` and fill in:

- `MONGO_URI` - MongoDB Atlas connection string
- `CONTRACT_ADDRESS` - Deployed contract address
- `OWNER_PRIVATE_KEY` - Account #0 private key from Hardhat node
- `RPC_URL` - Hardhat node URL (default: http://127.0.0.1:8545)

## Project Structure

```
src/
├── config/        # Configuration (database, app)
├── controllers/   # Route handlers
├── middlewares/   # Security, validation, error handling
├── models/        # MongoDB models
├── routes/        # API routes
├── services/      # Contract service
└── utils/         # Utilities
```

## Documentation

- **[SETUP.md](./SETUP.md)** - Complete step-by-step setup guide with MongoDB Atlas

## License

ISC
