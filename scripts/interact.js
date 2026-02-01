const { ethers } = require('hardhat');

async function main() {
  const [alice, verifier] = await ethers.getSigners();
  
  // Get contract factories
  const Token = await ethers.getContractFactory('MockERC20');
  const Trust = await ethers.getContractFactory('TrustStream');

  // Deploy contracts
  console.log('Deploying contracts...');
  const token = await Token.deploy('StakeToken', 'STK');
  await token.deployed();
  console.log('MockERC20 at:', token.address);

  const trust = await Trust.deploy(token.address, ethers.utils.parseEther('1'), 100);
  await trust.deployed();
  console.log('TrustStream at:', trust.address);

  // Mint tokens to verifier
  console.log('\nMinting tokens to verifier...');
  await token.mint(verifier.address, ethers.utils.parseEther('1000'));
  console.log('Verifier balance:', (await token.balanceOf(verifier.address)).toString());

  // Approve and stake
  console.log('\nVerifier staking...');
  await token.connect(verifier).approve(trust.address, ethers.utils.parseEther('1000'));
  await trust.connect(verifier).stake(ethers.utils.parseEther('100'));
  console.log('Verifier staked:', (await trust.stakes(verifier.address)).amount.toString());

  // Alice registers content
  console.log('\nAlice registering content...');
  const content = ethers.utils.keccak256(ethers.utils.toUtf8Bytes('This is a test article'));
  const tx = await trust.connect(alice).registerContent(content, 'ipfs://QmTest123');
  await tx.wait();
  console.log('Content registered!');

  // Verifier votes
  console.log('\nVerifier voting...');
  await trust.connect(verifier).vote(1, true);
  
  // Check content score
  const c = await trust.contents(1);
  console.log('Content score:', c.score.toString());
  console.log('Content creator:', c.creator);

  console.log('\n✅ Demo complete!');
}

main()
  .then(() => process.exit(0))
  .catch(console.error);
