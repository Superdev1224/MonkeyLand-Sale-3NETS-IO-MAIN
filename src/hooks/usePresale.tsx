import {
  useAnchorWallet,
  useConnection,
  useWallet,
} from "@solana/wallet-adapter-react";
import { useEffect, useMemo, useState } from "react";

import * as anchor from "@project-serum/anchor";

import IDL from "../idl/token_presale.json";
import IDL_DEV from "../idl/token_presale_dev.json";
import { findProgramAddressSync } from "@project-serum/anchor/dist/cjs/utils/pubkey";
import {
  PRESALE_AUTHORITY,
  PRESALE_PROGRAM_PUBKEY,
  PRESALE_SEED,
  PRESALE_RESERVE_SEED,
  VESTING_SEED,
  TOKEN_DECIMAL,
  TOKEN_PUBKEY,
  USER_SEED,
  ESCROW_SEED,
  SOL_ADDRESS,
  OWNER_WALLET,
  USDC_ADDRESS,
  USDT_ADDRESS,
  USDC_USDT_DECIMAL,
  SALE_CAP_DECIMAL,
  REFFERAL_SEED,
  SOL_DECIMALS,
  DEFAULT_PUBKEY,
  SOL_USD_PRICE_ACCOUNT,
  ECOSYSTEM_SEED,
  isMainnet,
  INITIAL_UNLOCK,
  CLIFF_MONTHS,
  LINEAR_RELEASE,
} from "@/constants/constants";
import { toast } from "react-toastify";
import { SystemProgram, PublicKey, Keypair } from "@solana/web3.js";
import { utf8 } from "@project-serum/anchor/dist/cjs/utils/bytes";
import {
  ASSOCIATED_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
} from "@project-serum/anchor/dist/cjs/utils/token";
import { CreatePresaleInfoProps } from "@/pages/presale";
import Cookies from "universal-cookie";
import rot13, { isSolAddress } from "@/utils/solWeb3";
import { parseUnits } from "viem";

const cookies = new Cookies();

interface ReferralInfoProps {
  referralsCount: number;
  referredSolAmount: number;
  referredUsdcAmount: number;
  referredUsdtAmount: number;
  claimedSolAmount: number;
  claimedUsdcAmount: number;
  claimedUsdtAmount: number;
}

interface UserInfoProps {
  buyQuoteAmount: number;
  buyTokenAmount: number;
  claimedTokenAmount: number;
  roundAmounts: number[];
  roundClaimed: number[];
  vestingLastTime: number[];
  vestingNextIndex: number[];
}

interface PresaleInfoProps {
  pricePerToken: number,
  nextPricePerToken: number,
  stagePurchasedAmount: number,
  startTime: number,
  endTime: number,

  stageNumber: number,
  totalBuyAmount: number,
  totalQuoteAmount: number,
  totalHardCap: number,
  totalSoftCap: number,

  depositedTokenAmount: number,
  minTokenBalancePerWallet: number,
  stagehardcapAmount: number,

}

interface EcosystemInfoProps {
  teamTokenAmount: number,
  liquidityTokenAmount: number,
  marketingTokenAmount: number,
  reserveTokenAmount: number,
  stakingRewardsAmount: number,
  advisorsTokenAmount: number,

  teamTokenClaimed: number,
  liquidityTokenClaimed: number,
  marketingTokenClaimed: number,
  reserveTokenClaimed: number,
  stakingRewardsClaimed: number,
  advisorsTokenClaimed: number,

  teamClaimedTime: number,
  marketingClaimedTime: number,
  reserveClaimedTime: number,
  stakingClaimedTime: number,
  advisorsClaimedTime: number,
}

