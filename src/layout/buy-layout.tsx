/* eslint-disable jsx-a11y/alt-text */
/* eslint-disable @next/next/no-img-element */
import { Icon, IconType } from "@/components/icons";
import React, { useEffect, useMemo, useRef, useState } from "react";
import axios from 'axios';
import { Address, erc20Abi, formatEther, formatUnits, parseUnits } from 'viem';
import Link from "next/link";
import { toast } from "react-toastify";
import { HermesClient } from "@pythnetwork/hermes-client";
import usePresale from "@/hooks/usePresale";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWeb3Modal, useWeb3ModalState } from '@web3modal/wagmi/react';
import { useSelectChain } from "@/contexts/SelectChainContext";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import {
  BNB_USDC_RATE,
  BONUS_PERCENTAGE,
  BUY_MIN_IN_USD,
  DIFF_FRONT_SC_TS,
  ETH_USDC_RATE,
  EVM_PRESALE_ADDRESS,
  EVM_USDC_ADDRESS,
  EVM_USDT_ADDRESS,
  GAS_RESERVE_AMOUNTS,
  HERMES_URL,
  isMainnet,
  LISTING_PRICE,
  OWNER_WALLET,
  OWNER_WALLET_ADDRESS,
  PRESALE_PROGRAM_PUBKEY,
  SALE_CAP_DECIMAL,
  SOL_PRICE_FEED_ID,
  SOL_USDC_RATE,
  TOKEN_DECIMAL,
  TOKEN_PRICE_DECIMALS,
  USDC_ADDRESS,
  USDT_ADDRESS,
  web3Clients,
} from "@/constants/constants";
import Checkbox from "@mui/material/Checkbox";
import CountdownCustom from "../components/CountdownCustom";
import WalletMultiButtonDynamic, { CustomWalletButton } from "./WalletMultiButtonDynamic";
import SolanaLogo from "../../public/images/solana.png";
import EthLogo from "../../public/images/eth.png";
import BnbLogo from "../../public/images/bnb.png";
import EmptyLogo from "../../public/images/empty.png";
import USDCLogo from "../../public/images/usdc.png";
import USDTLogo from "../../public/images/usdt.png";
import WalletLogo from "../../public/images/wallet.png";
import CheckLogo from "../../public/images/checkmark.png";
import ProgressBar from "@/components/progressbar";
import { connection, getTokenBalance, validateTokenTransaction } from "@/utils/solWeb3";
import { PublicKey } from "@solana/web3.js";
import { multicall, readContract } from '@wagmi/core'
import { TokenAbi } from '../idl/token_abi';
import { PresaleAbi } from '../idl/evm_presale_abi';
import { config } from '../evm-config/wagmi-config'
import { StaticImageData } from "next/image";
import { Network, View } from "lucide-react";
import { useAccount, useContractRead } from "wagmi";
import { usePresaleEvm } from "@/hooks/useEvmPresale";

interface Chain {
  name: string;
  logo: StaticImageData;
  native: string;
  chainId: number | null;
}

export const CHAINS: Chain[] = [
  {
    name: "Solana",
    logo: SolanaLogo,
    native: "SOL",
    chainId: null,
  },
  {
    name: "Ethereum",
    logo: EthLogo,
    native: "ETH",
    chainId: isMainnet ? 1 : 11155111,
  },
  {
    name: "BNB Chain",
    logo: BnbLogo,
    native: "BNB",
    chainId: isMainnet ? 56 : 97,
  },
];

