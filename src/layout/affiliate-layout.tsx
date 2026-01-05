/* eslint-disable jsx-a11y/alt-text */
/* eslint-disable @next/next/no-img-element */
import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { CopyToClipboard } from "react-copy-to-clipboard";
import axios from "axios";

import usePresale from "@/hooks/usePresale";
import { usePresaleEvm } from "@/hooks/useEvmPresale";
import { useWallet } from "@solana/wallet-adapter-react";
import { useAccount } from "wagmi";
import { useWeb3Modal } from "@web3modal/wagmi/react";

import { CustomWalletButton } from "./WalletMultiButtonDynamic";
import { useSelectChain } from "@/contexts/SelectChainContext";
import { shortenAddress } from "@/utils/solWeb3";

import {
  BNB_USDC_RATE,
  CLAIM_SERBER_BASE_URL,
  ETH_USDC_RATE,
  SOL_USDC_RATE,
  TOKEN_PRICE_DECIMALS,
} from "@/constants/constants";

import SolanaLogo from "../../public/images/solana.png";
import UsdcLogo from "../../public/images/usdc.png";
import UsdtLogo from "../../public/images/usdt.png";
import EthLogo from "../../public/images/eth.png";
import BnbLogo from "../../public/images/bnb.png";
import CopyLogo from "../assets/images/copy.svg";
import CopiedLogo from "../assets/images/copied.svg";

import { CHAINS } from "./buy-layout";