export default function usePresale() {
  const { publicKey } = useWallet();
  const anchorWallet = useAnchorWallet();
  const { connection } = useConnection();
  const [transactionPending, setTransactionPending] = useState(false);
  const [loading, setLoading] = useState(false);

  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(0);


  const [stageNumber, setStageNumber] = useState(0);
  const [tgeTime, setTgeTime] = useState(0);
  const [walletConnected, setWalletConnected] = useState(false);

  const [referralInfo, setReferralInfo] = useState<ReferralInfoProps>({
    referralsCount: 0,
    referredSolAmount: 0,
    referredUsdcAmount: 0,
    referredUsdtAmount: 0,
    claimedSolAmount: 0,
    claimedUsdcAmount: 0,
    claimedUsdtAmount: 0,
  });

  const [userInfo, setUserInfo] = useState<UserInfoProps>({
    buyQuoteAmount: 0,
    buyTokenAmount: 0,
    claimedTokenAmount: 0,
    roundAmounts: [],
    roundClaimed: [],
    vestingLastTime: [],
    vestingNextIndex: []
  });

  const [presaleInfo, setPresaleInfo] = useState<PresaleInfoProps>({
    pricePerToken: 0,
    nextPricePerToken: 0,
    stagePurchasedAmount: 0,
    startTime: 0,
    endTime: 0,

    stageNumber: 0,
    totalBuyAmount: 0,
    totalQuoteAmount: 0,
    totalHardCap: 0,
    totalSoftCap: 0,

    depositedTokenAmount: 0,
    minTokenBalancePerWallet: 0,
    stagehardcapAmount: 0,
  })

  const [ecosystemInfo, setEcosystemInfo] = useState<EcosystemInfoProps>({
    teamTokenAmount: 0,
    liquidityTokenAmount: 0,
    marketingTokenAmount: 0,
    reserveTokenAmount: 0,
    stakingRewardsAmount: 0,
    advisorsTokenAmount: 0,

    teamTokenClaimed: 0,
    liquidityTokenClaimed: 0,
    marketingTokenClaimed: 0,
    reserveTokenClaimed: 0,
    stakingRewardsClaimed: 0,
    advisorsTokenClaimed: 0,

    teamClaimedTime: 0,
    marketingClaimedTime: 0,
    reserveClaimedTime: 0,
    stakingClaimedTime: 0,
    advisorsClaimedTime: 0,
  })

  const program = useMemo(() => {
    // const wallet = new Wallet(new Keypair());
    if (anchorWallet) {
      const provider = new anchor.AnchorProvider(
        connection,
        anchorWallet,
        anchor.AnchorProvider.defaultOptions()
      );
      return new anchor.Program(!isMainnet ? IDL_DEV as anchor.Idl : IDL as anchor.Idl, PRESALE_PROGRAM_PUBKEY, provider);
    }
  }, [connection, anchorWallet]);

  // Create a dummy read-only wallet (to avoid null issues)
  const dummyWallet = {
    publicKey: PublicKey.default,
    signAllTransactions: async (txs: anchor.web3.Transaction[]) => txs,
    signTransaction: async (tx: anchor.web3.Transaction) => tx,
  };

  const programRead = useMemo(() => {
    // const wallet = new Wallet(new Keypair());
    const provider = new anchor.AnchorProvider(
      connection,
      dummyWallet,
      anchor.AnchorProvider.defaultOptions()
    );
    return new anchor.Program(!isMainnet ? IDL_DEV as anchor.Idl : IDL as anchor.Idl, PRESALE_PROGRAM_PUBKEY, provider);
  }, [connection]);

  useEffect(() => {
    const getVestingInfo = async () => {
      if (programRead && !transactionPending) {
        try {
          setLoading(true);
          const [vesting_info, vesting_bump] = findProgramAddressSync(
            [utf8.encode(VESTING_SEED), PRESALE_AUTHORITY.toBuffer()],
            programRead.programId
          );
          const vestingInfo = await programRead.account.vestingConfig.fetch(vesting_info); // Corrected case
          // console.log(vestingInfo);
        } catch (error) {
          console.log(error);
        } finally {
          setLoading(false);
        }
      }
    };

    const getPresaleInfo = async () => {
      if (programRead && !transactionPending) {
        try {
          setLoading(true);
          const [presale_info, presale_bump] = findProgramAddressSync(
            [utf8.encode(PRESALE_SEED), PRESALE_AUTHORITY.toBuffer()],
            programRead.programId
          );

          const [ecosystem_info, ecosystem_bump] = findProgramAddressSync(
            [utf8.encode(ECOSYSTEM_SEED), PRESALE_AUTHORITY.toBuffer()],
            programRead.programId
          );

          // @ts-ignore
          const _presaleInfo = await programRead.account.presaleInfo.fetch(presale_info);
          const _ecosystemInfo = await programRead.account.ecosystemInfo.fetch(ecosystem_info);

          // console.log('debug presale info raw::', _presaleInfo.stage)
          setStageNumber(_presaleInfo.stage);
          setStartTime(_presaleInfo.startTime.toNumber());
          setEndTime(_presaleInfo.endTime.toNumber());
          setTgeTime(Number(_presaleInfo.tgeTime));
          setPresaleInfo({
            pricePerToken: Number(_presaleInfo.pricePerToken),
            nextPricePerToken: Number(_presaleInfo.pricePerToken) + 5,
            stagePurchasedAmount: Number(_presaleInfo.stagePurchasedAmount) / 10 ** 9,
            startTime: _presaleInfo.startTime.toNumber(),
            endTime: _presaleInfo.endTime.toNumber(),

            stageNumber: _presaleInfo.stage,
            totalBuyAmount: Number(_presaleInfo.soldTokenAmount),
            totalQuoteAmount: Number(_presaleInfo.soldQuoteAmount) / 10 ** 9,
            // entireBuyAmount: Number(_presaleInfo.soldQuoteAmount) / 10 ** 9,
            totalHardCap: Number(_presaleInfo.hardcapAmount) / 10 ** 9,
            totalSoftCap: Number(_presaleInfo.softcapAmount) / 10 ** 9,

            depositedTokenAmount: Number(_presaleInfo.depositedTokenAmount) / 10 ** TOKEN_DECIMAL,
            minTokenBalancePerWallet: Number(_presaleInfo.minTokenAmountPerAddress) / 10 ** TOKEN_DECIMAL,
            stagehardcapAmount: Number(_presaleInfo.stagehardcapAmount) / 10 ** SALE_CAP_DECIMAL,
          })

          setEcosystemInfo({
            teamTokenAmount: Number(_ecosystemInfo.teamTokenAmount) / 10 ** TOKEN_DECIMAL,
            liquidityTokenAmount: Number(_ecosystemInfo.liquidityTokenAmount) / 10 ** TOKEN_DECIMAL,
            marketingTokenAmount: Number(_ecosystemInfo.marketingTokenAmount) / 10 ** TOKEN_DECIMAL,
            reserveTokenAmount: Number(_ecosystemInfo.reserveTokenAmount) / 10 ** TOKEN_DECIMAL,
            stakingRewardsAmount: Number(_ecosystemInfo.stakingRewardsAmount) / 10 ** TOKEN_DECIMAL,
            advisorsTokenAmount: Number(_ecosystemInfo.advisorsTokenAmount) / 10 ** TOKEN_DECIMAL,

            teamTokenClaimed: Number(_ecosystemInfo.teamTokenClaimed) / 10 ** TOKEN_DECIMAL,
            liquidityTokenClaimed: Number(_ecosystemInfo.liquidityTokenClaimed) / 10 ** TOKEN_DECIMAL,
            marketingTokenClaimed: Number(_ecosystemInfo.marketingTokenClaimed) / 10 ** TOKEN_DECIMAL,
            reserveTokenClaimed: Number(_ecosystemInfo.reserveTokenClaimed) / 10 ** TOKEN_DECIMAL,
            stakingRewardsClaimed: Number(_ecosystemInfo.stakingRewardsClaimed) / 10 ** TOKEN_DECIMAL,
            advisorsTokenClaimed: Number(_ecosystemInfo.advisorsTokenClaimed) / 10 ** TOKEN_DECIMAL,

            teamClaimedTime: Number(_ecosystemInfo.teamClaimedTime),
            marketingClaimedTime: Number(_ecosystemInfo.marketingClaimedTime),
            reserveClaimedTime: Number(_ecosystemInfo.reserveClaimedTime),
            stakingClaimedTime: Number(_ecosystemInfo.stakingClaimedTime),
            advisorsClaimedTime: Number(_ecosystemInfo.advisorsClaimedTime),
          })
        } catch (error) {
          console.log(error);
        } finally {
          setLoading(false);
        }
      }
    };

    const getUserInfo = async () => {
      if (program && publicKey && !transactionPending) {
        try {
          setLoading(true);
          const [userInfo, userBump] = findProgramAddressSync(
            [
              utf8.encode(USER_SEED),
              PRESALE_AUTHORITY.toBuffer(),
              publicKey.toBuffer(),
            ],
            program.programId
          );
          // @ts-ignore
          const _info = await program.account.userInfo.fetch(userInfo);
          const nRoundAmounts: number[] = _info.roundAmounts.map(
            (bnAmount: anchor.BN) => Number(bnAmount) / 10 ** TOKEN_DECIMAL
          );
          const nRoundClaimed: number[] = _info.roundClaimed.map(
            (bnClaimed: anchor.BN) => Number(bnClaimed) / 10 ** TOKEN_DECIMAL
          );
          const nVestingLastTime: number[] = _info.vestingLastTime.map(
            (bnVestingTime: anchor.BN) => Number(bnVestingTime)
          );
          const nVestingNextIndex: number[] = _info.vestingNextIndex.map(
            (bnVestingNextIndex: anchor.BN) => Number(bnVestingNextIndex)
          );
          const totalBuyAmount = nRoundAmounts.reduce(
            (acc, value) => acc + value,
            0
          );
          const totalClaimed = nRoundClaimed.reduce(
            (acc, value) => acc + value,
            0
          );
          setUserInfo({
            buyQuoteAmount:
              Number(_info.buyQuoteAmount) / 10 ** SALE_CAP_DECIMAL,
            buyTokenAmount: totalBuyAmount,
            claimedTokenAmount: totalClaimed,
            roundAmounts: nRoundAmounts,
            roundClaimed: nRoundClaimed,
            vestingLastTime: nVestingLastTime,
            vestingNextIndex: nVestingNextIndex
          });
        } catch (error) {
          console.log(error);
        } finally {
          setLoading(false);
        }
      }
    };

    const getReferralInfo = async () => {
      if (program && publicKey && !transactionPending) {
        try {
          setLoading(true);
          const [referral_info, referralBump] = findProgramAddressSync(
            [
              utf8.encode(REFFERAL_SEED),
              PRESALE_AUTHORITY.toBuffer(),
              publicKey.toBuffer(),
            ],
            program.programId
          );
          // @ts-ignore
          const _info = await program.account.referralInfo.fetch(referral_info);
          setReferralInfo({
            referralsCount: Number(_info.referralsCount),
            referredSolAmount: Number(_info.referredSolAmount),
            referredUsdcAmount: Number(_info.referredUsdcAmount),
            referredUsdtAmount: Number(_info.referredUsdtAmount),
            claimedSolAmount: Number(_info.claimedSolAmount),
            claimedUsdcAmount: Number(_info.claimedUsdcAmount),
            claimedUsdtAmount: Number(_info.claimedUsdtAmount),
          });
        } catch (error) {
          console.log(error);
        } finally {
          setLoading(false);
        }
      }
    };

    getVestingInfo();
    getPresaleInfo();
    getUserInfo();
    getReferralInfo();
  }, [publicKey, transactionPending, program, programRead]);

  useEffect(() => {
    if (program && publicKey) {
      setWalletConnected(true);
    } else {
      setWalletConnected(false);
    }
  }, [publicKey, program]);

  const createPresale = async (presaleInfo: CreatePresaleInfoProps) => {
    if (program && publicKey) {
      try {
        setTransactionPending(true);
        const [presale_info, presale_bump] = findProgramAddressSync(
          [utf8.encode(PRESALE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );
        const [presaleReserve, presaleBumpReserve] = findProgramAddressSync(
          [utf8.encode(PRESALE_RESERVE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );
        const [ecosystem_info, ecosystemBump] = findProgramAddressSync(
          [utf8.encode(ECOSYSTEM_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );

        // const bigIntBuyerHardcap = BigInt(
        //   Number(presaleInfo.maxTokenPer * 10 ** TOKEN_DECIMAL).toFixed(0)
        // );
        const bigIntBuyerSoftcap = BigInt(
          Number(presaleInfo.minTokenPer * 10 ** TOKEN_DECIMAL).toFixed(0)
        );
        // In sale program
        // quote_amount != (token_amount / presale_info.price_per_token)
        const tokenPrice = presaleInfo.tokenPrice;
        // const nextTokenPrice = presaleInfo.nextTokenPrice;
        console.log(
          "debug create sale::",
          presaleInfo.startTime,
          presaleInfo.endTime,
          bigIntBuyerSoftcap
        );
        const tx = await program.methods
          .createPresale(
            TOKEN_PUBKEY,
            // new PublicKey(SOL_ADDRESS),
            new PublicKey(USDC_ADDRESS),
            new PublicKey(USDT_ADDRESS),
            new anchor.BN(presaleInfo.softcap * 10 ** SALE_CAP_DECIMAL), // softcap  1000 in USDC
            new anchor.BN(presaleInfo.hardcap * 10 ** SALE_CAP_DECIMAL), // hardcap  10000 in USDC
            new anchor.BN(presaleInfo.stagecap * 10 ** SALE_CAP_DECIMAL), // stage hard cap 1000 in USDC
            // new anchor.BN(bigIntBuyerHardcap.toString()), // maxTokenAmountPerAddress
            new anchor.BN(bigIntBuyerSoftcap.toString()), // minTokenAmountPerAddress
            new anchor.BN(tokenPrice), // price per token
            // new anchor.BN(nextTokenPrice), // price per token
            new anchor.BN(presaleInfo.startTime), // start time
            new anchor.BN(presaleInfo.endTime), // end time
          )
          .accounts({
            presaleInfo: presale_info,
            presaleReservePda: presaleReserve,
            ecosystemInfo: ecosystem_info,
            authority: PRESALE_AUTHORITY,
            // baseAccount: BASE_ACCOUNT,
            systemProgram: SystemProgram.programId,
          })
          .rpc();
        toast.success("Successfully created presale.");
        return true;
      } catch (error: any) {
        console.log(error);
        toast.error(error.toString());
        return false;
      } finally {
        setTransactionPending(false);
      }
    }
  };

  const nextPresale = async (presaleInfo: CreatePresaleInfoProps) => {
    if (program && publicKey) {
      try {
        setTransactionPending(true);
        const [presale_info, presale_bump] = findProgramAddressSync(
          [utf8.encode(PRESALE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );
        const [presaleReserve, presaleBumpReserve] = findProgramAddressSync(
          [utf8.encode(PRESALE_RESERVE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );
        // const tokenPrice = price_per_token * 10 ** TOKEN_DECIMAL;
        const tokenPrice = presaleInfo.tokenPrice;
        // const nextTokenPrice = presaleInfo.nextTokenPrice;
        const tx = await program.methods
          .updatePresale(
            new anchor.BN(tokenPrice), // price per token
            // new anchor.BN(nextTokenPrice), // price per token
            new anchor.BN(presaleInfo.stagecap * 10 ** SALE_CAP_DECIMAL), //stage hard cap in USDC
            new anchor.BN(presaleInfo.startTime), // start time
            new anchor.BN(presaleInfo.endTime), // end time
            new anchor.BN(stageNumber) //stage
          )
          .accounts({
            presaleInfo: presale_info,
            presaleReservePda: presaleReserve,
            authority: PRESALE_AUTHORITY,
            // baseAccount: BASE_ACCOUNT,
            systemProgram: SystemProgram.programId,
          })
          .rpc();
        toast.success("Successfully updated presale.");
        return true;
      } catch (error: any) {
        console.log(error);
        toast.error(error.toString());
        return false;
      } finally {
        setTransactionPending(false);
      }
    }
  };

  // const updateStagePresale = async (presaleInfo: CreatePresaleInfoProps) => {
  //   console.log("debug update stage sale");
  // };

  const updateStagePresale = async (presaleInfo: CreatePresaleInfoProps) => {
    if (program && publicKey) {
      try {
        setTransactionPending(true);
        const [presale_info, presale_bump] = findProgramAddressSync(
          [utf8.encode(PRESALE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );
        const [presaleReserve, presaleBumpReserve] = findProgramAddressSync(
          [utf8.encode(PRESALE_RESERVE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );
        const tokenPrice = presaleInfo.tokenPrice;
        console.log("debug update stage presale::", stageNumber, presale_info);
        const tx = await program.methods
          .updateStagesale(
            new anchor.BN(tokenPrice), // price per token
            new anchor.BN(presaleInfo.stagecap * 10 ** TOKEN_DECIMAL), //stage hard cap in USDC
            new anchor.BN(presaleInfo.startTime), // start time
            new anchor.BN(presaleInfo.endTime), // end time
            new anchor.BN(stageNumber), //stage
            false
          )
          .accounts({
            presaleInfo: presale_info,
            presaleReservePda: presaleReserve,
            presaleAuthority: publicKey,
            systemProgram: SystemProgram.programId,
          })
          .rpc();
        toast.success("Successfully extend presale.");
        return false;
      } catch (error: any) {
        console.log(error);
        toast.error(error.toString());
        return false;
      } finally {
        setTransactionPending(false);
      }
    }
  };

  const depositToken = async (depositTokenAmount: number) => {
    if (program && publicKey) {
      try {
        setTransactionPending(true);
        const [presale_info, presale_bump] = findProgramAddressSync(
          [utf8.encode(PRESALE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );

        const fromAssociatedTokenAccount =
          await anchor.utils.token.associatedAddress({
            mint: TOKEN_PUBKEY,
            owner: publicKey,
          });

        // const toAssociatedTokenAccount = await anchor.utils.token.associatedAddress({
        //   mint: TOKEN_PUBKEY,
        //   owner: presale_info,
        // });

        const presaleAssociatedTokenAccount =
          await anchor.utils.token.associatedAddress({
            mint: TOKEN_PUBKEY,
            owner: presale_info,
          });

        // Use BigInt for large number calculations
        const bnDepositAmount = new anchor.BN(parseUnits(depositTokenAmount.toString(), TOKEN_DECIMAL))
        // const amount = BigInt(1000);
        const tx = await program.methods
          .depositToken
          (bnDepositAmount)
          .accounts({
            mintAccount: TOKEN_PUBKEY,
            authorityAssociatedTokenAccount: fromAssociatedTokenAccount,
            presaleAssociatedTokenAccount: presaleAssociatedTokenAccount,
            presaleInfo: presale_info,
            admin: publicKey,
            rent: anchor.web3.SYSVAR_RENT_PUBKEY,
            systemProgram: anchor.web3.SystemProgram.programId,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            associatedTokenProgram: ASSOCIATED_PROGRAM_ID,
          })
          .rpc();
        toast.success("Successfully deposited token.");
        return false;
      } catch (error: any) {
        console.log(error);
        toast.error(error.toString());
        return false;
      } finally {
        setTransactionPending(false);
      }
    }
  };

  const addEvmSoldTokens = async (evmSoldTokenAmount: number) => {
    if (program && publicKey) {
      try {
        setTransactionPending(true);
        const [presale_info, presale_bump] = findProgramAddressSync(
          [utf8.encode(PRESALE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );

        // Use BigInt for large number calculations
        const bnDepositAmount = new anchor.BN(parseUnits(evmSoldTokenAmount.toString(), TOKEN_DECIMAL))
        // const amount = BigInt(1000);
        const tx = await program.methods
          .addTokensNets(bnDepositAmount)
          .accounts({
            presaleInfo: presale_info,
            admin: publicKey,
            rent: anchor.web3.SYSVAR_RENT_PUBKEY,
            systemProgram: anchor.web3.SystemProgram.programId,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            associatedTokenProgram: ASSOCIATED_PROGRAM_ID,
          })
          .rpc();
        toast.success("Successfully Add Evm Tokens.");
        return false;
      } catch (error: any) {
        console.log(error);
        toast.error(error.toString());
        return false;
      } finally {
        setTransactionPending(false);
      }
    }
  };

  const burnUnSoldTokens = async () => {
    if (program && publicKey) {
      try {
        setTransactionPending(true);
        const [presale_info, presale_bump] = findProgramAddressSync(
          [utf8.encode(PRESALE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );

        const [ecosystem_info, ecosystem_bump] = findProgramAddressSync(
          [utf8.encode(ECOSYSTEM_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );

        const presaleAssociatedTokenAccount =
          await anchor.utils.token.associatedAddress({
            mint: TOKEN_PUBKEY,
            owner: presale_info,
          });

        // const amount = BigInt(1000);
        const tx = await program.methods
          .unsoldTokenBurn()
          .accounts({
            presaleTokenMintAccount: TOKEN_PUBKEY,
            presalePresaleTokenAssociatedTokenAccount: presaleAssociatedTokenAccount,
            presaleInfo: presale_info,
            ecosystemInfo: ecosystem_info,
            admin: publicKey,
            rent: anchor.web3.SYSVAR_RENT_PUBKEY,
            systemProgram: anchor.web3.SystemProgram.programId,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            associatedTokenProgram: ASSOCIATED_PROGRAM_ID,
          })
          .rpc();
        toast.success("Successfully Burn UnSold Tokens.");
        return false;
      } catch (error: any) {
        console.log(error);
        toast.error(error.toString());
        return false;
      } finally {
        setTransactionPending(false);
      }
    }
  };

  const withdrawSol = async () => {
    if (program && publicKey) {
      try {
        setTransactionPending(true);
        const [presale_info, presale_bump] = findProgramAddressSync(
          [utf8.encode(PRESALE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );
        const [presaleReserve, presaleBumpReserve] = findProgramAddressSync(
          [utf8.encode(PRESALE_RESERVE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );

        const fromAssociatedTokenAccount =
          await anchor.utils.token.associatedAddress({
            mint: TOKEN_PUBKEY,
            owner: publicKey,
          });

        const toAssociatedTokenAccount =
          await anchor.utils.token.associatedAddress({
            mint: TOKEN_PUBKEY,
            owner: presale_info,
          });

        // Use BigInt for large number calculations
        const accountInfo = await connection.getAccountInfo(
          new PublicKey(PRESALE_PROGRAM_PUBKEY)
        );

        const tx = await program.methods
          .withdrawSol()
          .accounts({
            presaleReservePda: presaleReserve,
            authority: OWNER_WALLET,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .rpc();
        toast.success("Successfully withdrawed sol.");
        return false;
      } catch (error: any) {
        console.log(error);
        toast.error(error.toString());
        return false;
      } finally {
        setTransactionPending(false);
      }
    }
  };

  const withdrawUsdc = async () => {
    if (program && publicKey) {
      try {
        setTransactionPending(true);
        const [presale_info, presale_bump] = findProgramAddressSync(
          [utf8.encode(PRESALE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );

        const ownerUsdcATA =
          await anchor.utils.token.associatedAddress({
            mint: new PublicKey(USDC_ADDRESS),
            owner: publicKey,
          });

        const presaleUsdcATA =
          await anchor.utils.token.associatedAddress({
            mint: new PublicKey(USDC_ADDRESS),
            owner: presale_info,
          });

        console.log(presale_info.toBase58(), presaleUsdcATA.toBase58(), ownerUsdcATA.toBase58())
        const tx = await program.methods
          .withdrawUsdc()
          .accounts({
            presaleInfo: presale_info,
            usdcToken: new PublicKey(USDC_ADDRESS),
            presaleUsdcTokenAccount: presaleUsdcATA,
            ownerUsdc: ownerUsdcATA,
            authority: OWNER_WALLET,
            rent: anchor.web3.SYSVAR_RENT_PUBKEY,
            systemProgram: anchor.web3.SystemProgram.programId,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            associatedTokenProgram: ASSOCIATED_PROGRAM_ID,
          })
          .rpc();
        toast.success("Successfully Withdraw USDC.");
        return false;
      } catch (error: any) {
        console.log(error);
        toast.error(error.toString());
        return false;
      } finally {
        setTransactionPending(false);
      }
    }
  };

  const withdrawUsdt = async () => {
    if (program && publicKey) {
      try {
        setTransactionPending(true);
        const [presale_info, presale_bump] = findProgramAddressSync(
          [utf8.encode(PRESALE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );

        const ownerUsdtATA =
          await anchor.utils.token.associatedAddress({
            mint: new PublicKey(USDT_ADDRESS),
            owner: publicKey,
          });

        const presaleUsdtATA =
          await anchor.utils.token.associatedAddress({
            mint: new PublicKey(USDT_ADDRESS),
            owner: presale_info,
          });

        const tx = await program.methods
          .withdrawUsdt()
          .accounts({
            presaleInfo: presale_info,
            usdtToken: new PublicKey(USDT_ADDRESS),
            presaleUsdtTokenAccount: presaleUsdtATA,
            ownerUsdt: ownerUsdtATA,
            authority: OWNER_WALLET,
            rent: anchor.web3.SYSVAR_RENT_PUBKEY,
            systemProgram: anchor.web3.SystemProgram.programId,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            associatedTokenProgram: ASSOCIATED_PROGRAM_ID,
          })
          .rpc();
        toast.success("Successfully Withdraw USDT");
        return false;
      } catch (error: any) {
        console.log(error);
        toast.error(error.toString());
        return false;
      } finally {
        setTransactionPending(false);
      }
    }
  };

  const buyTokenWithSol = async (solBalance: number, tokenBalance: number) => {
    if (program && publicKey) {
      try {
        setTransactionPending(true);
        const [presaleInfo, presaleBump] = findProgramAddressSync(
          [utf8.encode(PRESALE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );

        const [presaleReserve, presaleBumpReserve] = findProgramAddressSync(
          [utf8.encode(PRESALE_RESERVE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );
        const [userInfo, userBump] = findProgramAddressSync(
          [
            utf8.encode(USER_SEED),
            PRESALE_AUTHORITY.toBuffer(),
            publicKey.toBuffer(),
          ],
          program.programId
        );
        let referrer = publicKey;
        try {
          if (cookies.get("sref")) {
            console.log('debug cookie get::', cookies.get("sref"), rot13(cookies.get("sref")))
            if (isSolAddress(rot13(cookies.get("sref")))) {
              const ref = rot13(cookies.get("sref"));
              referrer = new PublicKey(ref);
            }
          }
          console.log('debug cookie sref::', referrer.toBase58())
          // @ts-ignore
          const _fUserInfo = await program.account.userInfo.fetch(userInfo);
          if (
            _fUserInfo.referrer.toBase58() !== DEFAULT_PUBKEY.toBase58() &&
            _fUserInfo.referrer.toBase58() !== publicKey.toBase58()
          ) {
            console.log(
              "SOL userinfo referrer::",
              _fUserInfo.referrer.toBase58()
            );
            referrer = _fUserInfo.referrer;
          }
        } catch (error) {
          // console.log("debug fetching usdc referrera::", error);
        }

        const [referralInfo, referralBump] = findProgramAddressSync(
          [
            utf8.encode(REFFERAL_SEED),
            PRESALE_AUTHORITY.toBuffer(),
            referrer.toBuffer(),
          ],
          program.programId
        );
        // Use BigInt for large number calculations
        const bigIntTokenAmount = BigInt(
          Number(tokenBalance * 10 ** TOKEN_DECIMAL).toFixed(0)
        );

        const bigIntSolAmount = BigInt(
          Number(solBalance * 10 ** SOL_DECIMALS).toFixed(0)
        );

        const buyAccounts = !isMainnet ? {
          presaleInfo,
          presaleReservePda: presaleReserve,
          presaleAuthority: PRESALE_AUTHORITY,
          userInfo,
          referralInfo,
          referrerAccount: referrer,
          // priceUpdate: SOL_USD_PRICE_ACCOUNT,
          // baseAccount: BASE_ACCOUNT,
          buyer: publicKey,
          rent: anchor.web3.SYSVAR_RENT_PUBKEY,
          systemProgram: anchor.web3.SystemProgram.programId,
          tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_PROGRAM_ID,
        } : {
          presaleInfo,
          presaleReservePda: presaleReserve,
          presaleAuthority: PRESALE_AUTHORITY,
          userInfo,
          referralInfo,
          referrerAccount: referrer,
          priceUpdate: SOL_USD_PRICE_ACCOUNT,
          // baseAccount: BASE_ACCOUNT,
          buyer: publicKey,
          rent: anchor.web3.SYSVAR_RENT_PUBKEY,
          systemProgram: anchor.web3.SystemProgram.programId,
          tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_PROGRAM_ID,
        }
        const tx = await program.methods
          .buyTokenWithsol(
            // new anchor.BN(bigIntTokenAmount.toString()), // token amount
            new anchor.BN(bigIntSolAmount.toString()), // sol amount = token amount * pricePerToken
            stageNumber
          )
          .accounts(buyAccounts)
          .rpc();
        toast.success("Token purchase was successful.");
        return false;
      } catch (error: any) {
        console.log(error);
        toast.error(error.toString());
        return;
      } finally {
        setTransactionPending(false);
      }
    }
  };

  const buyTokenWithUsdc = async (
    quoteBalance: number,
    tokenBalance: number
  ) => {
    if (program && publicKey) {
      try {
        setTransactionPending(true);
        const [presaleInfo, presaleBump] = findProgramAddressSync(
          [utf8.encode(PRESALE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );

        const [presaleReserve, presaleBumpReserve] = findProgramAddressSync(
          [utf8.encode(PRESALE_RESERVE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );
        const [userInfo, userBump] = findProgramAddressSync(
          [
            utf8.encode(USER_SEED),
            PRESALE_AUTHORITY.toBuffer(),
            publicKey.toBuffer(),
          ],
          program.programId
        );

        let referrer = publicKey;
        try {
          if (cookies.get("sref")) {
            if (isSolAddress(rot13(cookies.get("sref")))) {
              const ref = rot13(cookies.get("sref"));
              referrer = new PublicKey(ref);
            }
          }
          // @ts-ignore
          const _fUserInfo = await program.account.userInfo.fetch(userInfo);
          if (
            _fUserInfo.referrer.toBase58() !== DEFAULT_PUBKEY.toBase58() &&
            _fUserInfo.referrer.toBase58() !== publicKey.toBase58()
          ) {
            console.log(
              "SOL userinfo referrer::",
              _fUserInfo.referrer.toBase58()
            );
            referrer = _fUserInfo.referrer;
          }
        } catch (error) {
          // console.log("debug fetching usdc referrera::", error);
        }
        const [referralInfo, referralBump] = findProgramAddressSync(
          [
            utf8.encode(REFFERAL_SEED),
            PRESALE_AUTHORITY.toBuffer(),
            referrer.toBuffer(),
          ],
          program.programId
        );

        const buyerUsdcTokenAccunt = await anchor.utils.token.associatedAddress(
          {
            mint: new PublicKey(USDC_ADDRESS),
            owner: publicKey,
          }
        );

        const presaleUsdcTokenAccount =
          await anchor.utils.token.associatedAddress({
            mint: new PublicKey(USDC_ADDRESS),
            owner: presaleInfo,
          });

        // Use BigInt for large number calculations
        const bigIntTokenAmount = BigInt(
          Number(tokenBalance * 10 ** TOKEN_DECIMAL).toFixed(0)
        );

        const bigIntQuoteAmount = BigInt(
          Number(quoteBalance * 10 ** USDC_USDT_DECIMAL).toFixed(0)
        );
        console.log('debug buy in USDC::', {
          tokenBalance,
          quoteBalance,
          stageNumber,
          bigIntTokenAmount: bigIntTokenAmount.toString(),
          bigIntQuoteAmount: bigIntQuoteAmount.toString(),
          buyerUsdcTokenAccunt: buyerUsdcTokenAccunt.toBase58(),
          presaleUsdcTokenAccount: presaleUsdcTokenAccount.toBase58(),
          userInfo: userInfo.toBase58(),
          referrer: referrer.toBase58()
        });
        // const { events, raw } = await program.methods
        //   .buyTokenWithusdc(
        //     new anchor.BN(bigIntTokenAmount.toString()), // token amount
        //     new anchor.BN(bigIntQuoteAmount.toString()), // quote amount in USDC
        //     stageNumber
        //   )
        //   .accounts({
        //     presaleInfo,
        //     presaleAuthority: PRESALE_AUTHORITY,
        //     buyerUsdcTokenAccount: buyerUsdcTokenAccunt,
        //     usdcToken: new PublicKey(USDC_ADDRESS),
        //     presaleUsdcTokenAccount: presaleUsdcTokenAccunt,
        //     userInfo,
        //     referralInfo,
        //     referrerAccount: referrer,
        //     buyer: publicKey,
        //     rent: anchor.web3.SYSVAR_RENT_PUBKEY,
        //     systemProgram: anchor.web3.SystemProgram.programId,
        //     tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
        //     associatedTokenProgram: ASSOCIATED_PROGRAM_ID,
        //   })
        //   .simulate(); // <--- simulate instead of rpc
        // console.log('debug sim::', events, raw)
        const tx = await program.methods
          .buyTokenWithusdc(
            new anchor.BN(bigIntTokenAmount.toString()), // token amount
            new anchor.BN(bigIntQuoteAmount.toString()), // sol amount = token amount * pricePerToken
            stageNumber
          )
          .accounts({
            presaleInfo,
            presaleAuthority: PRESALE_AUTHORITY,
            buyerUsdcTokenAccount: buyerUsdcTokenAccunt,
            usdcToken: new PublicKey(USDC_ADDRESS),
            presaleUsdcTokenAccount: presaleUsdcTokenAccount,
            userInfo,
            // baseAccount: BASE_ACCOUNT,
            referralInfo,
            referrerAccount: referrer,
            buyer: publicKey,
            rent: anchor.web3.SYSVAR_RENT_PUBKEY,
            systemProgram: anchor.web3.SystemProgram.programId,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            associatedTokenProgram: ASSOCIATED_PROGRAM_ID,
          })
          .rpc();
        toast.success("Token purchase was successful.");
        return false;
      } catch (error: any) {
        console.error("USDC purchase error:", error);
        // More specific error messages
        if (error.toString().includes("0x1")) {
          toast.error("Transaction failed: Insufficient balance or missing token account. Please ensure you have enough USDC and your token account is properly set up.");
        } else if (error.toString().includes("0x11")) {
          toast.error("Transaction failed: Invalid instruction or account mismatch.");
        } else {
          toast.error(`USDC purchase failed: ${error.toString()}`);
        }
        return;
      } finally {
        setTransactionPending(false);
      }
    }
  };

  const buyTokenWithUsdt = async (
    quoteBalance: number,
    tokenBalance: number
  ) => {
    if (program && publicKey) {
      try {
        setTransactionPending(true);
        const [presaleInfo, presaleBump] = findProgramAddressSync(
          [utf8.encode(PRESALE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );

        const [presaleReserve, presaleBumpReserve] = findProgramAddressSync(
          [utf8.encode(PRESALE_RESERVE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );
        const [userInfo, userBump] = findProgramAddressSync(
          [
            utf8.encode(USER_SEED),
            PRESALE_AUTHORITY.toBuffer(),
            publicKey.toBuffer(),
          ],
          program.programId
        );
        let referrer = publicKey;
        try {
          if (cookies.get("sref")) {
            if (isSolAddress(rot13(cookies.get("sref")))) {
              const ref = rot13(cookies.get("sref"));
              referrer = new PublicKey(ref);
            }
          }
          // @ts-ignore
          const _fUserInfo = await program.account.userInfo.fetch(userInfo);
          if (
            _fUserInfo.referrer.toBase58() !== DEFAULT_PUBKEY.toBase58() &&
            _fUserInfo.referrer.toBase58() !== publicKey.toBase58()
          ) {
            console.log(
              "SOL userinfo referrer::",
              _fUserInfo.referrer.toBase58()
            );
            referrer = _fUserInfo.referrer;
          }
        } catch (error) {
          // console.log("debug fetching usdc referrera::", error);
        }
        const [referralInfo, referralBump] = findProgramAddressSync(
          [
            utf8.encode(REFFERAL_SEED),
            PRESALE_AUTHORITY.toBuffer(),
            referrer.toBuffer(),
          ],
          program.programId
        );
        const buyerUsdtTokenAccunt = await anchor.utils.token.associatedAddress(
          {
            mint: new PublicKey(USDT_ADDRESS),
            owner: publicKey,
          }
        );

        const presaleUsdtTokenAccount =
          await anchor.utils.token.associatedAddress({
            mint: new PublicKey(USDT_ADDRESS),
            owner: presaleInfo,
          });

        // Use BigInt for large number calculations
        const bigIntTokenAmount = BigInt(
          Number(tokenBalance * 10 ** TOKEN_DECIMAL).toFixed(0)
        );

        const bigIntQuoteAmount = BigInt(
          Number(quoteBalance * 10 ** USDC_USDT_DECIMAL).toFixed(0)
        );
        console.log('debug buy in USDT::', {
          tokenBalance,
          quoteBalance,
          stageNumber,
          bigIntTokenAmount: bigIntTokenAmount.toString(),
          bigIntQuoteAmount: bigIntQuoteAmount.toString(),
          buyerUsdtTokenAccunt: buyerUsdtTokenAccunt.toBase58(),
          presaleUsdtTokenAccount: presaleUsdtTokenAccount.toBase58(),
          userInfo: userInfo.toBase58(),
          referrer: referrer.toBase58()
        });
        const tx = await program.methods
          .buyTokenWithusdt(
            new anchor.BN(bigIntTokenAmount.toString()), // token amount
            new anchor.BN(bigIntQuoteAmount.toString()), // quote amount = token amount * pricePerToken
            stageNumber
          )
          .accounts({
            presaleInfo,
            presaleAuthority: PRESALE_AUTHORITY,
            buyerUsdtTokenAccount: buyerUsdtTokenAccunt,
            usdtToken: new PublicKey(USDT_ADDRESS),
            presaleUsdtTokenAccount: presaleUsdtTokenAccount,
            userInfo,
            // baseAccount: BASE_ACCOUNT,
            referralInfo,
            referrerAccount: referrer,
            buyer: publicKey,
            rent: anchor.web3.SYSVAR_RENT_PUBKEY,
            systemProgram: anchor.web3.SystemProgram.programId,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            associatedTokenProgram: ASSOCIATED_PROGRAM_ID,
          })
          .rpc();
        toast.success("Token purchase was successful.");
        return false;
      } catch (error: any) {
        console.error("USDT purchase error:", error);
        // More specific error messages
        if (error.toString().includes("0x1")) {
          toast.error("Transaction failed: Insufficient balance or missing token account. Please ensure you have enough USDT and your token account is properly set up.");
        } else if (error.toString().includes("0x11")) {
          toast.error("Transaction failed: Invalid instruction or account mismatch.");
        } else {
          toast.error(`USDT purchase failed: ${error.toString()}`);
        }
        return;
      } finally {
        setTransactionPending(false);
      }
    }
  };

  const claimToken = async () => {
    if (program && publicKey) {
      try {
        setTransactionPending(true);
        const [presaleInfo, presaleBump] = findProgramAddressSync(
          [utf8.encode(PRESALE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );
        const [vestingConfig, vestingBump] = findProgramAddressSync(
          [utf8.encode(VESTING_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );
        const [presaleReserve, presaleBumpReserve] = findProgramAddressSync(
          [utf8.encode(PRESALE_RESERVE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );
        const [userInfo, userBump] = findProgramAddressSync(
          [
            utf8.encode(USER_SEED),
            PRESALE_AUTHORITY.toBuffer(),
            publicKey.toBuffer(),
          ],
          program.programId
        );
        // const userInfo = new PublicKey("CedV6aTBxof9mykbR79eZ1NB2DV9mCz4zvprHfv1QkLq")
        console.log("user info::", userInfo.toBase58());
        const buyerAssociatedTokenAccount =
          await anchor.utils.token.associatedAddress({
            mint: TOKEN_PUBKEY,
            owner: publicKey,
          });

        let referrer = publicKey;
        // @ts-ignore
        const _fUserInfo = await program.account.userInfo.fetch(userInfo);
        if (
          _fUserInfo.referrer.toBase58() !== DEFAULT_PUBKEY.toBase58() &&
          _fUserInfo.referrer.toBase58() !== publicKey.toBase58()
        ) {
          console.log(
            "SOL userinfo referrer::",
            _fUserInfo.referrer.toBase58()
          );
          referrer = _fUserInfo.referrer;
        }
        console.log("debug referer::", referrer.toBase58());
        const [referralInfo, referralBump] = findProgramAddressSync(
          [
            utf8.encode(REFFERAL_SEED),
            PRESALE_AUTHORITY.toBuffer(),
            referrer.toBuffer(),
          ],
          program.programId
        );

        const referrerAssociatedTokenAccount =
          await anchor.utils.token.associatedAddress({
            mint: TOKEN_PUBKEY,
            owner: referrer,
          });

        const presaleAssociatedTokenAccount =
          await anchor.utils.token.associatedAddress({
            mint: TOKEN_PUBKEY,
            owner: presaleInfo,
          });

        console.log(
          "deubg claim Token::",
          buyerAssociatedTokenAccount.toBase58(),
          referrerAssociatedTokenAccount.toBase58(),
          presaleAssociatedTokenAccount.toBase58(),
          userInfo.toBase58(),
          referrer.toBase58(),
          referralInfo.toBase58()
        );
        const tx = await program.methods
          .claimToken()
          .accounts({
            presaleTokenMintAccount: TOKEN_PUBKEY,
            buyerPresaleTokenAssociatedTokenAccount:
              buyerAssociatedTokenAccount,
            presalePresaleTokenAssociatedTokenAccount:
              presaleAssociatedTokenAccount,
            userInfo,
            presaleInfo,
            vestingConfig,
            presaleAuthority: PRESALE_AUTHORITY,
            buyerAuthority: publicKey,
            buyer: publicKey,
            rent: anchor.web3.SYSVAR_RENT_PUBKEY,
            systemProgram: anchor.web3.SystemProgram.programId,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            associatedTokenProgram: ASSOCIATED_PROGRAM_ID,
          })
          .rpc();
        toast.success("Token claim was successful.");
        return false;
      } catch (error: any) {
        console.log(error);
        toast.error(error.toString());
        return false;
      } finally {
        setTransactionPending(false);
      }
    }
  };

  const releaseToken = async () => {
    if (program && publicKey) {
      try {
        setTransactionPending(true);
        const [presaleInfo, presaleBump] = findProgramAddressSync(
          [utf8.encode(PRESALE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );
        const [ecosystemInfo, ecosystemBump] = findProgramAddressSync(
          [utf8.encode(ECOSYSTEM_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );

        const buyerAssociatedTokenAccount =
          await anchor.utils.token.associatedAddress({
            mint: TOKEN_PUBKEY,
            owner: publicKey,
          });
        const presaleAssociatedTokenAccount =
          await anchor.utils.token.associatedAddress({
            mint: TOKEN_PUBKEY,
            owner: presaleInfo,
          });


        const tx = await program.methods
          .withdrawToken()
          .accounts({
            presaleTokenMintAccount: TOKEN_PUBKEY,
            buyerPresaleTokenAssociatedTokenAccount:
              buyerAssociatedTokenAccount,
            presalePresaleTokenAssociatedTokenAccount:
              presaleAssociatedTokenAccount,
            presaleInfo,
            ecosystemInfo,
            presaleAuthority: PRESALE_AUTHORITY,
            buyer: publicKey,
            rent: anchor.web3.SYSVAR_RENT_PUBKEY,
            systemProgram: anchor.web3.SystemProgram.programId,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            associatedTokenProgram: ASSOCIATED_PROGRAM_ID,
          })
          .rpc();
        toast.success("Token released successful.");
        return false;
      } catch (error: any) {
        console.log(error);
        toast.error(error.toString());
        return false;
      } finally {
        setTransactionPending(false);
      }
    }
  };

  const referrerClaim = async () => {
    if (program && publicKey) {
      try {
        setTransactionPending(true);
        const [presale_info, presale_bump] = findProgramAddressSync(
          [utf8.encode(PRESALE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );
        const [presaleReserve, presaleBumpReserve] = findProgramAddressSync(
          [utf8.encode(PRESALE_RESERVE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );

        let referrer = publicKey;
        try {
          if (cookies.get("sref")) {
            if (isSolAddress(rot13(cookies.get("sref")))) {
              const ref = rot13(cookies.get("sref"));
              referrer = new PublicKey(ref);
            }
          }
          // @ts-ignore
          const _fUserInfo = await program.account.userInfo.fetch(userInfo);
          if (
            _fUserInfo.referrer.toBase58() !== DEFAULT_PUBKEY.toBase58() &&
            _fUserInfo.referrer.toBase58() !== publicKey.toBase58()
          ) {
            console.log(
              "SOL userinfo referrer::",
              _fUserInfo.referrer.toBase58()
            );
            referrer = _fUserInfo.referrer;
          }
        } catch (error) {
          // console.log("debug fetching usdc referrera::", error);
        }

        const [referralInfo, referralBump] = findProgramAddressSync(
          [
            utf8.encode(REFFERAL_SEED),
            PRESALE_AUTHORITY.toBuffer(),
            referrer.toBuffer(),
          ],
          program.programId
        );

        const PUBKEY_USDC = new PublicKey(USDC_ADDRESS);
        const PUBKEY_USDT = new PublicKey(USDT_ADDRESS);
        const [presaleUsdcTokenAccount, presaleUsdcTokenAccountBump] =
          findProgramAddressSync(
            [
              presale_info.toBuffer(),
              TOKEN_PROGRAM_ID.toBuffer(),
              PUBKEY_USDC.toBuffer(),
            ],
            ASSOCIATED_PROGRAM_ID
          );

        const [referrerUsdcTokenAccount, referrerUsdcTokenAccountBump] =
          findProgramAddressSync(
            [
              referrer.toBuffer(),
              TOKEN_PROGRAM_ID.toBuffer(),
              PUBKEY_USDC.toBuffer(),
            ],
            ASSOCIATED_PROGRAM_ID
          );

        const [presaleUsdtTokenAccount, presaleUsdtTokenAccountBump] =
          findProgramAddressSync(
            [
              presale_info.toBuffer(),
              TOKEN_PROGRAM_ID.toBuffer(),
              PUBKEY_USDT.toBuffer(),
            ],
            ASSOCIATED_PROGRAM_ID
          );

        const [referrerUsdtTokenAccount, referrerUsdtTokenAccountBump] =
          findProgramAddressSync(
            [
              referrer.toBuffer(),
              TOKEN_PROGRAM_ID.toBuffer(),
              PUBKEY_USDT.toBuffer(),
            ],
            ASSOCIATED_PROGRAM_ID
          );

        const tx = await program.methods
          .referrerClaim()
          .accounts({
            presaleInfo: presale_info,
            presaleReservePda: presaleReserve,
            presaleAuthority: PRESALE_AUTHORITY,
            usdcTokenMint: PUBKEY_USDC,
            presaleUsdcTokenAccount: presaleUsdcTokenAccount,
            referrerUsdcAccount: referrerUsdcTokenAccount,
            usdtTokenMint: PUBKEY_USDT,
            presaleUsdtTokenAccount: presaleUsdtTokenAccount,
            referrerUsdtAccount: referrerUsdtTokenAccount,
            referralInfo: referralInfo,
            referrer: referrer,
            rent: anchor.web3.SYSVAR_RENT_PUBKEY,
            systemProgram: anchor.web3.SystemProgram.programId,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            associatedTokenProgram: ASSOCIATED_PROGRAM_ID,
          })
          .rpc();
        toast.success("Successfully withdrawed sol.");
        return false;
      } catch (error: any) {
        console.log(error);
        toast.error(error.toString());
        return false;
      } finally {
        setTransactionPending(false);
      }
    }
  };

  const initVesting = async () => {
    if (program && publicKey) {
      try {
        setTransactionPending(true);
        const [vesting_config, vesting_bump] = findProgramAddressSync(
          [utf8.encode(VESTING_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );

        // const amount = BigInt(1000);
        const tx = await program.methods
          .initVesting(
            INITIAL_UNLOCK,
            CLIFF_MONTHS,
            LINEAR_RELEASE
          )
          .accounts({
            vestingConfig: vesting_config,
            authority: PRESALE_AUTHORITY,
            systemProgram: anchor.web3.SystemProgram.programId,
          })
          .rpc();
        toast.success("Successfully Init Vesting.");
        return false;
      } catch (error: any) {
        console.log(error);
        toast.error(error.toString());
        return false;
      } finally {
        setTransactionPending(false);
      }
    }
  };

  const initPresale = async () => {
    if (program && publicKey) {
      try {
        setTransactionPending(true);
        const [presaleInfo, presaleBump] = findProgramAddressSync(
          [utf8.encode(PRESALE_SEED), PRESALE_AUTHORITY.toBuffer()],
          program.programId
        );

        const presaleUsdcTokenAccount =
          await anchor.utils.token.associatedAddress({
            mint: new PublicKey(USDC_ADDRESS),
            owner: presaleInfo,
          });

        const presaleUsdtTokenAccount =
          await anchor.utils.token.associatedAddress({
            mint: new PublicKey(USDT_ADDRESS),
            owner: presaleInfo,
          });
        const tx = await program.methods
          .initPresale()
          .accounts({
            presaleUsdcTokenAccount,
            presaleUsdtTokenAccount,
            presaleInfo,
            usdcToken: new PublicKey(USDC_ADDRESS),
            usdtToken: new PublicKey(USDT_ADDRESS),
            authority: PRESALE_AUTHORITY,
            tokenProgram: anchor.utils.token.TOKEN_PROGRAM_ID,
            associatedTokenProgram: ASSOCIATED_PROGRAM_ID,
            systemProgram: anchor.web3.SystemProgram.programId,
            rent: anchor.web3.SYSVAR_RENT_PUBKEY,
          })
          .rpc();
        toast.success("Successfully Init Presale");
        return false;
      } catch (error: any) {
        console.log(error);
        toast.error(error.toString());
        return;
      } finally {
        setTransactionPending(false);
      }
    }
  };

  return {
    createPresale,
    nextPresale,
    updateStagePresale,
    depositToken,
    addEvmSoldTokens,
    burnUnSoldTokens,
    withdrawSol,
    withdrawUsdc,
    withdrawUsdt,
    buyTokenWithSol,
    buyTokenWithUsdc,
    buyTokenWithUsdt,
    claimToken,
    referrerClaim,
    releaseToken,
    initVesting,
    initPresale,
    walletConnected,
    stageNumber,
    startTime,
    endTime,
    tgeTime,
    transactionPending,
    ecosystemInfo,
    presaleInfo,
    referralInfo,
    userInfo,
  };
}
