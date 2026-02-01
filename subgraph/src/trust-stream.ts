import { log, BigInt } from "@graphprotocol/graph-ts";
import {
  TrustStream,
  ContentRegistered,
  Staked,
  Voted,
  WithdrawalRequested,
  Withdrawn,
  Slashed
} from "../generated/TrustStream/TrustStream";
import { Content, Vote, Staker, Withdrawal, Slash, GlobalStats, Leaderboard } from "../generated/schema";

function getGlobalStats(): GlobalStats {
  let stats = GlobalStats.load("global");
  if (!stats) {
    stats = new GlobalStats("global");
    stats.totalContent = 0;
    stats.totalStakers = 0;
    stats.totalStaked = BigInt.fromI32(0);
    stats.totalVotes = 0;
    stats.totalSlashed = BigInt.fromI32(0);
  }
  return stats;
}

export function handleContentRegistered(event: ContentRegistered): void {
  let contract = TrustStream.bind(event.address);
  let contentId = event.params.id.toString();
  
  let content = new Content(contentId);
  content.creator = event.params.creator;
  content.contentHash = event.params.contentHash;
  content.ipfsUri = event.params.uri; // Use correct event param name
  content.score = BigInt.fromI32(0);
  content.voteCount = 0;
  content.authenticVotes = 0;
  content.fakeVotes = 0;
  content.createdAt = event.block.timestamp;
  
  content.save();
  
  // Update global stats
  let stats = getGlobalStats();
  stats.totalContent += 1;
  stats.save();
  
  log.info("Content registered: {}", [contentId]);
}

export function handleStaked(event: Staked): void {
  let stakerId = event.params.user.toHexString();
  let staker = Staker.load(stakerId);
  
  if (!staker) {
    staker = new Staker(stakerId);
    staker.totalStaked = BigInt.fromI32(0);
    staker.totalVotes = 0;
    staker.authenticVotes = 0;
    staker.fakeVotes = 0;
    staker.totalWeightAuthentic = BigInt.fromI32(0);
    staker.totalWeightFake = BigInt.fromI32(0);
    staker.reputationScore = BigInt.fromI32(0);
    staker.slashCount = 0;
    staker.slashedAmount = BigInt.fromI32(0);
    staker.lastActionTime = event.block.timestamp;
    staker.stakedAt = event.block.timestamp;
    
    let stats = getGlobalStats();
    stats.totalStakers += 1;
    stats.save();
  }
  
  staker.totalStaked = staker.totalStaked.plus(event.params.amount);
  staker.lastActionTime = event.block.timestamp;
  staker.save();
  
  log.info("Staked: {} by {}", [event.params.amount.toString(), stakerId]);
}

export function handleVoted(event: Voted): void {
  let voteId = event.params.contentId.toString() + "-" + event.params.voter.toHexString();
  let contentId = event.params.contentId.toString();
  let voterId = event.params.voter.toHexString();
  
  // Create vote
  let vote = new Vote(voteId);
  vote.content = contentId;
  vote.voter = voterId;
  vote.isAuthentic = event.params.authentic;
  vote.weight = event.params.weight;
  vote.timestamp = event.block.timestamp;
  vote.save();
  
  // Update content
  let content = Content.load(contentId);
  if (content) {
    content.voteCount += 1;
    if (event.params.authentic) {
      content.authenticVotes += 1;
    } else {
      content.fakeVotes += 1;
    }
    content.save();
  }
  
  // Update staker stats
  let staker = Staker.load(voterId);
  if (staker) {
    staker.totalVotes += 1;
    if (event.params.authentic) {
      staker.authenticVotes += 1;
      staker.totalWeightAuthentic = staker.totalWeightAuthentic.plus(event.params.weight);
    } else {
      staker.fakeVotes += 1;
      staker.totalWeightFake = staker.totalWeightFake.plus(event.params.weight);
    }
    staker.reputationScore = staker.totalWeightAuthentic.minus(staker.totalWeightFake);
    staker.save();
  }
  
  // Update global stats
  let stats = getGlobalStats();
  stats.totalVotes += 1;
  stats.save();
  
  log.info("Voted on content {} by {}", [contentId, voterId]);
}

export function handleWithdrawalRequested(event: WithdrawalRequested): void {
  let stakerId = event.params.user.toHexString();
  let withdrawalId = stakerId + "-" + event.params.unlockTime.toString();
  
  let withdrawal = new Withdrawal(withdrawalId);
  withdrawal.staker = stakerId;
  withdrawal.amount = event.params.amount;
  withdrawal.unlockTime = event.params.unlockTime;
  withdrawal.completedAt = null as i32;
  withdrawal.status = "PENDING";
  withdrawal.save();
  
  log.info("Withdrawal requested: {} by {}", [event.params.amount.toString(), stakerId]);
}

export function handleWithdrawn(event: Withdrawn): void {
  let stakerId = event.params.user.toHexString();
  
  // Find and update the pending withdrawal
  // In production, you'd query by staker and status
  let staker = Staker.load(stakerId);
  if (staker) {
    staker.totalStaked = staker.totalStaked.minus(event.params.amount);
    staker.save();
  }
  
  log.info("Withdrawn: {} by {}", [event.params.amount.toString(), stakerId]);
}

export function handleSlashed(event: Slashed): void {
  let stakerId = event.params.user.toHexString();
  
  let staker = Staker.load(stakerId);
  if (staker) {
    staker.slashCount += 1;
    staker.slashedAmount = staker.slashedAmount.plus(event.params.amount);
    staker.totalStaked = staker.totalStaked.minus(event.params.amount);
    staker.save();
  }
  
  // Create slash record
  let slash = new Slash(event.transaction.hash.toHexString() + "-" + event.logIndex.toString());
  slash.staker = stakerId;
  slash.amount = event.params.amount;
  slash.reason = event.params.reason;
  slash.timestamp = event.block.timestamp;
  slash.save();
  
  // Update global stats
  let stats = getGlobalStats();
  stats.totalSlashed = stats.totalSlashed.plus(event.params.amount);
  stats.save();
  
  log.info("Slashed: {} from {} for {}", [event.params.amount.toString(), stakerId, event.params.reason]);
}
