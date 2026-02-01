const hre = require('hardhat');

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log('Deploying with:', deployer.address);

  // Deploy MockERC20
  const Token = await hre.ethers.getContractFactory('MockERC20');
  const token = await Token.deploy('StakeToken', 'STK', hre.ethers.utils.parseEther('1000000'));
  await token.deployed();
  console.log('MockERC20 at:', token.address);

  // Deploy TrustStream
  const Trust = await hre.ethers.getContractFactory('TrustStream');
  const trust = await Trust.deploy(token.address, hre.ethers.utils.parseEther('10'));
  await trust.deployed();
  console.log('TrustStream at:', trust.address);

  console.log('\n✅ Deploy complete!');
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
