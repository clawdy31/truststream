const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('TrustStream', () => {
  let TrustStream, trust, Token, token, owner, addr1, addr2;

  beforeEach(async () => {
    [owner, addr1, addr2] = await ethers.getSigners();

    // Deploy token
    Token = await ethers.getContractFactory('MockERC20');
    token = await Token.deploy('StakeToken', 'STK', ethers.utils.parseEther('1000000'));
    await token.deployed();

    // Deploy TrustStream
    TrustStream = await ethers.getContractFactory('TrustStream');
    trust = await TrustStream.deploy(token.address, ethers.utils.parseEther('10'));
    await trust.deployed();
  });

  it('Should register content', async () => {
    const hash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes('Test content'));
    await trust.registerContent(hash, 'ipfs://QmTest');
    
    const content = await trust.contents(1);
    expect(content.exists).to.be.true;
    expect(content.creator).to.equal(owner.address);
    expect(content.score).to.equal(0);
  });

  it('Should allow staking', async () => {
    await token.approve(trust.address, ethers.utils.parseEther('100'));
    await trust.stake(ethers.utils.parseEther('50'));
    
    const stake = await trust.stakes(owner.address);
    expect(stake.amount).to.equal(ethers.utils.parseEther('50'));
  });

  it('Should allow voting with stake', async () => {
    // Setup: stake
    await token.transfer(addr1.address, ethers.utils.parseEther('100'));
    await token.connect(addr1).approve(trust.address, ethers.utils.parseEther('100'));
    await trust.connect(addr1).stake(ethers.utils.parseEther('50'));

    // Register content
    const hash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes('Test'));
    await trust.registerContent(hash, 'ipfs://QmTest');

    // Vote
    await trust.connect(addr1).vote(1, true);
    
    const content = await trust.contents(1);
    expect(content.score).to.equal(ethers.utils.parseEther('50'));
  });

  it('Should prevent voting without stake', async () => {
    const hash = ethers.utils.keccak256(ethers.utils.toUtf8Bytes('Test'));
    await trust.registerContent(hash, 'ipfs://QmTest');
    
    await expect(trust.connect(addr2).vote(1, true))
      .to.be.revertedWith('not enough stake');
  });
});
