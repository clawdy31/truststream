# TrustStream

Content provenance and verification dApp on Base with staking, voting, and slashing.

## Features

- **Content Registration**: Register content hashes on-chain
- **Staked Voting**: Stake tokens to vote on authenticity
- **Double-Vote Protection**: One vote per content per user
- **Time-Locked Unstaking**: 7-day delay before withdrawal
- **Slashing**: Owner can penalize malicious behavior
- **The Graph Subgraph**: Instant queries, leaderboards, reputation dashboards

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

## The Graph Subgraph

```bash
cd subgraph

# Install dependencies
npm install

# Generate code
npm run codegen

# Build
npm run build

# Deploy (after contract deployment)
npm run deploy -- --network base-sepolia
```

## Deploy to Base Sepolia

```bash
# Set PRIVATE_KEY in .env
export PRIVATE_KEY=0x...

# Deploy contracts
npx hardhat run scripts/deploy.js --network baseSepolia

# Update subgraph.yaml with contract address
# Deploy subgraph
cd subgraph
npm run deploy
```

## GraphQL Queries

### Get top content by score
```graphql
{
  contents(orderBy: score, orderDirection: desc) {
    id
    creator
    score
  }
}
```

### Get recent votes
```graphql
{
  votes(first: 20, orderBy: timestamp, orderDirection: desc) {
    voter
    authentic
    weight
    content { id }
  }
}
```

### Get staker info
```graphql
{
  stakes(first: 10, orderBy: amount, orderDirection: desc) {
    user
    amount
  }
}
```

## Commands

| Command | Description |
|---------|-------------|
| `npm test` | Run full test suite |
| `npx hardhat compile` | Compile Solidity contracts |
| `npx hardhat run scripts/deploy.js` | Deploy contracts |
| `cd subgraph && npm run codegen` | Generate subgraph types |
| `cd subgraph && npm run build` | Build subgraph |
| `cd subgraph && npm run deploy` | Deploy subgraph |

## Project Structure

```
truststream/
├── contracts/
│   ├── TrustStream.sol    # Core contract with slashing + timelock
│   └── MockERC20.sol     # Test token
├── scripts/
│   └── deploy.js         # Deployment script
├── test/
│   └── TrustStream.test.js  # Full test suite
├── subgraph/
│   ├── src/mapping.ts      # Event handlers
│   ├── schema.graphql      # GraphQL entities
│   ├── subgraph.yaml       # Subgraph config
│   ├── package.json
│   └── tsconfig.json
├── hardhat.config.js
└── package.json
```

## Contract Functions

### Staking
- `stake(amount)` - Stake tokens
- `requestWithdrawal(amount)` - Request unstaking (triggers 7-day timelock)
- `completeWithdrawal()` - Withdraw after timelock

### Voting
- `vote(contentId, authentic)` - Vote on content authenticity
- `hasUserVoted(contentId, user)` - Check if user voted

### Admin
- `slash(user, amount, reason)` - Penalize malicious actor
- `setMinStake(amount)` - Update minimum stake
- `setUnstakingDelay(seconds)` - Update unstaking delay

## Test Coverage

- Content registration
- Staking functionality
- Double-vote prevention
- Time-locked unstaking
- Slashing mechanism
- Admin functions

## License

MIT
