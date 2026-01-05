import React, { useEffect, useMemo, useState, Dispatch, SetStateAction } from "react";
import { multicall, readContract, waitForTransactionReceipt, writeContract } from '@wagmi/core'
import { useAccount, Config } from "wagmi";
import { toast } from "react-toastify";
import Cookies from "universal-cookie";
import { useSelectChain } from "@/contexts/SelectChainContext";
import { bscConfig, bscTestnetConfig, config, mainnetConfig, sepoliaConfig } from '../evm-config/wagmi-config'
import { TokenAbi } from '../idl/token_abi';
import { PresaleAbi } from '../idl/evm_presale_abi';

import rot13 from "@/utils/solWeb3";
import { BIG_ZERO3, BIG_ZERO5, BIG_ZERO7, EVM_PRESALE_ADDRESS, EVM_USDC_ADDRESS, EVM_USDT_ADDRESS, isMainnet, TOKEN_DECIMAL } from "@/constants/constants";
import { formatEther, isAddress, MulticallContracts, parseEther, parseUnits } from "viem";
import { ethers, formatUnits } from "ethers";

const cookies = new Cookies();


// === Data Shape Definitions ===

export interface SaleInfo {
    totalTokensSold: number;
    totalDepositedNative: number;
    totalDepositedUsdc: number;
    totalDepositedUsdt: number;
    nativePrice: number;
}

export interface ReferrerInfo {
    native: number;
    usdc: number;
    usdt: number;
}

export interface UserInfo {
    totalUsdcAmount: number;
    totalUsdtAmount: number;
    totalNativeAmount: number;
    totalTokenAmount: number;
    totalBonusAmount: number;
    totalClaimedAmount: number;
    totalClaimableAmount: number;
}

export interface StageInfo {
    pricePerToken: number;
    stagePurchasedAmount: number;
    startTime: number;
    endTime: number;
    isPaused: boolean;
}

export interface UserStageDetail {
    usdcAmount: number;
    usdtAmount: number;
    nativeAmount: number;
    tokenAmount: number;
    bonusAmount: number;
    tokenClaimed: number;
    vestingLastTime: number;
}

// === ChainItem Definition ===

export interface ChainItem {
    label: string;
    config: Config;
    addressKey: number;

    setSale: Dispatch<SetStateAction<SaleInfo>>;
    setRef: Dispatch<SetStateAction<ReferrerInfo>>;
    setUser: Dispatch<SetStateAction<UserInfo>>;
    setUserDetail: Dispatch<SetStateAction<UserStageDetail[]>>;
    setStageInfo: Dispatch<SetStateAction<StageInfo>>;
}

const DEFAULT_SALE_INFO = {
    totalTokensSold: 0,
    totalDepositedNative: 0,
    totalDepositedUsdc: 0,
    totalDepositedUsdt: 0,
    nativePrice: 0,
}

const DEFAULT_REFERRER_INFO = {
    native: 0,
    usdc: 0,
    usdt: 0,
}

const DEFAULT_USER_INFO = {
    totalUsdcAmount: 0,
    totalUsdtAmount: 0,
    totalNativeAmount: 0,
    totalTokenAmount: 0,
    totalBonusAmount: 0,
    totalClaimedAmount: 0,
    totalClaimableAmount: 0,
}

const DEFAULT_STAGE_INFO = {
    pricePerToken: 0,
    // nextPricePerToken: 0,
    stagePurchasedAmount: 0,
    startTime: 0,
    endTime: 0,
    isPaused: false,
}

function parseUserTotalInfo(data: bigint[], decimals: { usdc: number; usdt: number }) {
    return {
        totalUsdcAmount: Number(formatUnits(data[0], decimals.usdc)),
        totalUsdtAmount: Number(formatUnits(data[1], decimals.usdt)),
        totalNativeAmount: Number(formatEther(data[2])),
        totalTokenAmount: Number(formatUnits(data[3], TOKEN_DECIMAL)),
        totalBonusAmount: Number(formatUnits(data[4], TOKEN_DECIMAL)),
        totalClaimedAmount: Number(formatUnits(data[5], TOKEN_DECIMAL)),
        totalClaimableAmount: Number(formatUnits(data[6], TOKEN_DECIMAL)),
    }
}

