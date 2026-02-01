import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';

const TRUST_ADDRESS = ''; // Set after deployment
const TRUST_ABI = [
  "function registerContent(bytes32 contentHash, string calldata ipfsUri) returns (uint256)",
  "function stake(uint256 amount)",
  "function vote(uint256 contentId, bool isAuthentic)",
  "function contents(uint256 id) view returns (uint256 id, address creator, bytes32 contentHash, string ipfsUri, uint256 timestamp, int256 score, bool exists)",
  "function getContentVotes(uint256 contentId) view returns (tuple(uint256 id, uint256 contentId, address voter, bool isAuthentic, uint256 weight, uint256 timestamp)[])",
  "function stakes(address) view returns (uint256 amount, uint256 since)"
];

const TOKEN_ABI = [
  "function approve(address spender, uint256 amount) returns (bool)",
  "function balanceOf(address account) view returns (uint256)",
  "function transfer(address to, uint256 amount) returns (bool)"
];

export default function App() {
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [address, setAddress] = useState('');
  const [contract, setContract] = useState(null);
  const [token, setToken] = useState(null);
  const [contentHash, setContentHash] = useState('');
  const [contentId, setContentId] = useState('1');
  const [content, setContent] = useState(null);
  const [votes, setVotes] = useState([]);
  const [staked, setStaked] = useState('0');
  const [stakeAmount, setStakeAmount] = useState('');
  const [status, setStatus] = useState('');

  async function connect() {
    if (!window.ethereum) {
      setStatus('No wallet found!', 'error');
      return;
    }
    const p = new ethers.BrowserProvider(window.ethereum);
    await p.send('eth_requestAccounts', []);
    const s = await p.getSigner();
    setProvider(p);
    setSigner(s);
    setAddress(await s.getAddress());
    
    // Set contracts (update addresses after deployment)
    const c = new ethers.Contract(TRUST_ADDRESS, TRUST_ABI, s);
    const t = new ethers.Contract(TRUST_ADDRESS, TOKEN_ABI, s); // Assuming same address for demo
    setContract(c);
    setToken(t);
    
    setStatus('Connected!', 'success');
    await getStakeInfo();
  }

  async function getStakeInfo() {
    if (!contract || !address) return;
    const info = await contract.stakes(address);
    setStaked(ethers.formatEther(info.amount));
  }

  async function register() {
    if (!contract) return;
    try {
      const hash = ethers.keccak256(ethers.toUtf8Bytes(contentHash));
      const tx = await contract.registerContent(hash, 'ipfs://QmDemo');
      await tx.wait();
      setStatus('Content registered!', 'success');
      setContentHash('');
    } catch (e) {
      setStatus('Error: ' + e.message, 'error');
    }
  }

  async function stake() {
    if (!token || !contract || !stakeAmount) return;
    try {
      setStatus('Staking...', 'info');
      await token.approve(TRUST_ADDRESS, ethers.parseEther(stakeAmount));
      await contract.stake(ethers.parseEther(stakeAmount));
      setStatus('Staked!', 'success');
      await getStakeInfo();
    } catch (e) {
      setStatus('Error: ' + e.message, 'error');
    }
  }

  async function vote(authentic) {
    if (!contract) return;
    try {
      setStatus('Voting...', 'info');
      await contract.vote(parseInt(contentId), authentic);
      setStatus('Voted!', 'success');
      await fetchContent();
    } catch (e) {
      setStatus('Error: ' + e.message, 'error');
    }
  }

  async function fetchContent() {
    if (!contract) return;
    try {
      const c = await contract.contents(parseInt(contentId));
      const v = await contract.getContentVotes(parseInt(contentId));
      setContent(c);
      setVotes(v);
    } catch (e) {
      console.error(e);
    }
  }

  useEffect(() => {
    if (contract && contentId) fetchContent();
  }, [contract, contentId]);

  return (
    <div className="app">
      <header>
        <h1>🔗 TrustStream</h1>
        <p>Content Provenance & Verification</p>
        {!address ? (
          <button onClick={connect}>Connect Wallet</button>
        ) : (
          <span className="badge">{address.slice(0,6)}...{address.slice(-4)}</span>
        )}
      </header>

      {status && <div className={`status ${status.includes('Error') ? 'error' : status.includes('Success') ? 'success' : 'info'}>{status}</div>}

      <main>
        <section>
          <h2>Register Content</h2>
          <input
            value={contentHash}
            onChange={(e) => setContentHash(e.target.value)}
            placeholder="Enter content text (we'll hash it)"
          />
          <button onClick={register}>Register Content</button>
        </section>

        <section>
          <h2>Verify Content</h2>
          <input
            value={contentId}
            onChange={(e) => setContentId(e.target.value)}
            placeholder="Content ID"
            type="number"
          />
          <button onClick={fetchContent}>Fetch</button>
          
          {content && (
            <div className="card">
              <p><strong>Creator:</strong> {content.creator}</p>
              <p><strong>Score:</strong> {content.score?.toString()}</p>
              <p><strong>Hash:</strong> {content.contentHash?.slice(0, 20)}...</p>
              <div className="actions">
                <button onClick={() => vote(true)}>✅ Vote Authentic</button>
                <button onClick={() => vote(false)}>❌ Vote Fake</button>
              </div>
            </div>
          )}
        </section>

        <section>
          <h2>Your Stake</h2>
          <p>Staked: {staked} tokens</p>
          <input
            value={stakeAmount}
            onChange={(e) => setStakeAmount(e.target.value)}
            placeholder="Amount to stake"
            type="number"
          />
          <button onClick={stake}>Stake Tokens</button>
        </section>
      </main>
    </div>
  );
}
