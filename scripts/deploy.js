async function main() {
  const [deployer] = await ethers.getSigners();
  console.log('Deploying with:', deployer.address);

  // Deploy MockERC20
  const Token = await ethers.getContractFactory('MockERC20');
  const token = await Token.deploy('StakeToken', 'STK');
  await token.deployed();
  console.log('MockERC20 at:', token.address);

  // Deploy TrustStream
  // minStake: 10 tokens, protocolFee: 2%
  const Trust = await ethers.getContractFactory('TrustStream');
  const trust = await Trust.deploy(token.address, ethers.utils.parseEther('10'), 200);
  await trust.deployed();
  console.log('TrustStream at:', trust.address);

  console.log('\nDeploy complete!');
  console.log('Next steps:');
  console.log('1. Mint tokens to verifiers: await token.mint(address, amount)');
  console.log('2. Verifiers stake: await trust.stake(amount)');
  console.log('3. Register content: await trust.registerContent(contentHash, ipfsUri)');
  console.log('4. Vote: await trust.vote(contentId, isAuthentic)');
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
