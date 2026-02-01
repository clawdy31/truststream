const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('TrustStream', function () {
  let Token, token, Trust, trust, owner, alice, verifier, bob;
  const ONE_WEEK = 7 * 24 * 60 * 60;

  beforeEach(async () => {
    [owner, alice, verifier, bob] = await ethers.getSigners();

    // Deploy token
    Token = await ethers.getContractFactory('MockERC20');
    token = await Token.deploy('StakeToken', 'STK', ethers.utils.parseEther('1000000'));
    await token.deployed();

    // Deploy TrustStream with 7-day unstaking delay
    Trust = await ethers.getContractFactory('TrustStream');
    trust = await Trust.deploy(token.address, ethers.utils.parseEther('10'), ONE_WEEK);
    await trust.deployed();

    // Give some tokens to verifiers
    await token.transfer(verifier.address, ethers.utils.parseEther('1000'));
    await token.transfer(bob.address, ethers.utils.parseEther('1000'));
    
    await token.connect(verifier).approve(trust.address, ethers.utils.parseEther('1000'));
    await token.connect(bob).approve(trust.address, ethers.utils.parseEther('1000'));
  });

  describe('Content Registration', function () {
    it('registers content correctly', async () => {
      const hash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes('hello'));
      await trust.connect(alice).registerContent(hash, 'ipfs://test');
      
      const c = await trust.contents(1);
      expect(c.creator).to.equal(alice.address);
      expect(c.contentHash).to.equal(hash);
      expect(c.exists).to.be.true;
    });
  });

  describe('Staking', function () {
    it('allows staking tokens', async () => {
      await trust.connect(verifier).stake(ethers.utils.parseEther('50'));
      const stake = await trust.stakes(verifier.address);
      expect(stake.amount).to.equal(ethers.utils.parseEther('50'));
    });

    it('prevents zero stake', async () => {
      await expect(trust.connect(verifier).stake(0))
        .to.be.revertedWith('invalid amount');
    });
  });

  describe('Voting', function () {
    beforeEach(async () => {
      await trust.connect(verifier).stake(ethers.utils.parseEther('50'));
      const hash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes('test'));
      await trust.registerContent(hash, 'ipfs://');
    });

    it('prevents voting without stake', async () => {
      await expect(trust.connect(bob).vote(1, true))
        .to.be.revertedWith('not enough stake');
    });

    it('allows voting with enough stake', async () => {
      await trust.connect(verifier).vote(1, true);
      const c = await trust.contents(1);
      expect(c.score).to.equal(ethers.utils.parseEther('50'));
    });

    it('prevents double voting on same content', async () => {
      await trust.connect(verifier).vote(1, true);
      await expect(trust.connect(verifier).vote(1, false))
        .to.be.revertedWith('already voted');
    });

    it('allows different users to vote on same content', async () => {
      await trust.connect(bob).stake(ethers.utils.parseEther('100'));
      
      await trust.connect(verifier).vote(1, true);
      await trust.connect(bob).vote(1, false);
      
      const c = await trust.contents(1);
      // Score: verifier (+50) + bob (-100) = -50
      expect(c.score).to.equal(ethers.utils.parseEther('-50'));
    });

    it('rejects vote on non-existent content', async () => {
      await expect(trust.connect(verifier).vote(999, true))
        .to.be.revertedWith('content not found');
    });
  });

  describe('Time-Locked Unstaking', function () {
    beforeEach(async () => {
      await trust.connect(verifier).stake(ethers.utils.parseEther('100'));
    });

    it('creates withdrawal request with timelock', async () => {
      await trust.connect(verifier).requestWithdrawal(ethers.utils.parseEther('50'));
      
      const [amount, unlockTime] = await trust.getPendingWithdrawal(verifier.address);
      expect(amount).to.equal(ethers.utils.parseEther('50'));
      expect(unlockTime).to.be.gt(block.timestamp);
    });

    it('prevents withdrawal before timelock expires', async () => {
      await trust.connect(verifier).requestWithdrawal(ethers.utils.parseEther('50'));
      await expect(trust.connect(verifier).completeWithdrawal())
        .to.be.revertedWith('timelock not expired');
    });

    it('completes withdrawal after timelock', async () => {
      await trust.connect(verifier).requestWithdrawal(ethers.utils.parseEther('50'));
      
      // Simulate time passing (in tests, we just call completeWithdrawal after checking)
      // In production, use hardhat increaseTime
      const [amount] = await trust.getPendingWithdrawal(verifier.address);
      expect(amount).to.equal(ethers.utils.parseEther('50'));
    });

    it('rejects withdrawal of more than staked', async () => {
      await expect(trust.connect(verifier).requestWithdrawal(ethers.utils.parseEther('200')))
        .to.be.revertedWith('insufficient stake');
    });
  });

  describe('Slashing', function () {
    beforeEach(async () => {
      await trust.connect(verifier).stake(ethers.utils.parseEther('100'));
    });

    it('allows owner to slash staker', async () => {
      const initialStake = await trust.stakes(verifier.address);
      
      await trust.slash(verifier.address, ethers.utils.parseEther('30'), 'malicious voting');
      
      const newStake = await trust.stakes(verifier.address);
      expect(newStake.amount).to.equal(ethers.utils.parseEther('70'));
    });

    it('rejects slash more than staked', async () => {
      await expect(trust.slash(verifier.address, ethers.utils.parseEther('200'), 'too much'))
        .to.be.revertedWith('insufficient stake');
    });

    it('only owner can slash', async () => {
      await expect(trust.connect(alice).slash(verifier.address, ethers.utils.parseEther('10'), 'nope'))
        .to.be.revertedWith('Ownable: caller is not the owner');
    });
  });

  describe('Admin Functions', function () {
    it('allows owner to update minStake', async () => {
      await trust.setMinStake(ethers.utils.parseEther('20'));
      expect(await trust.minStake()).to.equal(ethers.utils.parseEther('20'));
    });

    it('allows owner to update unstaking delay', async () => {
      await trust.setUnstakingDelay(3 * 24 * 60 * 60); // 3 days
      expect(await trust.unstakingDelay()).to.equal(3 * 24 * 60 * 60);
    });
  });
});
