import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { config, validateConfig } from "./config/app.js";

// Validate configuration on startup
validateConfig();

// Handle uncaught exceptions
process.on("uncaughtException", (err: Error) => {
  console.error("Uncaught Exception:", err.message);
  console.error(err.stack);
  process.exit(1);
});

// Connect to MongoDB
connectDatabase().catch((err) => {
  console.error("Failed to connect to database:", err.message);
  process.exit(1);
});

// Start server
const server = app.listen(config.port, () => {
  console.log(`EthVote API server running on http://localhost:${config.port}`);
  console.log(`Connected to blockchain at ${config.rpcUrl}`);
  console.log(`Contract address: ${config.contractAddress}`);
  console.log("MONGODB CONNECTED");
});

// Handle unhandled promise rejections
process.on("unhandledRejection", (err: Error) => {
  console.error("❌ Unhandled Rejection:", err.message);
  console.error(err.stack);
  server.close(() => {
    process.exit(1);
  });
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("👋 SIGTERM received. Shutting down gracefully...");
  server.close(() => {
    console.log("✅ Process terminated");
    process.exit(0);
  });
});
