/* eslint-disable jsx-a11y/alt-text */
/* eslint-disable @next/next/no-img-element */
import { Icon, IconType } from "@/components/icons";
import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import usePresale from "@/hooks/usePresale";
import { useWallet } from "@solana/wallet-adapter-react";
import { CLAIM_SERBER_BASE_URL, CLIFF_MONTHS, DIFF_FRONT_SC_TS, EVM_PRESALE_ADDRESS, INITIAL_UNLOCK, isBackendLive, isMainnet, LINEAR_RELEASE, SALE_CAP_DECIMAL, SOL_ADDRESS, SOL_USDC_RATE, TOKEN_PRICE_DECIMALS, VESTING_CYCLE } from "@/constants/constants";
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

const vestingSchedules = [
  { cliff: 3, linear: 12 },
  { cliff: 3, linear: 12 },
  { cliff: 3, linear: 10 },
  { cliff: 3, linear: 10 },
  { cliff: 3, linear: 8 },
  { cliff: 2, linear: 8 },
  { cliff: 2, linear: 6 },
  { cliff: 2, linear: 6 },
]

function getNextClaimDetails(tge_time: number, round_amounts: number[], round_claimed_amounts: number[], vesting_lastTime: number[], vesting_nextIndex: number[]) {

  const currentTime = Math.floor(Date.now() / 1000);
  const nextClaimTimes = [];
  const vestingEndTimes = [];
  let totalClaimable = 0;
  let nextClaimTime = 0;

  // Check if all vesting_lastTime are 0
  const allVestingTimesZero = vesting_lastTime.every(time => time === 0);
  if (allVestingTimesZero) {
    nextClaimTime = tge_time;
  } else {
    for (let round = 0; round < 8; round++) {
      // Cliff End Time
      const cliffEndTime = tge_time + (CLIFF_MONTHS[round] * VESTING_CYCLE);
      if (vesting_lastTime[round] != 0 && vesting_nextIndex[round] < LINEAR_RELEASE[round]) {
        const roundNextClaimTime = cliffEndTime + (vesting_nextIndex[round] * VESTING_CYCLE);
        nextClaimTimes.push(roundNextClaimTime);
      }
    }
    nextClaimTime = Math.min(...nextClaimTimes);
  }

  for (let round = 0; round < 8; round++) {
    const totalAllocation = round_amounts[round];
    const unlockedAtTGE = Math.floor(totalAllocation * INITIAL_UNLOCK[round] / 100 * 1e6) / 1e6;
    const cliffEndTime = tge_time + (CLIFF_MONTHS[round] * VESTING_CYCLE);
    const vestEndTime = cliffEndTime + (LINEAR_RELEASE[round] * VESTING_CYCLE);

    vestingEndTimes.push(vestEndTime);

    // console.log('debug vest next index::', round, nextClaimTime > vestEndTime, nextClaimTime >= cliffEndTime, nextClaimTime, tge_time);
    if (nextClaimTime == tge_time) {
      totalClaimable += unlockedAtTGE;
      continue;
    }

    if (nextClaimTime > vestEndTime) {
      // console.log('debug vest ended index::', round);
      continue;  // No need to add zero explicitly
    }

    if (nextClaimTime >= cliffEndTime) {
      const vesting_index = Math.floor((Math.max(nextClaimTime, currentTime) - cliffEndTime) / VESTING_CYCLE);
      // console.log('debug vest next index==========::', round, vesting_index, vesting_nextIndex[round]);

      if (vesting_index >= vesting_nextIndex[round]) {
        if(vesting_index < LINEAR_RELEASE[round]) {
          const vesting_amount = Math.floor(
            (totalAllocation - unlockedAtTGE) * (vesting_index - vesting_nextIndex[round] + 1) / LINEAR_RELEASE[round] * 1e6
          ) / 1e6;
  
          totalClaimable += vesting_amount;
        } else {
          const vesting_amount = Math.floor(
            (totalAllocation - unlockedAtTGE) * (LINEAR_RELEASE[round] - vesting_nextIndex[round]) / LINEAR_RELEASE[round] * 1e6
          ) / 1e6;
  
          totalClaimable += vesting_amount;
        }
      }
    }
  }

  // console.log('debug next claim time::', nextClaimTime)
  const maxVestEndTime = Math.max(...vestingEndTimes)
  return { nextClaimTime, totalClaimable, maxVestEndTime };
}

