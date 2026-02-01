# TrustStream

Content provenance and verification dApp on Base.

## Quick Start

```bash
# Install dependencies
npm install

# Run tests
npm test

# Compile contracts
npm run compile

# Deploy to local hardhat
npm run deploy
```

## Commands

| Command | Description |
|---------|-------------|
| `npm test` | Run test suite |
| `npx hardhat compile` | Compile Solidity contracts |
| `npx hardhat run scripts/deploy.js` | Deploy to network |

## Deploy to Base Sepolia

```bash
# Set PRIVATE_KEY in .env
export PRIVATE_KEY=0x...

# Deploy
npx hardhat run scripts/deploy.js --network baseSepolia
```

## Project Structure

```
truststream/
├── contracts/
│   ├── TrustStream.sol    # Core verification contract
│   └── MockERC20.sol     # Test token
├── scripts/
│   └── deploy.js         # Deployment script
├── test/
│   └── TrustStream.test.js
├── hardhat.config.js
└── package.json
```

## Contracts

- **TrustStream**: Register content hashes, stake tokens, vote on authenticity
- **MockERC20**: Test token with mintable supply

## License

MIT
