// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title TrustStream
 * @notice Register content hashes and allow staked verifiers to vote on authenticity.
 * Simple economic model: verifiers stake ERC20 tokens to be eligible to vote. Voting updates
 * content scores. Admin can withdraw protocol fees.
 */
contract TrustStream is Ownable, ReentrancyGuard {
    IERC20 public stakeToken;
    uint256 public minStake;
    uint256 public protocolFeeBP;
    uint256 private _contentCounter;
    uint256 private _voteCounter;

    struct Content {
        uint256 id;
        address creator;
        bytes32 contentHash;
        string ipfsUri;
        uint256 timestamp;
        int256 score;
        bool exists;
    }

    struct StakeInfo {
        uint256 amount;
        uint256 since;
    }

    struct Vote {
        uint256 id;
        uint256 contentId;
        address voter;
        bool isAuthentic;
        uint256 weight;
        uint256 timestamp;
    }

    mapping(uint256 => Content) public contents;
    mapping(address => StakeInfo) public stakes;
    mapping(uint256 => Vote[]) public contentVotes;

    event ContentRegistered(uint256 indexed contentId, address indexed creator, bytes32 contentHash, string ipfsUri);
    event Staked(address indexed staker, uint256 amount);
    event Unstaked(address indexed staker, uint256 amount);
    event Voted(uint256 indexed contentId, address indexed voter, bool isAuthentic, uint256 weight);

    constructor(IERC20 _stakeToken, uint256 _minStake, uint256 _protocolFeeBP) {
        stakeToken = _stakeToken;
        minStake = _minStake;
        protocolFeeBP = _protocolFeeBP;
        _contentCounter = 1;
    }

    function registerContent(bytes32 _contentHash, string calldata _ipfsUri) external returns (uint256) {
        uint256 id = _contentCounter++;
        contents[id] = Content({
            id: id,
            creator: msg.sender,
            contentHash: _contentHash,
            ipfsUri: _ipfsUri,
            timestamp: block.timestamp,
            score: 0,
            exists: true
        });
        emit ContentRegistered(id, msg.sender, _contentHash, _ipfsUri);
        return id;
    }

    function stake(uint256 amount) external nonReentrant {
        require(amount > 0, "stake > 0");
        require(stakeToken.transferFrom(msg.sender, address(this), amount), "transfer failed");
        stakes[msg.sender].amount += amount;
        stakes[msg.sender].since = block.timestamp;
        emit Staked(msg.sender, amount);
    }

    function unstake(uint256 amount) external nonReentrant {
        require(amount > 0, ">0");
        require(stakes[msg.sender].amount >= amount, "insufficient stake");
        stakes[msg.sender].amount -= amount;
        require(stakeToken.transfer(msg.sender, amount), "transfer out failed");
        emit Unstaked(msg.sender, amount);
    }

    function vote(uint256 contentId, bool isAuthentic) external nonReentrant {
        require(contents[contentId].exists, "content not found");
        uint256 staked = stakes[msg.sender].amount;
        require(staked >= minStake, "not enough stake");
        uint256 weight = staked;
        
        contentVotes[contentId].push(Vote({
            id: _voteCounter++,
            contentId: contentId,
            voter: msg.sender,
            isAuthentic: isAuthentic,
            weight: weight,
            timestamp: block.timestamp
        }));

        if (isAuthentic) {
            contents[contentId].score += int256(weight);
        } else {
            contents[contentId].score -= int256(weight);
        }
        emit Voted(contentId, msg.sender, isAuthentic, weight);
    }

    function getContentVotes(uint256 contentId) external view returns (Vote[] memory) {
        return contentVotes[contentId];
    }

    function setMinStake(uint256 newMin) external onlyOwner {
        minStake = newMin;
    }

    function setProtocolFeeBP(uint256 bp) external onlyOwner {
        require(bp <= 10000, "bp<=10000");
        protocolFeeBP = bp;
    }

    function adminWithdraw(IERC20 token, uint256 amount, address to) external onlyOwner {
        require(token.transfer(to, amount), "withdraw failed");
    }
}