function getNextClaimDetails_Opt(
  tge_time: number,
  round_amounts: number[],
  round_claimed_amounts: number[],
  vesting_lastTime: number[],
  vesting_nextIndex: number[]
) {
  const currentTime = Math.floor(Date.now() / 1000);
  const nextClaimTimes: number[] = [];
  const vestingEndTimes: number[] = [];
  let totalClaimable = 0;

  const allVestingTimesZero = vesting_lastTime.every(time => time === 0);

  // First Pass: Collect nextClaimTimes and vestingEndTimes
  for (let round = 0; round < 8; round++) {
    const cliffEnd = tge_time + CLIFF_MONTHS[round] * VESTING_CYCLE;
    const vestEnd = cliffEnd + LINEAR_RELEASE[round] * VESTING_CYCLE;
    vestingEndTimes.push(vestEnd);

    if (!allVestingTimesZero && vesting_lastTime[round] !== 0 && vesting_nextIndex[round] < LINEAR_RELEASE[round]) {
      const roundNextTime = cliffEnd + vesting_nextIndex[round] * VESTING_CYCLE;
      nextClaimTimes.push(roundNextTime);
    }
  }

  const nextClaimTime = allVestingTimesZero
    ? tge_time
    : nextClaimTimes.length > 0
    ? Math.min(...nextClaimTimes)
    : 0;

  // Second Pass: Calculate totalClaimable
  for (let round = 0; round < 8; round++) {
    const allocation = round_amounts[round];
    const unlockedAtTGE = Math.floor(allocation * INITIAL_UNLOCK[round] / 100 * 1e6) / 1e6;
    const cliffEnd = tge_time + CLIFF_MONTHS[round] * VESTING_CYCLE;
    const vestEnd = cliffEnd + LINEAR_RELEASE[round] * VESTING_CYCLE;

    if (nextClaimTime === tge_time) {
      totalClaimable += unlockedAtTGE;
      continue;
    }

    if (nextClaimTime > vestEnd) continue;

    if (nextClaimTime >= cliffEnd) {
      const vestingIndex = Math.floor((Math.max(nextClaimTime, currentTime) - cliffEnd) / VESTING_CYCLE);

      if (vestingIndex >= vesting_nextIndex[round]) {
        const claimableSteps = Math.min(
          vestingIndex - vesting_nextIndex[round] + 1,
          LINEAR_RELEASE[round] - vesting_nextIndex[round]
        );
        const vestingAmount = Math.floor(
          (allocation - unlockedAtTGE) * claimableSteps / LINEAR_RELEASE[round] * 1e6
        ) / 1e6;

        totalClaimable += vestingAmount;
      }
    }
  }

  return {
    nextClaimTime,
    totalClaimable,
    maxVestEndTime: Math.max(...vestingEndTimes),
  };
}


function getNextClaimTimeOnEVM(userData: any[], tgeTime: number) {
  const currentTime = Math.floor(Date.now() / 1000);

  const boughtUserDataOnly = userData
    .map((user, index) => ({ ...user, index })) // add index to each user
    .filter((user) => user.tokenAmount > 0);   // filter based on tokenAmount
  // Check if all vesting_lastTime are 0
  const allVestingTimesZero = boughtUserDataOnly.every((user) => user.vestingLastTime == 0 && user.tokenClaimed == 0);
  if (allVestingTimesZero) {
    return tgeTime;
  }
  const claimTimes = boughtUserDataOnly.map(((user, index) => {
    const { cliff, linear } = vestingSchedules[index];
    const cliffEnd = tgeTime + cliff * VESTING_CYCLE;

    if (user.tokenClaimed == 0) {
      if (currentTime < cliffEnd) {
        return cliffEnd;
      } else if (currentTime < cliffEnd + linear * (VESTING_CYCLE - 1)) {
        const currentIndex = (currentTime - cliffEnd) / VESTING_CYCLE;
        return cliffEnd + (currentIndex - 1) * VESTING_CYCLE;
      } else if (currentTime > cliffEnd + linear * (VESTING_CYCLE - 1)) {
        return cliffEnd + linear * (VESTING_CYCLE - 1);
      }
    }
    if (user.tokenClaimed > 0) {
      if (currentTime < cliffEnd + linear * (VESTING_CYCLE - 1)) {
        const vestingLastTimeInCycle = Math.floor((user.vestingLastTime - cliffEnd) / VESTING_CYCLE);
        return cliffEnd + (vestingLastTimeInCycle + 1) * VESTING_CYCLE;
      } else if (currentTime > cliffEnd + linear * (VESTING_CYCLE - 1)) {
        return cliffEnd + linear * (VESTING_CYCLE - 1);
      }
    }
  }))

  // Return the soonest next claim date
  const validClaimTimes = claimTimes.filter((time) => time !== undefined) as number[];
  if (validClaimTimes.length === 0) {
    return tgeTime; // Return a default date if no valid claim times
  }
  const earliestClaimTime = Math.min(...validClaimTimes);
  console.log('debug claim time::', tgeTime, earliestClaimTime, new Date(earliestClaimTime * 1000).toLocaleString())
  return earliestClaimTime;
}


