import { ethers } from "ethers";
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";

async function main() {
  console.log("Deploying Voting contract...");

  // Connect to local Hardhat node
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");

  // Get the first account (deployer)
  const accounts = await provider.listAccounts();
  if (accounts.length === 0) {
    throw new Error(
      "No accounts available. Make sure Hardhat node is running."
    );
  }

  const deployerAddress = accounts[0];
  console.log("Deploying from account:", deployerAddress);

  // Get the signer (use index 0 for first account)
  const signer = await provider.getSigner(0);

  // Read the contract artifact
  const artifactPath = join(
    process.cwd(),
    "artifacts/contracts/Voting.sol/Voting.json"
  );
  const artifact = JSON.parse(readFileSync(artifactPath, "utf-8"));

  // Deploy the contract
  const factory = new ethers.ContractFactory(
    artifact.abi,
    artifact.bytecode,
    signer
  );
  const contract = await factory.deploy();

  await contract.waitForDeployment();
  const address = await contract.getAddress();

  console.log("✅ Voting contract deployed to:", address);
  console.log("📝 Owner address:", deployerAddress);

  // Save to .env file
  const envPath = join(process.cwd(), ".env");
  let envContent = "";

  try {
    envContent = readFileSync(envPath, "utf-8");
  } catch {
    // .env doesn't exist, create it
  }

  // Update or add CONTRACT_ADDRESS
  if (envContent.includes("CONTRACT_ADDRESS=")) {
    envContent = envContent.replace(
      /CONTRACT_ADDRESS=.*/,
      `CONTRACT_ADDRESS=${address}`
    );
  } else {
    envContent += `\nCONTRACT_ADDRESS=${address}\n`;
  }

  // Update or add OWNER_PRIVATE_KEY (we'll need to get it from Hardhat)
  // For Hardhat, accounts are deterministic, but we can't easily get private keys
  // Users will need to set this manually or use Hardhat's account system
  if (!envContent.includes("OWNER_PRIVATE_KEY=")) {
    envContent += `OWNER_PRIVATE_KEY=\n`;
  }

  if (!envContent.includes("RPC_URL=")) {
    envContent += `RPC_URL=http://127.0.0.1:8545\n`;
  }

  if (!envContent.includes("PORT=")) {
    envContent += `PORT=3000\n`;
  }

  writeFileSync(envPath, envContent);
  console.log("✅ Configuration saved to .env file");

  console.log("\n📋 Next steps:");
  console.log(
    "1. Set OWNER_PRIVATE_KEY in .env (use one of Hardhat's test account private keys)"
  );
  console.log("2. Start the API server: pnpm run server");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