function parseReferrerInfo(data: bigint[], decimals: { usdc: number; usdt: number }) {
    return {
        usdc: Number(formatUnits(data[0], decimals.usdc)),
        usdt: Number(formatUnits(data[1], decimals.usdt)),
        native: Number(formatEther(data[2])),
    }
}

function parseSaleInfo(result: any[], chainDecimals: { usdc: number; usdt: number }) {
    return {
        totalTokensSold: Number(formatUnits(result[1].result ?? BigInt(0), TOKEN_DECIMAL)),
        totalDepositedNative: Number(formatEther(result[2].result ?? BigInt(0))),
        totalDepositedUsdc: Number(formatUnits(result[3].result ?? BigInt(0), chainDecimals.usdc)),
        totalDepositedUsdt: Number(formatUnits(result[4].result ?? BigInt(0), chainDecimals.usdt)),
        nativePrice: Number(result[5].result ?? 0),
    }
}

function parseStageInfo(data: bigint[], isPaused: boolean) {
    return {
        pricePerToken: Number(data[0]),
        // nextPricePerToken: Number(data[1]),
        stagePurchasedAmount: Number(data[2]),
        startTime: Number(data[3]),
        endTime: Number(data[4]),
        isPaused: isPaused,
    }

}

function parseUserStageInfo(data: bigint[], decimals: { usdc: number; usdt: number }) {
    return {
        usdcAmount: Number(formatUnits(data[0], decimals.usdc)),
        usdtAmount: Number(formatUnits(data[1], decimals.usdt)),
        nativeAmount: Number(formatEther(data[2])),
        tokenAmount: Number(formatUnits(data[3], TOKEN_DECIMAL)),
        bonusAmount: Number(formatUnits(data[4], TOKEN_DECIMAL)),
        tokenClaimed: Number(formatUnits(data[5], TOKEN_DECIMAL)),
        vestingLastTime: Number(data[6]),
    }
}

