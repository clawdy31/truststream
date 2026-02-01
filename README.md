# TrustStream

Content provenance and crowd-sourced verification dApp on Base.

## Overview

TrustStream allows:
- **Content Registration**: Register content hashes on-chain
- **Staked Verification**: Verifiers stake tokens to vote on authenticity
- **Reputation Scoring**: Voting updates content scores based on stake weight

## Project Structure

```
truststream/
├── contracts/
│   ├── TrustStream.sol      # Main contract
│   └── MockERC20.sol       # Test token
├── scripts/
│   ├── deploy.js          # Deploy contracts
│   └── interact.js       # Demo interaction
├── frontend/
│   ├── src/
│   │   ├── App.jsx       # React frontend
│   │   └── index.css
│   └── package.json
├── hardhat.config.js
└── README.md
```

## Quick Start

### 1. Install dependencies
```bash
npm install
cd frontend && npm install
```

### 2. Deploy contracts
```bash
npx hardhat run scripts/deploy.js
```

### 3. Run frontend
```bash
cd frontend && npm run dev
```

### 4. Interact
```bash
npx hardhat run scripts/interact.js
```

## Contract Functions

- `registerContent(bytes32 hash, string ipfsUri)` - Register content
- `stake(amount)` - Stake tokens to verify
- `vote(contentId, isAuthentic)` - Vote on content
- `contents(id)` - View content details
- `stakes(address)` - View stake info

## Next Improvements

- [ ] Timelocks and slashing for stakers
- [ ] TheGraph indexing for queries
- [ ] IPFS/Arweave integration
- [ ] Base paymaster for gas sponsorship
- [ ] Browser extension for verification

## License

MIT