export default function AffiliateLayout() {
  // Hooks and Contexts
  const { selectedChain, setSelectedChain } = useSelectChain();
  const { walletConnected, referralInfo, presaleInfo, referrerClaim } = usePresale();
  const { bscReferrerInfo, ethReferrerInfo, refferClaimOnEvm } = usePresaleEvm();
  const { open } = useWeb3Modal();
  const { publicKey } = useWallet();
  const { address, chainId, isConnected } = useAccount();

  // State Variables
  const [solCopied, setSolCopied] = useState(false);
  const [ethCopied, setEthCopied] = useState(false);
  const [referralCode, setReferralCode] = useState("");
  const [referralAddr, setReferralAddr] = useState({ evm_addr: "", sol_addr: "" });
  const [isClient, setIsClient] = useState(false);

  // Ensure client-side rendering to avoid hydration issues
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Utility Functions
  const onSolCopy = () => {
    if (referralCode === "") {
      toast.error("No referral code");
      return;
    }
    setSolCopied(true);
    setTimeout(() => setSolCopied(false), 3000);
  };

  const onEthCopy = () => {
    setEthCopied(true);
    setTimeout(() => setEthCopied(false), 3000);
  };

  const handleCode = async () => {
    if (!address) {
      toast.error("Invalid EVM address");
      return;
    }
    if (!publicKey?.toBase58()) {
      toast.error("Invalid Solana address");
      return;
    }
    const codeData = {
      user_evm_address: address,
      user_sol_address: publicKey?.toBase58(),
    };

    try {
      const response = await axios.post(`${CLAIM_SERBER_BASE_URL}/api/create_referralcode`, codeData, {
        headers: { "Content-Type": "application/json" },
      });
      if (response.status === 200) {
        setReferralCode(response.data.referralCode);
      }
    } catch (error) {
      console.error("Error creating referral code:", error);
    }
  };

  const fetchReferralCode = async (evm_addr: string, sol_addr: string) => {
    try {
      const response = await axios.get(`${CLAIM_SERBER_BASE_URL}/api/ref_from_addr`, {
        params: { evm_addr, sol_addr },
      });

      const data = response.data?.data;
      if (data) {
        setReferralCode(data.referralCode);
        setReferralAddr({ evm_addr: data.evmAddress, sol_addr: data.solAddress });
      } else {
        setReferralCode("");
        setReferralAddr({ evm_addr: "", sol_addr: "" });
      }
    } catch (error) {
      console.error("Error fetching referral code:", error);
    }
  };

  const handleSwitchNetwork = (newChainIndex: number) => {
    const toChainId = CHAINS[newChainIndex].chainId;

    if (newChainIndex !== 0 && toChainId) {
      open({ view: "Networks" });
    }

    if (selectedChain !== newChainIndex) {
      setSelectedChain(newChainIndex);
    }
  };

  const onRefClaim = async () => {
    await referrerClaim();
  };

  const onRefClaimEvm = async () => {
    if (!chainId) {
      toast.error("Please connect to a wallet first.");
      return;
    }
    await refferClaimOnEvm(chainId);
  };

  // Effects
  useEffect(() => {
    const evmAddress = address || "";
    const solanaAddress = publicKey?.toBase58() || "";

    if (evmAddress || solanaAddress) {
      fetchReferralCode(evmAddress, solanaAddress);
    }
  }, [isConnected, address, publicKey, walletConnected]);

  return (
    <div className="container">
      <section className="info">
        <h2>Affiliate Dashboard</h2>
        <p>Earn instantly with your $MKYL affiliate rewards — withdraw anytime!</p>
        
        <div className="flex justify-between items-center mb-4">
          <span className="text-[16px]">USD Earned</span>
          <button className="tokenButtons selected" style={{ width: "120px" }}>
            10%
          </button>
        </div>
        
        <div className="mb-4">
          <div className="flex justify-between my-2 flex-col sm:flex-row">
            <div className="flex items-center mb-2 sm:mb-0">
              <img
                className="tokenImage"
                src={selectedChain === 0 ? SolanaLogo.src :
                  chainId === 97 ? BnbLogo.src :
                    EthLogo.src
                } />
              <span className="text-sm sm:text-base">
                {selectedChain === 0 ? "Referred | Claimable SOL:" :
                  chainId === 97 ? "Referred | Claimable BNB:" :
                    "Referred | Claimable ETH:"}
              </span>
            </div>
            <span className="text-sm sm:text-base">
              {selectedChain === 0 ? (referralInfo.referredSolAmount / 10 ** 9).toFixed(4) :
                chainId === 97 ? (bscReferrerInfo.native || 0).toFixed(4) :
                  (ethReferrerInfo.native || 0).toFixed(4)
              } ($
              {selectedChain === 0 ? ((referralInfo.referredSolAmount * SOL_USDC_RATE) / 10 ** 9).toFixed(2) :
                chainId === 97 ? ((bscReferrerInfo.native || 0) * BNB_USDC_RATE).toFixed(2) :
                  ((ethReferrerInfo.native || 0) * ETH_USDC_RATE).toFixed(2)
              })
              | {selectedChain === 0 ? ((referralInfo.referredSolAmount - referralInfo.claimedSolAmount) / 10 ** 9).toFixed(4) :
                chainId === 97 ? ((bscReferrerInfo.native || 0)).toFixed(4) :
                  ((ethReferrerInfo.native || 0)).toFixed(4)
              } ($
              {selectedChain === 0 ? (((referralInfo.referredSolAmount - referralInfo.claimedSolAmount) * SOL_USDC_RATE) / 10 ** 9).toFixed(2) :
                chainId === 97 ? ((bscReferrerInfo.native || 0) * BNB_USDC_RATE).toFixed(2) :
                  ((ethReferrerInfo.native || 0) * ETH_USDC_RATE).toFixed(2)
              })
            </span>
          </div>
          <div className="flex justify-between my-2 flex-col sm:flex-row">
            <div className="flex items-center mb-2 sm:mb-0">
              <img className="tokenImage" src={UsdcLogo.src} />
              <span className="text-sm sm:text-base">Referred | Claimable USDC:</span>
            </div>
            <span className="text-sm sm:text-base">
              {selectedChain === 0 ? (referralInfo.referredUsdcAmount / 10 ** 6).toFixed(2) :
                chainId === 97 ? (bscReferrerInfo.usdc || 0).toFixed(2) :
                  (ethReferrerInfo.usdc || 0).toFixed(2)} ($
              {selectedChain === 0 ? (referralInfo.referredUsdcAmount / 10 ** 6).toFixed(2) :
                chainId === 97 ? (bscReferrerInfo.usdc || 0).toFixed(2) :
                  (ethReferrerInfo.usdc || 0).toFixed(2)})
              | {selectedChain === 0 ? ((referralInfo.referredUsdcAmount - referralInfo.claimedUsdcAmount) / 10 ** 6).toFixed(2) :
                chainId === 97 ? (bscReferrerInfo.usdc || 0).toFixed(2) :
                  (ethReferrerInfo.usdc || 0).toFixed(2)} ($
              {selectedChain === 0 ? ((referralInfo.referredUsdcAmount - referralInfo.claimedUsdcAmount) / 10 ** 6).toFixed(2) :
                chainId === 97 ? (bscReferrerInfo.usdc || 0).toFixed(2) :
                  (ethReferrerInfo.usdc || 0).toFixed(2)})
            </span>
          </div>
          <div className="flex justify-between my-2 flex-col sm:flex-row">
            <div className="flex items-center mb-2 sm:mb-0">
              <img className="tokenImage" src={UsdtLogo.src} />
              <span className="text-sm sm:text-base">Referred | Claimable USDT:</span>
            </div>
            <span className="text-sm sm:text-base">
              {selectedChain === 0 ? (referralInfo.referredUsdtAmount / 10 ** 6).toFixed(2) :
                chainId === 97 ? (bscReferrerInfo.usdt || 0).toFixed(2) :
                  (ethReferrerInfo.usdt || 0).toFixed(2)
              } ($
              {selectedChain === 0 ? (referralInfo.referredUsdtAmount / 10 ** 6).toFixed(2) :
                chainId === 97 ? (bscReferrerInfo.usdt || 0).toFixed(2) :
                  (ethReferrerInfo.usdt || 0).toFixed(2)})
              | {selectedChain === 0 ? ((referralInfo.referredUsdtAmount - referralInfo.claimedUsdtAmount) / 10 ** 6).toFixed(2) :
                chainId === 97 ? (bscReferrerInfo.usdt || 0).toFixed(2) :
                  (ethReferrerInfo.usdt || 0).toFixed(2)
              })
            </span>
          </div>
        </div>

        <div className="mb-4">
          <span className="text-[16px] sm:text-[18px]">Your wallets to claim rewards!</span>
          {isClient && (
            <div className="block sm:flex gap-[8px] gap-y-2 mt-2">
              <div className="w-full mb-2 sm:mb-0">
                <div className="stage-info" style={{ display: walletConnected && publicKey ? 'block' : 'none' }}>
                  <span className="truncate max-w-full text-sm sm:text-base">
                    {walletConnected && publicKey ? shortenAddress(publicKey.toBase58(), 7) : ''}
                  </span>
                </div>
                <div style={{ display: !(walletConnected && publicKey) ? 'block' : 'none' }}>
                  <CustomWalletButton />
                </div>
              </div>
              <div className="w-full mt-2 sm:mt-0">
                <div className="stage-info" style={{ display: isConnected && address ? 'block' : 'none' }}>
                  <span className="truncate max-w-full text-sm sm:text-base">
                    {isConnected && address ? shortenAddress(address, 7) : ''}
                  </span>
                </div>
                <div style={{ display: !(isConnected && address) ? 'block' : 'none' }}>
                  <w3m-button />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mb-4">
          <span className="text-[12px] sm:text-[14px]">
            Please remember. Once get the code, rewards can be sent only to this wallet, and you will not be able to switch it later!
          </span>
          {isClient && (
            <div style={{ display: referralCode === '' ? 'block' : 'none' }}>
              <button className="btn w-full mt-3" onClick={() => { handleCode() }}>
                Generate Referral Code
              </button>
            </div>
          )}
        </div>

        {isClient && (
          <div className="mb-4" style={{ display: referralCode ? 'block' : 'none' }}>
            <div
              className="referral-code-container"
              onClick={() => {
                navigator.clipboard.writeText(`https://monkyland.com/?ref=${referralCode}`);
                onSolCopy();
              }}
              title="Click to copy referral link"
            >
              <span className="referral-code-label">General referral code:</span>
              <span className="referral-code-text">
                {`https://monkyland.com/?ref=${referralCode}`}
              </span>
              <CopyToClipboard
                text={`https://monkyland.com/?ref=${referralCode}`}
                onCopy={onSolCopy}
              >
                <img
                  src={solCopied ? CopiedLogo.src : CopyLogo.src}
                  alt="copyLogo"
                  className="copy2board"
                  width={24}
                  title="Click to copy referral link"
                />
              </CopyToClipboard>
            </div>
            <div style={{
              marginTop: '8px',
              fontSize: '12px',
              color: 'var(--cyan)',
              textAlign: 'center',
              fontWeight: '600',
              opacity: solCopied ? 1 : 0,
              transition: 'opacity 0.2s ease',
              height: solCopied ? 'auto' : '0',
              overflow: 'hidden'
            }}>
              ✓ Copied to clipboard!
            </div>
          </div>
        )}
      </section>

      <section className="form">
        <h3>Claim Rewards</h3>
        
        <div className="rewardBox my-2 flex justify-between" onClick={() => handleSwitchNetwork(0)}>
          <div className="flex flex-row items-center">
            <img className="tokenImage" src={SolanaLogo.src} />
            <span className="tokenButtonText">Solana</span>
          </div>
          <span className="ml-2">
            $
            {((referralInfo.referredSolAmount * SOL_USDC_RATE) / 10 ** 9 +
              referralInfo.referredUsdcAmount / 10 ** 6 +
              referralInfo.referredUsdtAmount / 10 ** 6).toFixed(2)}{" "}
          </span>
        </div>
        <div className="rewardBox my-2 flex justify-between" onClick={() => handleSwitchNetwork(1)}>
          <div className="flex flex-row items-center">
            <img className="tokenImage" src={EthLogo.src} />
            <span className="tokenButtonText">ETH</span>
          </div>
          <span className="ml-2">
            $
            {((ethReferrerInfo.native * ETH_USDC_RATE) +
              ethReferrerInfo.usdc +
              ethReferrerInfo.usdt).toFixed(2)}{" "}
          </span>
        </div>
        <div className="rewardBox my-2 flex justify-between" onClick={() => handleSwitchNetwork(2)}>
          <div className="flex flex-row items-center">
            <img className="tokenImage" src={BnbLogo.src} />
            <span className="tokenButtonText">BNB</span>
          </div>
          <span className="ml-2">
            $
            {((bscReferrerInfo.native * BNB_USDC_RATE) +
              bscReferrerInfo.usdc +
              bscReferrerInfo.usdt).toFixed(2)}{" "}
          </span>
        </div>
        
        <button className="btn w-full" onClick={() => {
          selectedChain === 0 ? onRefClaim() : onRefClaimEvm()
        }}>
          Claim Rewards
        </button>
      </section>
    </div>
  );
}