export function usePresaleEvm() {
    const { address, chainId, isConnected } = useAccount();
    const [evmTransactionPending, setEvmTransactionPending] = useState(false);
    const [evmClaimLoading, setEvmClaimLoading] = useState(false);
    const [approveAmount, setApproveAmount] = useState(0);
    const [evm_stageNumber, setStageNumber] = useState(0);


    const [ethSaleInfo, setEthSaleInfo] = useState(DEFAULT_SALE_INFO)
    const [bscSaleInfo, setBscSaleInfo] = useState(DEFAULT_SALE_INFO)

    const [ethReferrerInfo, setEthReferrerInfo] = useState(DEFAULT_REFERRER_INFO)
    const [bscReferrerInfo, setBscReferrerInfo] = useState(DEFAULT_REFERRER_INFO)

    const [ethUserTotalInfo, setEthUserTotalInfo] = useState(DEFAULT_USER_INFO)
    const [bscUserTotalInfo, setBscUserTotalInfo] = useState(DEFAULT_USER_INFO)

    const [ethUserStageInfo, setEthUserStageInfo] = useState<{ usdcAmount: number; usdtAmount: number; nativeAmount: number; tokenAmount: number; bonusAmount: number; tokenClaimed: number; vestingLastTime: number; }[]>([]);
    const [bscUserStageInfo, setBscUserStageInfo] = useState<{ usdcAmount: number; usdtAmount: number; nativeAmount: number; tokenAmount: number; bonusAmount: number; tokenClaimed: number; vestingLastTime: number; }[]>([]);

    const [ethStageInfo, setEthStageInfo] = useState(DEFAULT_STAGE_INFO)
    const [bscStageInfo, setBscStageInfo] = useState(DEFAULT_STAGE_INFO)

    const approveAsset = async (chosenChainId: number, tokenAddress: string, approvingAmount: bigint) => {
        setEvmTransactionPending(true);
        try {
            setApproveAmount(1000000);
            const result = await writeContract(config, {
                abi: TokenAbi,
                address: tokenAddress as `0x${string}`,
                functionName: 'approve',
                args: [EVM_PRESALE_ADDRESS[chosenChainId] as `0x${string}`, approvingAmount],
            });
        } catch (error) {
            setApproveAmount(0);
            console.error("Approve transaction failed:", error);
            toast.error("Approve transaction failed! Please try again.");
        } finally {
            setEvmTransactionPending(false); // Ensures the pending state is reset even if an error occurs
        }
    }

    const buyTokenWithEthOnEvm = async (chosenChainId: number, quoteAmount: number) => {
        if (!address) {
            toast.warning("Wallet is not connected!");
            return;
        }

        setEvmTransactionPending(true);

        try {
            let referrer = address;
            if (cookies.get("eref")) {
                if (isAddress(rot13(cookies.get("eref")))) {
                    referrer = rot13(cookies.get("eref")) as `0x${string}`;
                }
            }
            const result = await writeContract(config, {
                abi: PresaleAbi,
                address: EVM_PRESALE_ADDRESS[chosenChainId] as `0x${string}`,
                functionName: 'buy',
                args: [referrer],
                value: parseEther(quoteAmount.toString())
            });
            const transactionReceipt = await waitForTransactionReceipt(config, {
                hash: result,
            })
            toast.success("Transaction successful!");
        } catch (error) {
            console.error("Buy transaction failed:", error);
            toast.error("Buy transaction failed! Please try again.");
        } finally {
            setEvmTransactionPending(false); // Ensures the pending state is reset even if an error occurs
        }
    };

    const buyTokenWithUsdcOnEvm = async (chosenChainId: number, usdcAmount: number) => {
        if (!address) {
            toast.warning("Wallet is not connected!");
            return;
        }

        setEvmTransactionPending(true);

        try {
            let referrer = address;
            if (cookies.get("eref")) {
                if (isAddress(rot13(cookies.get("eref")))) {
                    referrer = rot13(cookies.get("eref")) as `0x${string}`;
                }
            }
            const result = await writeContract(config, {
                abi: PresaleAbi,
                address: EVM_PRESALE_ADDRESS[chosenChainId] as `0x${string}`,
                functionName: 'buyWithUsdc',
                args: [parseUnits(usdcAmount.toString(), EVM_USDC_ADDRESS[chosenChainId].decimals), referrer],
            });
            console.log('debug buy result::', result)
            const transactionReceipt = await waitForTransactionReceipt(config, {
                hash: result,
            })
            toast.success("BuyWithUsdc transaction successful!");
        } catch (error) {
            console.error("BuyWithUsdc transaction failed:", error);
            toast.error("BuyWithUsdc transaction failed! Please try again.");
        } finally {
            setEvmTransactionPending(false); // Ensures the pending state is reset even if an error occurs
        }
    };

    const buyTokenWithUsdtOnEvm = async (chosenChainId: number, usdtAmount: number) => {
        if (!address) {
            toast.warning("Wallet is not connected!");
            return;
        }

        setEvmTransactionPending(true);

        try {
            let referrer = address;
            if (cookies.get("eref")) {
                if (isAddress(rot13(cookies.get("eref")))) {
                    referrer = rot13(cookies.get("eref")) as `0x${string}`;
                }
            }
            const result = await writeContract(config, {
                abi: PresaleAbi,
                address: EVM_PRESALE_ADDRESS[chosenChainId] as `0x${string}`,
                functionName: 'buyWithUsdt',
                args: [parseUnits(usdtAmount.toString(), EVM_USDT_ADDRESS[chosenChainId].decimals), referrer],
            });
            const transactionReceipt = await waitForTransactionReceipt(config, {
                hash: result,
            })
            toast.success("BuyWithUsdt transaction successful!");
        } catch (error) {
            console.error("BuyWithUsdt transaction failed:", error);
            toast.error("BuyWithUsdt transaction failed! Please try again.");
        } finally {
            setEvmTransactionPending(false); // Ensures the pending state is reset even if an error occurs
        }
    };

    const refferClaimOnEvm = async (chosenChainId: number) => {
        if (!address) {
            toast.warning("Wallet is not connected!");
            return;
        }
        setEvmTransactionPending(true);

        try {
            let referrer = address;
            if (cookies.get("eref")) {
                if (isAddress(rot13(cookies.get("eref")))) {
                    referrer = rot13(cookies.get("eref")) as `0x${string}`;
                }
            }
            const result = await writeContract(config, {
                abi: PresaleAbi,
                address: EVM_PRESALE_ADDRESS[chosenChainId] as `0x${string}`,
                functionName: 'referrerClaim',
                args: [],
            });
            const transactionReceipt = await waitForTransactionReceipt(config, {
                hash: result,
            })
            toast.success("Referral claim successful!");
        } catch (error) {
            console.error("Referral claim failed", error);
            toast.error("Referral claim successful! Please try again.");
        } finally {
            setEvmTransactionPending(false); // Ensures the pending state is reset even if an error occurs
        }
    };

    // Get the stage number for a specific chain
    async function getStageNumberForChain(targetChainId: number): Promise<number> {
        try {
            const stageNumberData = await readContract(config, {
                abi: PresaleAbi,
                address: EVM_PRESALE_ADDRESS[targetChainId] as `0x${string}`,
                functionName: 'stageNumber',
                args: [],
            });
            return Number(stageNumberData);
        } catch (error) {
            console.error("Error fetching stage number data for chain", targetChainId, error);
            return 0;
        }
    }

    // Get stage numbers for all supported chains
    async function getAllStageNumbers(): Promise<number> {
        const supportedChains = [isMainnet ? 1 : 11155111, isMainnet ? 56 : 97];
        
        for (const chainId of supportedChains) {
            try {
                const stageNumber = await getStageNumberForChain(chainId);
                if (stageNumber > 0) {
                    return stageNumber;
                }
            } catch (error) {
                console.error(`Failed to fetch stage number for chain ${chainId}`, error);
            }
        }
        
        return 0;
    }
    useEffect(() => {
        getAllStageNumbers().then(result => setStageNumber(result));
    }, []);

    async function fetchMultichainInfo(
        stageNumber: number,
        chainData: readonly ChainItem[]
    ): Promise<void> {
        try {
            for (const chain of chainData) {
                const decimals = {
                    usdc: EVM_USDC_ADDRESS[chain.addressKey].decimals,
                    usdt: EVM_USDT_ADDRESS[chain.addressKey].decimals,
                }
                const result = await multicall(chain.config, {
                    contracts: [
                        {
                            address: EVM_PRESALE_ADDRESS[chain.addressKey] as `0x${string}`,
                            abi: PresaleAbi,
                            functionName: 'stageInfo',
                            args: [BigInt(stageNumber - 1)],
                        },
                        {
                            address: EVM_PRESALE_ADDRESS[chain.addressKey] as `0x${string}`,
                            abi: PresaleAbi,
                            functionName: 'totalTokensSold',
                            args: [],
                        },
                        {
                            address: EVM_PRESALE_ADDRESS[chain.addressKey] as `0x${string}`,
                            abi: PresaleAbi,
                            functionName: 'totalDepositedBalance',
                            args: [],
                        },
                        {
                            address: EVM_PRESALE_ADDRESS[chain.addressKey] as `0x${string}`,
                            abi: PresaleAbi,
                            functionName: 'totalDepositedUsdcBalance',
                            args: [],
                        },
                        {
                            address: EVM_PRESALE_ADDRESS[chain.addressKey] as `0x${string}`,
                            abi: PresaleAbi,
                            functionName: 'totalDepositedUsdtBalance',
                            args: [],
                        },
                        {
                            address: EVM_PRESALE_ADDRESS[chain.addressKey] as `0x${string}`,
                            abi: PresaleAbi,
                            functionName: 'getWnativePrice',
                            args: [],
                        },

                    ],
                })
                // console.log('debug multichainInfo::', chain.label, result)
                if (result.every(r => r.status === 'success')) {
                    const [stageInfo] = result

                    chain.setSale(parseSaleInfo(result, decimals))
                    const rawData: bigint[] = stageInfo.result
                        ? stageInfo.result.slice(0, 4) as bigint[] // Get only the first 5 bigint values
                        : BIG_ZERO5;
                    const isPaused: boolean = stageInfo.result?.[4] ?? false;
                    chain.setStageInfo(parseStageInfo(rawData, isPaused));
                }
            }
        } catch (err) {
            console.error('Failed to fetch multi-chain data:', err)
        }
    }

    async function fetchMultichainUserInfo(
        stageNumber: number,
        chainData: readonly ChainItem[]
    ): Promise<void> {
        try {
            for (const chain of chainData) {
                const decimals = {
                    usdc: EVM_USDC_ADDRESS[chain.addressKey].decimals,
                    usdt: EVM_USDT_ADDRESS[chain.addressKey].decimals,
                }

                const result = await multicall(chain.config, {
                    contracts: [
                        {
                            address: EVM_PRESALE_ADDRESS[chain.addressKey] as `0x${string}`,
                            abi: PresaleAbi,
                            functionName: 'getUserTotalInfo',
                            args: [address as `0x${string}`],
                        },
                        {
                            address: EVM_PRESALE_ADDRESS[chain.addressKey] as `0x${string}`,
                            abi: PresaleAbi,
                            functionName: 'getUserTotalClaimableAmount',
                            args: [address as `0x${string}`],
                        },
                        {
                            address: EVM_PRESALE_ADDRESS[chain.addressKey] as `0x${string}`,
                            abi: PresaleAbi,
                            functionName: 'referralInfo',
                            args: [address as `0x${string}`],
                        },
                    ],
                })

                if (result.every(r => r.status === 'success')) {
                    const [userInfo, userTotalClaimable, refInfo] = result

                    const userInfoValues = userInfo.status === 'success'
                        ? [...userInfo.result, userTotalClaimable.result ?? BigInt(0)]
                        : BIG_ZERO7
                    chain.setRef(parseReferrerInfo([...refInfo.result ?? BIG_ZERO3], decimals))
                    chain.setUser(parseUserTotalInfo(userInfoValues, decimals))
                }

                if (stageNumber == 8) {
                    const userInfoCalls = Array.from({ length: 8 }, (_, i) => ({
                        address: EVM_PRESALE_ADDRESS[chain.addressKey] as `0x${string}`,
                        abi: PresaleAbi,
                        functionName: 'userInfo',
                        args: [address as `0x${string}`, i],
                    }))
                    const userDetailResults = await multicall(chain.config, {
                        contracts: userInfoCalls as any,
                    });
                    const userStageInfo = userDetailResults.map((res, index) => {
                        if (res.status === 'success') {
                            const resultArray = Array.isArray(res.result) ? [...res.result] : BIG_ZERO7;
                            // const [usdcAmount, usdtAmount, nativeAmount, tokenAmount, bonusAmount, tokenClaimed, vestingLastTime] = resultArray as bigint[];
                            // console.log('debug index, ', index, resultArray)
                            return parseUserStageInfo(resultArray, decimals)
                        } else {
                            return parseUserStageInfo(BIG_ZERO7, decimals)
                            //   return {
                            //     stage: index,
                            //     usdcAmount: BigInt(0),
                            //     usdtAmount: BigInt(0),
                            //     nativeAmount: BigInt(0),
                            //     tokenAmount: BigInt(0),
                            //     bonusAmount: BigInt(0),
                            //     tokenClaimed: BigInt(0),
                            //     vestingLastTime: BigInt(0),
                            //   };
                        }
                    });
                    chain.setUserDetail(userStageInfo)
                }
            }
        } catch (err) {
            console.error('Failed to fetch multi-chain data:', err)
        }
    }

    useEffect(() => {
        // console.log('debug stageNum::', evm_stageNumber)
        const chainData = [
            {
                label: 'eth',
                config: isMainnet ? mainnetConfig : sepoliaConfig,
                addressKey: isMainnet ? 1 : 11155111,
                setSale: setEthSaleInfo,
                setRef: setEthReferrerInfo,
                setUser: setEthUserTotalInfo,
                setUserDetail: setEthUserStageInfo,
                setStageInfo: setEthStageInfo
            },
            {
                label: 'bsc',
                config: isMainnet ? bscConfig : bscTestnetConfig,
                addressKey: isMainnet ? 56 : 97,
                setSale: setBscSaleInfo,
                setRef: setBscReferrerInfo,
                setUser: setBscUserTotalInfo,
                setUserDetail: setBscUserStageInfo,
                setStageInfo: setBscStageInfo
            },
        ]
        if (evm_stageNumber >= 1) {
            fetchMultichainInfo(evm_stageNumber, chainData)
        }
        if (address && evm_stageNumber >= 1) {
            fetchMultichainUserInfo(evm_stageNumber, chainData)
        }

    }, [address, chainId, evm_stageNumber, evmTransactionPending, isConnected, evmClaimLoading])

    return {
        approveAmount,
        evmTransactionPending,
        evm_stageNumber,

        // Added part
        bscSaleInfo,
        bscUserTotalInfo,
        bscReferrerInfo,
        ethSaleInfo,
        ethUserTotalInfo,
        ethReferrerInfo,
        ethUserStageInfo,
        bscUserStageInfo,
        evmClaimLoading,
        setEvmClaimLoading,
        approveAsset,
        buyTokenWithEthOnEvm,
        buyTokenWithUsdcOnEvm,
        buyTokenWithUsdtOnEvm,
        refferClaimOnEvm
    };
}