export default function ClaimLayout() {

  const {
    claimToken,
    transactionPending,
    endTime,
    // buyAmount,
    // quoteAmount,
    userInfo,
    stageNumber,
    tgeTime,
    walletConnected,
  } = usePresale();

  const {
    evm_stageNumber,
    evmTransactionPending,
    ethUserTotalInfo,
    bscUserTotalInfo,
    ethUserStageInfo,
    bscUserStageInfo,
    evmClaimLoading,
    setEvmClaimLoading,
  } = usePresaleEvm();
  const { selectedChain, setSelectedChain } = useSelectChain();
  const { publicKey } = useWallet();
  const [evmTgeTime, setEvmTgeTime] = useState(0);
  // const [loadingClaim, setLoadingClaim] = useState(false);
  const [nextClaimInfo, setNextClaimInfo] = useState({
    nextClaimTime: 0,
    totalClaimable: 0,
    maxVestEndTime: 0
  })

  const [nextClaimInfoOnEvm, setNextClaimInfoOnEvm] = useState({
    nextClaimTimeEth: evmTgeTime,
    nextClaimableEth: 0,
    totalClaimedEth: 0,
    nextClaimTimeBsc: evmTgeTime,
    nextClaimableBsc: 0,
    totalClaimedBsc: 0
  })
  // const [copied, setCopied] = useState(false);
  // const onCopy = () => {
  //   setCopied(true);
  //   window.setTimeout(() => {
  //     setCopied(false);
  //   }, 3000);
  // };

  const onClaimToken = async () => {
    const currentTs = Math.floor(Date.now() / 1000);
    // if(currentTs < nextClaimInfo.nextClaimTime) {
    //   toast.error("Wait till next Claim Time")
    //   return;
    // } else {
    //   await claimToken();
    // }
    await claimToken();
  };

  useEffect(() => {
    // if(stageNumber == 8 && endTime * 1000 > Date.now()) {
    if (stageNumber == 8) {
      const claimInfo = getNextClaimDetails_Opt(tgeTime, userInfo.roundAmounts, userInfo.roundClaimed, userInfo.vestingLastTime, userInfo.vestingNextIndex);
      setNextClaimInfo(claimInfo)
    }
  }, [transactionPending, tgeTime, userInfo])

  useEffect(() => {
    if (evm_stageNumber == 8) {
      const ethNaxtClaimTime = getNextClaimTimeOnEVM(ethUserStageInfo, evmTgeTime);
      const bscNextClaimTime = getNextClaimTimeOnEVM(bscUserStageInfo, evmTgeTime);
      setNextClaimInfoOnEvm({
        nextClaimTimeEth: ethNaxtClaimTime + DIFF_FRONT_SC_TS,
        nextClaimableEth: ethUserTotalInfo.totalClaimableAmount,
        totalClaimedEth: ethUserTotalInfo.totalClaimedAmount,
        nextClaimTimeBsc: bscNextClaimTime + DIFF_FRONT_SC_TS,
        nextClaimableBsc: bscUserTotalInfo.totalClaimableAmount,
        totalClaimedBsc: bscUserTotalInfo.totalClaimedAmount
      })
    }
  }, [evm_stageNumber, evmTgeTime, ethUserStageInfo, bscUserStageInfo, ethUserTotalInfo, bscUserTotalInfo, evmClaimLoading])

  // console.log('debug next info on evm::', nextClaimInfoOnEvm)
  /**
   * This is EVM_PRESALE part perseus patch 2025/03/25
   */
  const { address, chainId } = useAccount();

  // Get the TimeUnit
  async function getTimeUnit(): Promise<number> {
    if (!address || chainId == undefined) {
      return 0;
    }
    try {
      const TimeUnitData = await readContract(config, {
        abi: PresaleAbi,
        address: EVM_PRESALE_ADDRESS[chainId] as `0x${string}`,
        functionName: 'TimeUnit',
        args: [],
      });
      return Number(TimeUnitData);
    } catch (error) {
      console.error("Error fetching TimeUnit", error);
      return 0;
    }
  }
  const [timeUnit, setTimeUnit] = useState(0);

  useEffect(() => {
    getTimeUnit().then(result => setTimeUnit(result));
  }, []);

  // Get the current time
  function getCurrentTime(): number {
    return Math.floor(Date.now() / 1000);
  }

  // Get the TGE Time
  async function getTGE(): Promise<number> {
    if (!address || chainId == undefined) {
      return 0;
    }
    try {
      const TGE = await readContract(config, {
        abi: PresaleAbi,
        address: EVM_PRESALE_ADDRESS[chainId] as `0x${string}`,
        functionName: 'claimStartTime',
        args: [],
      });
      return Number(TGE);
    } catch (error) {
      console.error("Error fetching TimeUnit", error);
      return 0;
    }
  }

  useEffect(() => {
    getTGE().then(result => setEvmTgeTime(result));
  }, []);


  // Get the nextClaimTime: Perseus
  // function nextClaimTime() {
  //   const CliffDays = parseInt(vestingInfo.vestingCliffDays);
  //   const claimStartTime = evmTgeTime;
  //   const cliffInMonth = CliffDays * timeUnit;

  //   if (claimStartTime == 0) return 0;

  //   let elaspeTime = getCurrentTime() - claimStartTime - cliffInMonth;
  //   let index = 0
  //   for (let i = 0; i < 12; i++){
  //     if (elaspeTime < i * timeUnit){
  //       index = i;
  //       break;
  //     } else index = 0;
  //   }
  //   let evm_nextClaimTime = 0;

  //   if (elaspeTime > 0){
  //     index == 0 ? evm_nextClaimTime = claimStartTime + cliffInMonth + 11 * timeUnit : evm_nextClaimTime = claimStartTime + cliffInMonth + index * timeUnit;
  //   } else evm_nextClaimTime = claimStartTime + cliffInMonth;

  //   return evm_nextClaimTime;
  // }

  // useEffect(() =>{
  //   if(!chainId){
  //     nextClaimTime();
  //   }
  // }, [chainId])

  // console.log('nextClaimTime', nextClaimTime());

  // Send the request contained wallet's addresses to the node backend
  const handleClaim = async () => {

    const phantomAddress = publicKey?.toString();

    // console.log('user_evm_address', address);
    // console.log('user_sol_address', phantomAddress);

    const AddressData = {
      user_evm_address: address,
      user_sol_address: phantomAddress
    };

    try {
      const response = await axios.post(
        `${CLAIM_SERBER_BASE_URL}/api/claim`,
        AddressData,
        {
          headers: { 'Content-Type': 'application/json' },
        }
      );

      // Successful response
      if (response.data.evmTransationHash.bsc === null && response.data.evmTransationHash.eth === null) {
        // console.log('claim post: No tokens::', response.data);
        return { success: true, message: "No EVM claimable amount", data: response.data };
      } else {
        // console.log('claim post: EVM Claim successful::', response.data);
        return { success: true, message: "EVM Claim successful", data: response.data };
      }
    } catch (error) {
      // Handle different error types
      let errorMessage = "An unknown error occurred";

      if (axios.isAxiosError(error)) {
        // Axios error (network or 4xx/5xx response)
        errorMessage = error.response?.data?.message || error.message;
        console.error('API Error:', error.response?.data || error.message);
      } else {
        // Non-Axios error
        console.error('Unexpected Error:', error);
      }

      return { success: false, message: errorMessage };
    }
  };

  const handleClaimClick = async () => {
    setEvmClaimLoading(true);
    if (!publicKey) {
      toast.error("Connect the phantom wallet.");
      return;
    }

    const result = await handleClaim();

    if (result.success) {
      // Update UI for success
      toast.success(result.message);
    } else {
      // Show error to user
      toast.error(result.message);
    }
    setEvmClaimLoading(false);
  };

  // console.log('claim-layout getTGE', evmTgeTime);
  // console.log('claim-layout getCurrentTime', getCurrentTime(), bscUserStageInfo, ethUserStageInfo);
  /**
   * perseus patch end 2025/03/25
   */

  return (
    <div className="">
      <section className="info">
        <h2>Welcome to the $MKYL Claim Page!</h2>
        <p>Welcome to the $MKYL Claim Page — claim your unlocked tokens instantly!</p>
        
        <div className="stage-info">
          <div className="flex justify-between">
            <span>Current Stage Number</span>
            <span>{chainId == null ? stageNumber : evm_stageNumber}</span>
          </div>
          <div className="flex justify-between">
            <span>TGE</span>
            <span>
              {(selectedChain == 0 && stageNumber == 8) ? (new Date(tgeTime * 1000).toLocaleString()) :
                ((chainId != null && evm_stageNumber == 8) ? new Date(evmTgeTime * 1000).toLocaleString() :
                  "-- : -- : --")}
            </span>
          </div>
          <div className="flex justify-between">
            <span>My Balance</span>
            <span>
              {userInfo.buyTokenAmount + "/" + ethUserTotalInfo.totalTokenAmount + "/" + bscUserTotalInfo.totalTokenAmount} MKYL
            </span>
          </div>
          <div className="flex justify-between">
            <span>Next Claim Time</span>
            <span>
              {nextClaimInfo.nextClaimTime != 0 && getCurrentTime() > tgeTime ? new Date(nextClaimInfo.nextClaimTime * 1000).toLocaleString(
                undefined, {
                year: 'numeric',
                month: 'numeric',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
                hour12: true,
              }
              ) : "--"} | {" "}
              {getNextClaimTimeOnEVM(ethUserStageInfo, evmTgeTime) != 0 && getCurrentTime() > evmTgeTime ? new Date(nextClaimInfoOnEvm.nextClaimTimeEth * 1000).toLocaleString() : "-- "} | {" "}
              {getNextClaimTimeOnEVM(bscUserStageInfo, evmTgeTime) != 0 && getCurrentTime() > evmTgeTime ? new Date(nextClaimInfoOnEvm.nextClaimTimeBsc * 1000).toLocaleString() : "-- "}
            </span>
          </div>
          <div className="flex justify-between">
            <span>You can claim</span>
            <span>
              {
                ((!Number.isNaN(nextClaimInfo.totalClaimable) && getCurrentTime() > tgeTime ? Math.floor(nextClaimInfo.totalClaimable).toString() : "0")
                  + "/" + (getCurrentTime() > evmTgeTime ? nextClaimInfoOnEvm.nextClaimableEth : "0")
                  + "/" + (getCurrentTime() > evmTgeTime ? nextClaimInfoOnEvm.nextClaimableBsc : "0"))
              }
              {" "} MKYL
            </span>
          </div>
          <div className="flex justify-between">
            <span>Claimed</span>
            <span> {Math.floor(userInfo.claimedTokenAmount).toString() + "/" + nextClaimInfoOnEvm.totalClaimedEth + "/" + nextClaimInfoOnEvm.totalClaimedBsc} MKYL</span>
          </div>
        </div>

        {!walletConnected && (
          <>
            <div className="flex justify-center mt-4">
              <CustomWalletButton />
            </div>
          </>
        )}
        {walletConnected && publicKey && (
          <div className="flex justify-center mt-4">
            <button
              className="btn w-full"
              onClick={() => {
                // Solana Claim
                // onClaimToken();
                // Evm Claim
                handleClaimClick();
              }}
            >
              Claim Tokens
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