export default function BuyLayout() {
  const hermesClient = new HermesClient(HERMES_URL);
  const { open } = useWeb3Modal();
  const { selectedChain, setSelectedChain } = useSelectChain();
  const {
    approveAsset,
    buyTokenWithEthOnEvm,
    buyTokenWithUsdcOnEvm,
    buyTokenWithUsdtOnEvm,
    evmTransactionPending,
    evm_stageNumber,
    ethSaleInfo,
    ethUserTotalInfo,
    bscSaleInfo,
    bscUserTotalInfo
  } = usePresaleEvm();

  const {
    buyTokenWithSol,
    buyTokenWithUsdc,
    buyTokenWithUsdt,
    transactionPending,
    presaleInfo,
    userInfo,
    walletConnected,
  } = usePresale();
  const { publicKey } = useWallet();
  const { address, chainId } = useAccount();
  const [inAmount, setInputAmount] = useState("0");
  const [softCapReached, setSoftCapReached] = useState(0);
  const [selectedToken, setSelectToken] = useState(0);
  const [checked, setChecked] = React.useState(true);
  const [slidePage, setSlidepage] = useState(0);
  const [progress, setProgress] = useState(0);
  const [resInvest, setRestInvest] = useState({
    usdValue: 0,
    percentageIndex: 0,
  });
  const [currencyBalance, setCurrencyBalance] = useState({
    sol: 0,
    usdc: 0,
    usdt: 0,
  });

  const [isAdmin, setIsAdmin] = useState(false);

  function calculateTotalRaised({ nativePrice, totalDepositedNative, totalDepositedUsdc, totalDepositedUsdt }:
    { nativePrice: number, totalDepositedNative: number, totalDepositedUsdc: number, totalDepositedUsdt: number }) {
    return nativePrice * totalDepositedNative + totalDepositedUsdc + totalDepositedUsdt;
  }

  const totalRaisedOnEth = useMemo(() => calculateTotalRaised(ethSaleInfo), [ethSaleInfo.totalDepositedNative, ethSaleInfo.totalDepositedUsdc, ethSaleInfo.totalDepositedUsdt, evmTransactionPending]);
  const totalRaisedOnBsc = useMemo(() => calculateTotalRaised(bscSaleInfo), [bscSaleInfo, evmTransactionPending]);

  const totalRaisedInUsd = presaleInfo.totalQuoteAmount + totalRaisedOnEth + totalRaisedOnBsc;
  const content = useMemo(() => {
    if (publicKey) {
      const base58 = publicKey.toBase58();
      return base58.slice(0, 4) + ".." + base58.slice(-4);
    }
  }, [publicKey]);

  const [nativePrice, setNativePrice] = useState(1);
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setChecked(event.target.checked);
  };

  const handleBuyNow = () => {
    const start = selectedChain == 0 ? presaleInfo.startTime : Number(stageInfo.startTime);
    const end = selectedChain == 0 ? presaleInfo.endTime : Number(stageInfo.endTime);

    console.log('debug solana start & end::', chainId, start, end, Date.now() / 1000)
    
    // Check if presale exists - handle both 0 and "0" cases
    if (!start || start === 0 || !end || end === 0) {
      toast.error("Presale is not created!");
      return;
    }

    if (Date.now() / 1000 < start) {
      toast.error("Presale is not started yet!");
      return;
    }

    if (Date.now() / 1000 > end) {
      toast.error("Presale is over!");
      return;
    }

    if (Number(inAmount) == 0) {
      toast.error("Invalid input amount!");
      return;
    }

    // Special case for Solana network with SOL token - minimum 0.01 SOL
    if (selectedChain == 0 && selectedToken == 0 && Number(inAmount) < 0.01) {
      toast.error(
        `Minimum buy amount should be equal or greater than 0.01 SOL`
      );
      return;
    }

    // For other native tokens (ETH, BNB) and all stablecoins (USDC, USDT), use USD minimum
    if ((selectedChain == 1 && selectedToken == 0 && Number(inAmount) * ETH_USDC_RATE < BUY_MIN_IN_USD) || (selectedChain == 2 && selectedToken == 0 && Number(inAmount) * BNB_USDC_RATE < BUY_MIN_IN_USD)) {
      toast.error(
        `Minimum buy amount should be greather than $${BUY_MIN_IN_USD}`
      );
      return;
    }

    if (selectedToken != 0 && Number(inAmount) < BUY_MIN_IN_USD) {
      toast.error(
        `Minimum buy amount should be greather than $${BUY_MIN_IN_USD}`
      );
      return;
    }

    setSlidepage(1);
  };

  const handleBack = () => {
    setSlidepage((c) => c - 1);
  };

  const handleBackFirst = () => {
    setSlidepage(0);
  };

  const handleNext = () => {
    if (selectedChain == 0) {
      // For Solana, check if Solana wallet is connected
      if (walletConnected) {
        setSlidepage((c) => c + 1);
      } else {
        toast.warning("Please connect your Solana wallet first");
      }
    } else {
      // For EVM chains, check if EVM wallet is connected
      if (address) {
        setSlidepage((c) => c + 1);
      } else {
        toast.warning("Please connect your EVM wallet first");
      }
    }
  };

  const handleMax = () => {
    if (selectedToken == 0) {
      // For native tokens, subtract gas reserve based on chain
      let maxAmount = 0;
      if (selectedChain == 0) {
        // Solana
        maxAmount = Math.max(0, currencyBalance.sol - GAS_RESERVE_AMOUNTS.SOL);
      } else if (selectedChain == 1) {
        // Ethereum - using sol balance for ETH (they share the same balance field)
        maxAmount = Math.max(0, currencyBalance.sol - GAS_RESERVE_AMOUNTS.ETH);
      } else if (selectedChain == 2) {
        // BNB Chain - using sol balance for BNB (they share the same balance field)
        maxAmount = Math.max(0, currencyBalance.sol - GAS_RESERVE_AMOUNTS.BNB);
      }
      setInputAmount(maxAmount.toString());
    } else if (selectedToken == 1) {
      // USDC - no gas reserve needed
      setInputAmount(currencyBalance.usdc.toString());
    } else {
      // USDT - no gas reserve needed
      setInputAmount(currencyBalance.usdt.toString());
    }
  };

  const onHandleSend = async () => {
    if (nativePrice === 0) {
      toast.warning("Native Price is not fetched. Try again in a few seconds.");
      return;
    }

    if (Number(inAmount) < 0.0001) {
      toast.warning("Please check input balance again.");
      setSlidepage(0);
      return;
    }

    // Validate Solana wallet connection
    if (!publicKey) {
      toast.warning("Please connect your Solana wallet first");
      setSlidepage(0);
      return;
    }

    setSlidepage((c) => c + 1);
    let res;
    let tokenAmount = (Number(inAmount) * TOKEN_PRICE_DECIMALS) / presaleInfo.pricePerToken;

    switch (selectedToken) {
      case 0:
        // Special case for Solana network with SOL token - minimum 0.01 SOL
        if (selectedChain == 0 && Number(inAmount) < 0.01) {
          toast.error(`Minimum buy amount should be equal or greater than 0.01 SOL`);
          setSlidepage(0);
          return;
        }
        // For EVM chains with native tokens, use USD minimum
        if (selectedChain != 0 && Number(inAmount) * nativePrice < BUY_MIN_IN_USD) {
          toast.error(`Minimum buy amount should be greater than $${BUY_MIN_IN_USD}`);
          setSlidepage(0);
          return;
        }
        res = await buyTokenWithSol(Number(inAmount), tokenAmount * nativePrice);
        break;

      case 1:
      case 2:
        if (Number(inAmount) < BUY_MIN_IN_USD) {
          toast.error(`Minimum buy amount should be greater than $${BUY_MIN_IN_USD}`);
          setSlidepage(0);
          return;
        }
        
        // Validate token accounts and balances for USDC/USDT
        if (selectedChain == 0) {
          const mintAddress = selectedToken === 1 ? new PublicKey(USDC_ADDRESS) : new PublicKey(USDT_ADDRESS);
          const validation = await validateTokenTransaction(publicKey, mintAddress, Number(inAmount));
          
          if (!validation.valid) {
            toast.error(validation.error);
            setSlidepage(0);
            return;
          }
        }
        
        res = selectedToken === 1
          ? await buyTokenWithUsdc(Number(inAmount), tokenAmount)
          : await buyTokenWithUsdt(Number(inAmount), tokenAmount);
        break;

      default:
        toast.warning("Invalid Selected Token");
        setSlidepage(0);
        return;
    }

    if (res === undefined) {
      setSlidepage((c) => c - 1);
    } else {
      setSlidepage((c) => c + 1);
    }
  };

  const onHandleSendEvm = async () => {
    const chosenChainId = CHAINS[selectedChain]?.chainId;
    if (chosenChainId == null) {
      toast.warning("Not an EVM chain");
      return;
    }

    if (nativePrice === 0) {
      toast.warning("Native Price is not fetched. Try again in a few seconds.");
      return;
    }

    if (Number(inAmount) < 0.0001) {
      toast.warning("Please check input balance again.");
      setSlidepage(0);
      return;
    }

    setSlidepage((c) => c + 1);

    let res;
    let tokenAmount = (Number(inAmount) * TOKEN_PRICE_DECIMALS) / presaleInfo.pricePerToken;

    switch (selectedToken) {
      case 0:
        // For EVM chains with native tokens, use USD minimum (Solana case handled separately)
        if (Number(inAmount) * nativePrice < BUY_MIN_IN_USD) {
          toast.error(`Minimum buy amount should be greater than $${BUY_MIN_IN_USD}`);
          setSlidepage(0);
          return;
        }
        res = await buyTokenWithEthOnEvm(chosenChainId, Number(inAmount));
        break;

      case 1:
      case 2:
        if (Number(inAmount) < BUY_MIN_IN_USD) {
          toast.error(`Minimum buy amount should be greater than $${BUY_MIN_IN_USD}`);
          setSlidepage(0);
          return;
        }
        res = selectedToken === 1
          ? await buyTokenWithUsdcOnEvm(chosenChainId, Number(inAmount))
          : await buyTokenWithUsdtOnEvm(chosenChainId, Number(inAmount));
        break;

      default:
        toast.warning("Invalid Selected Token");
        setSlidepage(0);
        return;
    }

    if (res === undefined) {
      setSlidepage((c) => c - 1);
    } else {
      setSlidepage((c) => c + 1);
    }
  };

  // Switch EVM chain network.

  const handleSwitchEvm = (newChainIndex: number) => {
    const toChainId = CHAINS[newChainIndex].chainId;

    if (newChainIndex !== 0 && toChainId) {
      console.log("Switching EVM Chain", toChainId);
      open({ view: "Networks" });
    }

    setSelectedChain(newChainIndex);
    console.log('wallet selectedChain::', newChainIndex);
  };

  const handleSelectToken = (newSelectedToken: number) => {
    if (selectedToken == newSelectedToken) return;
    setSelectToken(newSelectedToken);
  }

  useEffect(() => {
    const usdValue = CHAINS[selectedChain].chainId == null && selectedToken == 0 ? Number(inAmount) * SOL_USDC_RATE :
      CHAINS[selectedChain].chainId != null && selectedToken == 0 ? Number(inAmount) * nativePrice :
        Number(inAmount);
    if (usdValue >= 3000) {
      setProgress(100);
      setRestInvest({
        usdValue: 0,
        percentageIndex: 5,
      });
    } else if (usdValue >= 1500) {
      setProgress(75);
      setRestInvest({
        usdValue: 3000 - usdValue,
        percentageIndex: 4,
      });
    } else if (usdValue >= 600) {
      setProgress(50);
      setRestInvest({
        usdValue: 1500 - usdValue,
        percentageIndex: 3,
      });
    } else if (usdValue >= 200) {
      setProgress(25);
      setRestInvest({
        usdValue: 600 - usdValue,
        percentageIndex: 2,
      });
    } else {
      setProgress(0);
      setRestInvest({
        usdValue: 200 - usdValue,
        percentageIndex: 1,
      });
    }
  }, [inAmount, selectedToken]);

  // Fetch Currency Balance
  useEffect(() => {
    async function fetchCurrencBalances() {
      if (!publicKey) {
        return;
      }
      const solBalanceLamports = await connection.getBalance(publicKey);
      const solBalance = solBalanceLamports / 1e9; // Convert lamports to SOL
      const usdcBalance = await getTokenBalance(
        publicKey,
        new PublicKey(USDC_ADDRESS)
      );
      const usdtBalance = await getTokenBalance(
        publicKey,
        new PublicKey(USDT_ADDRESS)
      );
      setCurrencyBalance({
        sol: solBalance,
        usdc: usdcBalance,
        usdt: usdtBalance,
      });
      const priceUpdateData = await hermesClient.getLatestPriceUpdates([SOL_PRICE_FEED_ID], { encoding: "base64" });
      const parsedPrice = priceUpdateData.parsed;
      const Pyth_SOL_Price = parsedPrice && parsedPrice[0]?.price?.price !== undefined && parsedPrice[0]?.price?.expo !== undefined
        ? Number(parsedPrice[0].price.price) * Math.pow(10, parsedPrice[0].price.expo)
        : null;
      console.log('debug pyth sol price::', Pyth_SOL_Price)
      const SOL_PRICE_ON_NET = !isMainnet ? SOL_USDC_RATE : Pyth_SOL_Price ?? SOL_USDC_RATE;
      setNativePrice(SOL_PRICE_ON_NET);
    }
    async function fetchEvmCurrencyBalances() {
      if (!address || chainId == undefined) {
        return;
      }

      let accountBalance;
      try {
        accountBalance = await web3Clients[chainId].eth.getBalance(address);
      } catch (error) {
        console.error('Error fetching EVM balance:', error);
        accountBalance = 0;
      }
      const nativeBalance = Number(formatEther(BigInt(accountBalance)));
      const mulResult = await multicall(config, {
        contracts: [
          {
            address: EVM_USDC_ADDRESS[chainId].address as `0x${string}`,
            abi: TokenAbi,
            functionName: 'balanceOf',
            args: [address]
          },
          {
            address: EVM_USDC_ADDRESS[chainId].address as `0x${string}`,
            abi: TokenAbi,
            functionName: 'decimals',
            args: []
          },
          {
            address: EVM_USDT_ADDRESS[chainId].address as `0x${string}`,
            abi: TokenAbi,
            functionName: 'balanceOf',
            args: [address]
          },
          {
            address: EVM_USDT_ADDRESS[chainId].address as `0x${string}`,
            abi: TokenAbi,
            functionName: 'decimals',
            args: []
          },
          {
            address: EVM_PRESALE_ADDRESS[chainId] as `0x${string}`,
            abi: PresaleAbi,
            functionName: 'getWnativePrice',
            args: []
          },
        ],
      })
      if (mulResult[4].status == 'success') {
        setNativePrice(Number(mulResult[4].result))
      }
      let usdcBalance = 0;
      let usdtBalance = 0;
      if (mulResult[0]?.result && mulResult[1]?.result) {
        usdcBalance = Number(formatUnits(mulResult[0].result, mulResult[1].result));
      }
      if (mulResult[2]?.result && mulResult[3]?.result) {
        usdtBalance = Number(formatUnits(mulResult[2].result, mulResult[3].result));
      }

      setCurrencyBalance({
        sol: nativeBalance,
        usdc: usdcBalance,
        usdt: usdtBalance,
      });
      console.log('debug usdc_balance_fetch_evm_address::', usdcBalance)
    }
    if (selectedChain == 0) {
      fetchCurrencBalances();
    } else {
      fetchEvmCurrencyBalances()
    }
  }, [publicKey, address, chainId, selectedChain]);

  /**
   * This is the Perseus Patch 2025/03/27
   */

  // Get stageInfo
  async function getStageInfo(stageId: number) {
    if (!address || chainId == undefined) {
      console.log('debug getStageInfo: no address or chainId', address, chainId);
      return {
        pricePerToken: "0",
        nextPricePerToken: "0",
        stagePurchasedAmount: "0",
        startTime: "0",
        endTime: "0",
        isPaused: false
      };
    }
    try {
      console.log('debug fetching stage info for chain:', chainId, 'stage:', stageId);
      const stageInfoData = await readContract(config, {
        abi: PresaleAbi,
        address: EVM_PRESALE_ADDRESS[chainId] as `0x${string}`,
        functionName: 'stageInfo',
        args: [BigInt(stageId)],
      });
      console.log('debug stageInfoData:', stageInfoData);
      return {
        pricePerToken: stageInfoData[0].toString(),
        nextPricePerToken: (Number(stageInfoData[0]) + 5).toString(),
        stagePurchasedAmount: stageInfoData[1].toString(),
        startTime: stageInfoData[2].toString(),
        endTime: stageInfoData[3].toString(),
        isPaused: stageInfoData[4]
      };
    } catch (error) {
      console.error("Error fetching stage info data", error);
      return {
        pricePerToken: "0",
        nextPricePerToken: "0",
        stagePurchasedAmount: "0",
        startTime: "0",
        endTime: "0",
        isPaused: false
      };
    }
  }
  const [stageInfo, setStageInfo] = useState({
    pricePerToken: "0",
    nextPricePerToken: "0",
    stagePurchasedAmount: "0",
    startTime: "0",
    endTime: "0",
    isPaused: false
  });

  useEffect(() => {
    if (evm_stageNumber > 0) {
      getStageInfo(evm_stageNumber - 1).then(result => {
        console.log('debug stageInfo result::', result);
        setStageInfo(result);
      });
    }
  }, [evm_stageNumber, chainId]);

  // Initialize stage info when chain changes
  useEffect(() => {
    if (selectedChain !== 0 && evm_stageNumber > 0) {
      getStageInfo(evm_stageNumber - 1).then(result => {
        console.log('debug initial stageInfo for chain::', selectedChain, result);
        setStageInfo(result);
      });
    }
  }, [selectedChain]);

  const getAllowanceUSDC = async (userAddress: `0x${string}`, spenderAddress: `0x${string}`) => {
    if (!userAddress || !chainId || !spenderAddress) {
      return 0;
    }
    try {
      const allowanceData = await readContract(config, {
        abi: TokenAbi,
        address: EVM_USDC_ADDRESS[chainId].address as `0x${string}`,
        functionName: 'allowance',
        args: [userAddress, spenderAddress],
      });
      return Number(allowanceData);
    } catch (error) {
      console.error("Error fetching USDC allowance", error);
      return 0;
    }
  }
  const [userAllowanceUSDC, setUserAllowanceUSDC] = useState(0);
  useEffect(() => {
    if (!address || !chainId ) {
      return;
    }
    getAllowanceUSDC(address, EVM_PRESALE_ADDRESS[chainId] as `0x${string}`).then(result => setUserAllowanceUSDC(result));
  }, [address, chainId]);

  const getAllowanceUSDT = async (userAddress: `0x${string}`, spenderAddress: `0x${string}`) => {
    if (!userAddress || !chainId || !spenderAddress) {
      return 0;
    }
    try {
      const allowanceData = await readContract(config, {
        abi: TokenAbi,
        address: EVM_USDT_ADDRESS[chainId].address as `0x${string}`,
        functionName: 'allowance',
        args: [userAddress, spenderAddress],
      });
      return Number(allowanceData);
    } catch (error) {
      console.error("Error fetching USDT allowance", error);
      return 0;
    }
  }
  const [userAllowanceUSDT, setUserAllowanceUSDT] = useState(0);
  useEffect(() => {
    if (!address || !chainId) {
      return;
    }
    getAllowanceUSDT(address, EVM_PRESALE_ADDRESS[chainId] as `0x${string}`).then(result => setUserAllowanceUSDT(result));
  }, [address, chainId]);

  const approveCase = () => {
    // Always return 1 for Solana, regardless of EVM wallet status
    if (selectedChain == 0) {
      return 1;
    }
    
    // For EVM chains, check if wallet is connected
    if (!address || !chainId) {
      return;
    }
    
    if ((selectedToken == 1 && userAllowanceUSDC == 0) || (selectedToken == 2 && userAllowanceUSDT == 0)) {
      return 2;
    } else {
      return 3;
    }
  }

  const handleApprove = async () => {
    // Prevent approval for Solana transactions
    if (selectedChain == 0) {
      toast.warning("Approval not needed for Solana transactions");
      return;
    }
    
    if (!address || !chainId) {
      toast.warning("Please connect your EVM wallet first");
      return;
    }

    setSlidepage((c) => c + 1);
    const quoteApproveAmount = selectedToken == 1 ? parseUnits('1000000', EVM_USDC_ADDRESS[chainId].decimals) : 1000000 * 10 ** (EVM_USDT_ADDRESS[chainId].decimals);
    const tokenAddress = selectedToken == 1 ? EVM_USDC_ADDRESS[chainId].address as `0x${string}` : EVM_USDT_ADDRESS[chainId].address as `0x${string}`;
    const res = await approveAsset(chainId, tokenAddress, BigInt(quoteApproveAmount));
    switch (selectedToken) {
      case 0:
        setUserAllowanceUSDC(0);
        setUserAllowanceUSDT(0);
        break;
      case 1:
        setUserAllowanceUSDC(1000000);
        break;
      case 2:
        setUserAllowanceUSDT(1000000);
        break;
      default:
        toast.warning("Invalid Selected Token");
        setSlidepage(0);
        return;
    }
    if (res === undefined) {
      setSlidepage((c) => c - 1);
    } else {
      setSlidepage((c) => c + 1);
    }
  }

  // Handle display Presale total sold token amount following phantom wallet address
  useEffect(() => {
    const fetchAdminState = () => {
      if (publicKey?.toString() == OWNER_WALLET_ADDRESS) {
        setIsAdmin(true);
      } else setIsAdmin(false);
    }
    fetchAdminState();
  }, [publicKey])

  /**
   * perseus patch end 2025/03/27
   */
  // console.log('debug buy layout:', evm_stageNumber, chainId, startTime, endTime)

  // Calculate token amount for display
  const tokenAmount = useMemo(() => {
    const amount = Number(inAmount);
    if (isNaN(amount) || amount <= 0 || presaleInfo.pricePerToken <= 0) {
      return 0;
    }
    
    if (selectedToken == 0) {
      const calculated = (amount * nativePrice * TOKEN_PRICE_DECIMALS) / presaleInfo.pricePerToken;
      return isNaN(calculated) ? 0 : parseFloat(calculated.toFixed(6));
    } else {
      const calculated = (amount * TOKEN_PRICE_DECIMALS) / presaleInfo.pricePerToken;
      return isNaN(calculated) ? 0 : parseFloat(calculated.toFixed(6));
    }
  }, [inAmount, selectedToken, nativePrice, presaleInfo.pricePerToken]);

  // Calculate dynamic bonus message
  const getDynamicBonusMessage = () => {
    const usdValue = CHAINS[selectedChain].chainId == null && selectedToken == 0 ? Number(inAmount) * SOL_USDC_RATE :
      CHAINS[selectedChain].chainId != null && selectedToken == 0 ? Number(inAmount) * nativePrice :
        Number(inAmount);
    
    if (isNaN(usdValue) || usdValue <= 0) {
      return "💎 Invest +$200 → 3% Bonus Tokens";
    }
    
    if (usdValue >= 3000) {
      return `🎉 You will get 10% bonus (Cumulative bonus, assigned at the end of the pre-sale)`;
    } else if (usdValue >= 1500) {
      const remaining = 3000 - usdValue;
      return `💎 Invest +$${Math.ceil(remaining)} more → 10% Bonus Tokens`;
    } else if (usdValue >= 600) {
      const remaining = 1500 - usdValue;
      return `💎 Invest +$${Math.ceil(remaining)} more → 7% Bonus Tokens`;
    } else if (usdValue >= 200) {
      const remaining = 600 - usdValue;
      return `💎 Invest +$${Math.ceil(remaining)} more → 5% Bonus Tokens`;
    } else {
      const remaining = 200 - usdValue;
      return `💎 Invest +$${Math.ceil(remaining)} more → 3% Bonus Tokens`;
    }
  };

  return (
    <div className="container">
      {/* Left Panel - Info */}
      <section className="info">
        <h2>Presale Status</h2>
        <p>-75% from TGE price ($0.006). Current: <strong>$0.0015</strong></p>
        
        <CountdownCustom
          startTime={selectedChain == 0 && stageInfo.isPaused == false ? presaleInfo.startTime :
            stageInfo.isPaused == false ? parseFloat(stageInfo.startTime) + DIFF_FRONT_SC_TS : 0}
          endTime={selectedChain == 0 && stageInfo.isPaused == false ? presaleInfo.endTime :
            stageInfo.isPaused == false ? parseFloat(stageInfo.endTime) + DIFF_FRONT_SC_TS : 0}
          stageNumber={
            selectedChain == 0 ? presaleInfo.stageNumber : evm_stageNumber
          }
        />
        
        <div className="progress">
          <span style={{width: `${presaleInfo.totalHardCap == 0 ? 0 : (totalRaisedInUsd * 100) / presaleInfo.totalHardCap}%`}}></span>
        </div>
        <div className="stats">
          <span>${totalRaisedInUsd.toLocaleString()}</span>
          <span>${presaleInfo.totalHardCap.toLocaleString()}</span>
        </div>
        
        <div className="bonus">
          {getDynamicBonusMessage()}
        </div>
        
        <div className="booster">
          <h4>Bonus Levels</h4>
          <div className="booster-wrapper">
            <div className="booster-labels">
              <span>0%</span>
              <span>3%</span>
              <span>5%</span>
              <span>7%</span>
              <span>10%</span>
            </div>
            <div className="booster-bar">
              <span style={{width: `${progress}%`}}></span>
            </div>
            <div className="booster-scale">
              <span>$0</span>
              <span>$200</span>
              <span>$600</span>
              <span>$1000</span>
              <span>$3000</span>
            </div>
          </div>
        </div>
      </section>

      {/* Right Panel - Form */}
      <section className="form">
        <h3>Buy $MKYL Tokens</h3>
        
        {slidePage === 0 && (
          <>
            {/* Network Selection */}
            <div className="group">
              <div className={`option ${selectedChain === 0 ? 'active' : ''}`} onClick={() => handleSwitchEvm(0)}>
                <img src={SolanaLogo.src} alt="Solana" className="tokenImage" style={{width: '18px', height: '18px'}} />
                Solana
              </div>
              <div className={`option ${selectedChain === 1 ? 'active' : ''}`} onClick={() => handleSwitchEvm(1)}>
                <img src={EthLogo.src} alt="Ethereum" className="tokenImage" style={{width: '18px', height: '18px'}} />
                Ethereum
              </div>
              <div className={`option ${selectedChain === 2 ? 'active' : ''}`} onClick={() => handleSwitchEvm(2)}>
                <img src={BnbLogo.src} alt="BNB Chain" className="tokenImage" style={{width: '18px', height: '18px'}} />
                BNB
              </div>
            </div>
            
            {/* Token Selection */}
            <div className="group">
              <div className={`option ${selectedToken === 0 ? 'active' : ''}`} onClick={() => handleSelectToken(0)}>
                <img src={selectedChain === 0 ? SolanaLogo.src : selectedChain === 1 ? EthLogo.src : BnbLogo.src} alt={CHAINS[selectedChain].native} className="tokenImage" style={{width: '18px', height: '18px'}} />
                {CHAINS[selectedChain].native}
              </div>
              <div className={`option ${selectedToken === 1 ? 'active' : ''}`} onClick={() => handleSelectToken(1)}>
                <img src={USDCLogo.src} alt="USDC" className="tokenImage" style={{width: '18px', height: '18px'}} />
                USDC
              </div>
              <div className={`option ${selectedToken === 2 ? 'active' : ''}`} onClick={() => handleSelectToken(2)}>
                <img src={USDTLogo.src} alt="USDT" className="tokenImage" style={{width: '18px', height: '18px'}} />
                USDT
              </div>
            </div>
            
            {/* Input Fields */}
            <div className="fields">
              {/* Balance and MAX button row - compact and aligned */}
              <div className="balance-row">
                <span className="balance-display">
                  Balance: {selectedToken == 0
                    ? parseFloat(currencyBalance.sol.toFixed(4))
                    : selectedToken == 1
                      ? parseFloat(currencyBalance.usdc.toFixed(4))
                      : parseFloat(currencyBalance.usdt.toFixed(4))}
                </span>
                <button
                  className="max-button"
                  onClick={handleMax}
                >
                  MAX
                </button>
              </div>
              {/* Input field - matches token selection box width */}
              <div className="field">
                <span>From</span>
                <input
                  type="text"
                  value={inAmount}
                  placeholder="0"
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === "" || /^[0-9]*\.?[0-9]*$/.test(value)) {
                      setInputAmount(value);
                    }
                  }}
                  style={{flex: 1}}
                />
                <span>{selectedToken === 0 ? CHAINS[selectedChain].native : selectedToken === 1 ? "USDC" : "USDT"}</span>
              </div>
              <div className="field">
                <span>To</span>
                <input 
                  type="text" 
                  value={tokenAmount}
                  disabled
                  placeholder="0"
                />
                <span>MKYL</span>
              </div>
            </div>
            
            {/* Confirmation Checkbox */}
            <label className="confirm">
              <Checkbox checked={checked} onChange={handleChange} />
              <span>I confirm my address is correct & agree with Terms & Conditions.</span>
            </label>
            
            {/* Buy Button */}
            <button className="btn" onClick={handleBuyNow} disabled={!checked}>
              Buy Now
            </button>
          </>
        )}
        
        {slidePage === 1 && (
          <>
            <div style={{color: 'var(--muted)'}} className="text-center mb-2">
              {`You have selected ${selectedToken === 0 ? CHAINS[selectedChain].native : selectedToken === 1 ? "USDC" : "USDT"} method`}
            </div>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
              <button onClick={handleBack} style={{background: 'linear-gradient(90deg, var(--blue), var(--cyan))', border: 'none', borderRadius: '12px', padding: '10px 20px', color: '#fff', fontWeight: '600', cursor: 'pointer'}}>
                &lt; Go back
              </button>
              <button onClick={handleNext} style={{background: 'linear-gradient(90deg, var(--blue), var(--cyan))', border: 'none', borderRadius: '12px', padding: '10px 20px', color: '#fff', fontWeight: '600', cursor: 'pointer'}}>
                Go next &gt;
              </button>
            </div>
            <p style={{textAlign: 'center', color: 'var(--text)', marginBottom: '20px'}}>
              Connect your wallet to begin a transaction:
            </p>
            <div style={{display: 'flex', justifyContent: 'center', marginBottom: '20px'}}>
              {selectedChain == 0 ?
                <CustomWalletButton /> :
                <w3m-button />
              }
            </div>
          </>
        )}
        
        {slidePage === 2 && (
          <>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
              <button onClick={handleBack} style={{background: 'linear-gradient(90deg, var(--blue), var(--cyan))', border: 'none', borderRadius: '12px', padding: '10px 20px', color: '#fff', fontWeight: '600', cursor: 'pointer'}}>
                &lt; Go back
              </button>
            </div>
            <div style={{textAlign: 'center', marginBottom: '20px'}}>
              <p style={{fontSize: '24px', color: 'var(--text)', marginBottom: '10px'}}>
                {`You are going to send ${inAmount} ${selectedToken === 0 ? CHAINS[selectedChain].native : selectedToken === 1 ? "USDC" : "USDT"} `}
              </p>
              <p style={{color: 'var(--muted)'}}>
                {`You have selected ${selectedToken === 0
                  ? CHAINS[selectedChain].native
                  : selectedToken === 1
                    ? "USDC"
                    : "USDT"
                  } method`}
              </p>
              <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'}}>
                <img src={WalletLogo.src} style={{height: '24px'}} />
                <span>{content}</span>
              </div>
            </div>
            <button className="btn" onClick={approveCase() == 2 ? handleApprove :
              approveCase() == 1 ? onHandleSend : onHandleSendEvm
            }>
              {approveCase() == 2 ? "Approve" : "Confirm Transaction"}
            </button>
          </>
        )}
        
        {slidePage === 3 && (transactionPending || evmTransactionPending) && (
          <>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
              <button onClick={handleBack} style={{background: 'linear-gradient(90deg, var(--blue), var(--cyan))', border: 'none', borderRadius: '12px', padding: '10px 20px', color: '#fff', fontWeight: '600', cursor: 'pointer'}}>
                &gt; Go back
              </button>
              <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                <img src={WalletLogo.src} style={{height: '24px'}} />
                <span>{content}</span>
              </div>
            </div>
            <div style={{display: 'flex', justifyContent: 'center', marginBottom: '20px'}}>
              <Box sx={{ display: "flex" }}>
                <CircularProgress size={60} />
              </Box>
            </div>
            <p style={{textAlign: 'center', color: 'var(--text)'}}>
              Transaction detected, waiting for confirmation...
            </p>
          </>
        )}
        
        {slidePage === 4 && (
          <>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
              <button onClick={handleBackFirst} style={{background: 'linear-gradient(90deg, var(--blue), var(--cyan))', border: 'none', borderRadius: '12px', padding: '10px 20px', color: '#fff', fontWeight: '600', cursor: 'pointer'}}>
                &lt; Go first
              </button>
              <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                <img src={WalletLogo.src} style={{height: '24px'}} />
                <span>{content}</span>
              </div>
            </div>
            <div style={{textAlign: 'center', marginBottom: '20px'}}>
              <h2 style={{fontSize: '24px', color: 'var(--text)', marginBottom: '10px'}}>Congratulations</h2>
              <img src={CheckLogo.src} style={{height: '80px', margin: '0 auto'}} />
              <p style={{color: 'var(--text)'}}>
                {`You all set! You have successfully purchased 
                ${tokenAmount} MKYL !`}
              </p>
            </div>
          </>
        )}
        
        {/* Referral Button */}
        <Link href="/affiliate">
          <button className="referral-btn">
            🎁 Earn +10% from Referrals
          </button>
        </Link>
      </section>
    </div>
  );
}
