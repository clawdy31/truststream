# TrustStream

Content provenance and verification dApp on Base with staking, voting, and slashing.

## Features

- **Content Registration**: Register content hashes on-chain
- **Staked Voting**: Stake tokens to vote on authenticity
- **Double-Vote Protection**: One vote per content per user
- **Time-Locked Unstaking**: 7-day delay before withdrawal
- **Slashing**: Owner can penalize malicious behavior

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
| `npm test` | Run full test suite |
| `npx hardhat compile` | Compile Solidity contracts |
| `npx hardhat run scripts/deploy.js` | Deploy to network |

## Deploy to Base Sepolia

```bash
# Set PRIVATE_KEY in .env
export PRIVATE_KEY=0x...

# Deploy
npx hardhat run scripts/deploy.js --network baseSepolia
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
├── hardhat.config.js
└── package.json
```

## Test Coverage

- Content registration
- Staking functionality
- Double-vote prevention
- Time-locked unstaking
- Slashing mechanism
- Admin functions

## License

MIT
