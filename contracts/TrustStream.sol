// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

contract TrustStream is Ownable, ReentrancyGuard {
    IERC20 public stakeToken;
    uint256 public minStake;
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
    }

    mapping(uint256 => Content) public contents;
    mapping(address => StakeInfo) public stakes;

    event ContentRegistered(uint256 id, address creator);
    event Staked(address user, uint256 amount);
    event Voted(uint256 contentId, address voter, bool authentic, uint256 weight);

    constructor(IERC20 _stakeToken, uint256 _minStake) {
        stakeToken = _stakeToken;
        minStake = _minStake;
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
        emit Staked(msg.sender, amount);
    }

    function vote(uint256 contentId, bool authentic) external nonReentrant {
        require(contents[contentId].exists, "content not found");
        uint256 weight = stakes[msg.sender].amount;
        require(weight >= minStake, "not enough stake");
        
        if (authentic) {
            contents[contentId].score += int256(weight);
        } else {
            contents[contentId].score -= int256(weight);
        }
        emit Voted(contentId, msg.sender, authentic, weight);
    }
}
