import { BigInt } from '@graphprotocol/graph-ts'
import { ContentRegistered, Staked, Voted } from '../generated/TrustStream/TrustStream'
import { Content, Stake, Vote } from '../generated/schema'

export function handleContentRegistered(event: ContentRegistered): void {
  let content = new Content(event.params.id.toString())
  content.creator = event.params.creator
  content.contentHash = event.transaction.hash
  content.ipfsUri = ''
  content.score = BigInt.fromI32(0)
  content.createdAt = event.block.timestamp
  content.save()
}

export function handleStaked(event: Staked): void {
  let id = event.params.user.toHex()
  let stake = Stake.load(id)
  if (stake == null) {
    stake = new Stake(id)
    stake.user = event.params.user
    stake.amount = BigInt.fromI32(0)
  }
  stake.amount = stake.amount.plus(event.params.amount)
  stake.save()
}

export function handleVoted(event: Voted): void {
  let vote = new Vote(event.transaction.hash.toHex())
  vote.content = event.params.contentId.toString()
  vote.voter = event.params.voter
  vote.authentic = event.params.authentic
  vote.weight = event.params.weight
  vote.timestamp = event.block.timestamp
  vote.save()

  let content = Content.load(event.params.contentId.toString())
  if (content) {
    if (event.params.authentic) {
      content.score = content.score.plus(event.params.weight)
    } else {
      content.score = content.score.minus(event.params.weight)
    }
    content.save()
  }
}
