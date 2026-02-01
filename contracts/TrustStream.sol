// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

contract TrustStream is Ownable, ReentrancyGuard {
    IERC20 public stakeToken;
    uint256 public minStake;
    uint256 public unstakingDelay; // Time before unstaking completes
    uint256 private contentCounter;

    struct Content {
        uint256 id;
        address creator;
        bytes32 contentHash;
        string ipfsUri;
        int256 score;
        bool exists;
    }

    struct StakeInfo {
        uint256 amount;
        uint256 lastActionTime; // Track for time-based incentives
    }

    struct WithdrawalRequest {
        uint256 amount;
        uint256 unlockTime;
    }

    mapping(uint256 => Content) public contents;
    mapping(address => StakeInfo) public stakes;
    mapping(address => WithdrawalRequest) public pendingWithdrawals;
    mapping(uint256 => mapping(address => bool)) public hasVoted; // Prevent double voting

    event ContentRegistered(uint256 id, address creator);
    event Staked(address user, uint256 amount);
    event WithdrawalRequested(address user, uint256 amount, uint256 unlockTime);
    event Withdrawn(address user, uint256 amount);
    event Slashed(address user, uint256 amount, string reason);
    event Voted(uint256 contentId, address voter, bool authentic, uint256 weight);

    constructor(
        IERC20 _stakeToken,
        uint256 _minStake,
        uint256 _unstakingDelay
    ) {
        stakeToken = _stakeToken;
        minStake = _minStake;
        unstakingDelay = _unstakingDelay; // e.g., 7 days = 604800 seconds
        contentCounter = 1;
    }

    function registerContent(bytes32 hash, string calldata uri) external {
        contents[contentCounter] = Content({
            id: contentCounter,
            creator: msg.sender,
            contentHash: hash,
            ipfsUri: uri,
            score: 0,
            exists: true
        });
        emit ContentRegistered(contentCounter, msg.sender);
        contentCounter++;
    }

    function stake(uint256 amount) external nonReentrant {
        require(amount > 0, "invalid amount");
        stakeToken.transferFrom(msg.sender, address(this), amount);
        stakes[msg.sender].amount += amount;
        stakes[msg.sender].lastActionTime = block.timestamp;
        emit Staked(msg.sender, amount);
    }

    function vote(uint256 contentId, bool authentic) external nonReentrant {
        require(contents[contentId].exists, "content not found");
        require(!hasVoted[contentId][msg.sender], "already voted"); // Prevent double voting
        
        uint256 weight = stakes[msg.sender].amount;
        require(weight >= minStake, "not enough stake");

        // Mark as voted
        hasVoted[contentId][msg.sender] = true;
        stakes[msg.sender].lastActionTime = block.timestamp;

        // Update score
        if (authentic) {
            contents[contentId].score += int256(weight);
        } else {
            contents[contentId].score -= int256(weight);
        }
        emit Voted(contentId, msg.sender, authentic, weight);
    }

    // Time-locked unstaking
    function requestWithdrawal(uint256 amount) external {
        require(amount > 0, "invalid amount");
        require(stakes[msg.sender].amount >= amount, "insufficient stake");
        
        // Check if already has pending withdrawal
        if (pendingWithdrawals[msg.sender].amount > 0) {
            require(block.timestamp >= pendingWithdrawals[msg.sender].unlockTime, "withdrawal pending");
        }

        stakes[msg.sender].amount -= amount;
        pendingWithdrawals[msg.sender] = WithdrawalRequest({
            amount: amount,
            unlockTime: block.timestamp + unstakingDelay
        });

        emit WithdrawalRequested(msg.sender, amount, block.timestamp + unstakingDelay);
    }

    function completeWithdrawal() external nonReentrant {
        WithdrawalRequest memory request = pendingWithdrawals[msg.sender];
        require(request.amount > 0, "no pending withdrawal");
        require(block.timestamp >= request.unlockTime, "timelock not expired");
        
        uint256 amount = request.amount;
        delete pendingWithdrawals[msg.sender];
        require(stakeToken.transfer(msg.sender, amount), "transfer failed");
        
        emit Withdrawn(msg.sender, amount);
    }

    // Slash function for malicious behavior (only owner)
    function slash(address user, uint256 amount, string calldata reason) external onlyOwner {
        require(stakes[user].amount >= amount, "insufficient stake");
        stakes[user].amount -= amount;
        // Slashed tokens are burned (sent to zero address)
        require(stakeToken.transfer(address(0x000000000000000000000000000000000000dEaD), amount), "slash failed");
        emit Slashed(user, amount, reason);
    }

    // Admin functions
    function setMinStake(uint256 newMin) external onlyOwner {
        minStake = newMin;
    }

    function setUnstakingDelay(uint256 newDelay) external onlyOwner {
        unstakingDelay = newDelay;
    }

    // View functions
    function getPendingWithdrawal(address user) external view returns (uint256 amount, uint256 unlockTime) {
        return (pendingWithdrawals[user].amount, pendingWithdrawals[user].unlockTime);
    }

    function hasUserVoted(uint256 contentId, address user) external view returns (bool) {
        return hasVoted[contentId][user];
    }
}
