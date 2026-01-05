/* eslint-disable jsx-a11y/alt-text */
/* eslint-disable @next/next/no-img-element */
/* eslint-disable react/no-unescaped-entities */
import { Icon, IconType } from "@/components/icons";
import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import usePresale from "@/hooks/usePresale";
import { useWallet } from "@solana/wallet-adapter-react";
import { CLAIM_SERBER_BASE_URL, CLIFF_MONTHS, DIFF_FRONT_SC_TS, EVM_PRESALE_ADDRESS, INITIAL_UNLOCK, LINEAR_RELEASE, SALE_CAP_DECIMAL, SOL_ADDRESS, SOL_USDC_RATE, TOKEN_PRICE_DECIMALS, VESTING_CYCLE } from "@/constants/constants";
import { CustomWalletButton } from "./WalletMultiButtonDynamic";
import { useAccount } from "wagmi";
import { PresaleAbi } from "@/idl/evm_presale_abi";
import { readContract } from "@wagmi/core";
import { config } from "@/evm-config/wagmi-config";
import { usePresaleEvm } from "@/hooks/useEvmPresale";
import axios from "axios";
import { eth } from "web3";
import { CHAINS } from "./buy-layout";
import { useSelectChain } from "@/contexts/SelectChainContext";


export default function How2BuyLayout() {



  return (
    <div className="max-w-xl">
      <section className="info">
        <h2>How to Buy $MKYL</h2>
        <p>Follow these simple steps to join the MonkyLand presale and secure your tokens!</p>
        
        <div className="stage-info">
          <h3 style={{color: 'var(--cyan)', textAlign: 'center', marginBottom: '12px'}}>1️⃣ Prepare Your Wallet</h3>
          <p style={{color: 'var(--muted)', marginBottom: '8px'}}>
            To join the presale, you'll need a crypto wallet compatible with your chosen network:
          </p>
          <div style={{background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(15,163,255,0.25)', borderRadius: '12px', padding: '16px', marginBottom: '16px'}}>
            <h4 style={{color: 'var(--cyan)', textAlign: 'center', margin: '0 0 8px 0'}}>✅ Supported Wallets:</h4>
            <p style={{color: 'var(--text)', margin: '4px 0'}}>🟣 Ethereum: MetaMask, Trust Wallet, Coinbase Wallet</p>
            <p style={{color: 'var(--text)', margin: '4px 0'}}>🟡 BSC: MetaMask (BSC setup), Trust Wallet, Binance Chain Wallet</p>
            <p style={{color: 'var(--text)', margin: '4px 0'}}>🟣 Solana: Phantom, Solflare, Sollet</p>
            <p style={{color: 'var(--muted)', marginTop: '12px', fontSize: '14px'}}>
              🔐 Pro Tip: Always secure your wallet with strong passwords, enable 2FA if available, and safely store your recovery phrase.
            </p>
          </div>
        </div>

        <div className="stage-info">
          <h3 style={{color: 'var(--cyan)', textAlign: 'center', marginBottom: '12px'}}>2️⃣ Fund Your Wallet</h3>
          <p style={{color: 'var(--muted)', marginBottom: '8px'}}>
            Deposit the cryptocurrency you'll use to buy $MKYL.
          </p>

          <div style={{background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(15,163,255,0.25)', borderRadius: '12px', padding: '16px', marginBottom: '16px'}}>
            <h4 style={{color: 'var(--cyan)', textAlign: 'center', margin: '0 0 8px 0'}}>💰 Accepted Cryptos:</h4>
            <p style={{color: 'var(--text)', margin: '4px 0'}}>🔵 Ethereum: ETH, USDT, USDC</p>
            <p style={{color: 'var(--text)', margin: '4px 0'}}>🟡 BSC: BNB, USDT, USDC</p>
            <p style={{color: 'var(--text)', margin: '4px 0'}}>🟣 Solana: SOL, USDT, USDC</p>
          </div>
          <p style={{color: 'var(--muted)', fontSize: '14px'}}>
            ⚠️ Don't forget to leave a bit extra for gas/transaction fees!
          </p>
        </div>

        <div className="stage-info">
          <h3 style={{color: 'var(--cyan)', textAlign: 'center', marginBottom: '12px'}}>3️⃣ Visit the Official Presale Page</h3>
          <p style={{color: 'var(--text)', marginBottom: '8px'}}>Head to the official MonkeyLand presale site:</p>
          <p style={{color: 'var(--cyan)', fontWeight: '600', marginBottom: '8px'}}>🔗 https://monkyland.com</p>
          <p style={{color: 'var(--muted)', fontSize: '14px'}}>
            ✅ Always verify the URL to stay safe from phishing scams.
          </p>
        </div>

        <div className="stage-info">
          <h3 style={{color: 'var(--cyan)', textAlign: 'center', marginBottom: '12px'}}>4️⃣ Connect Your Wallet</h3>
          <p style={{color: 'var(--text)', margin: '4px 0'}}>Click the "Connect Wallet" button and select your wallet based on your network.</p>
          <p style={{color: 'var(--text)', margin: '4px 0'}}>Approve the connection in your wallet popup.</p>
          <p style={{color: 'var(--text)', margin: '4px 0'}}>Ensure you're connected to the correct network (Ethereum, BSC, or Solana).</p>
          <p style={{color: 'var(--muted)', fontSize: '14px', marginTop: '12px'}}>
            🔒 Important: Never share your private keys or recovery phrase.
          </p>
        </div>

        <div className="stage-info">
          <h3 style={{color: 'var(--cyan)', textAlign: 'center', marginBottom: '12px'}}>5️⃣ Choose Your Investment Amount</h3>
          <p style={{color: 'var(--muted)', marginBottom: '8px'}}>
            Enter the amount you'd like to invest. The system will:
          </p>
          <p style={{color: 'var(--text)', margin: '4px 0'}}>• Auto-calculate your $MKYL token allocation</p>
          <p style={{color: 'var(--text)', margin: '4px 0'}}>• Display your bonus percentage (the more you invest, the more you earn!)</p>
          <p style={{color: 'var(--muted)', fontSize: '14px', marginTop: '12px'}}>
            🎁 Early supporter rewards grow with your contribution!
          </p>
        </div>

        <div className="stage-info">
          <h3 style={{color: 'var(--cyan)', textAlign: 'center', marginBottom: '12px'}}>6️⃣ Confirm & Complete</h3>
          <p style={{color: 'var(--text)', marginBottom: '8px'}}>
            Click "Buy Now" and approve the transaction in your wallet.
          </p>
          <p style={{color: 'var(--text)', margin: '4px 0'}}>Auto-calculate your $MKYL token allocation.</p>
        </div>

        <div className="stage-info">
          <h3 style={{color: 'var(--cyan)', textAlign: 'center', marginBottom: '12px'}}>🎉 Welcome to MonkeyLand!</h3>
          <p style={{color: 'var(--muted)', marginBottom: '8px'}}>
            You're in! After the presale ends, you'll be able to claim your $MKYL tokens directly from our site, based on your participation phase.
          </p>
          <p style={{color: 'var(--muted)', fontSize: '14px'}}>
            🗓 Each phase has a unique claiming schedule—stay tuned for updates!
          </p>
        </div>

      </section>
    </div>
  );
}
