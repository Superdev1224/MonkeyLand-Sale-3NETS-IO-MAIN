/* eslint-disable jsx-a11y/alt-text */
/* eslint-disable @next/next/no-img-element */
import { Icon, IconType } from "@/components/icons";
import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import usePresale from "@/hooks/usePresale";
import { useWallet } from "@solana/wallet-adapter-react";
import { BONUS_PERCENTAGE, CATEGORY, CLIFF_MONTHS, INITIAL_UNLOCK, LINEAR_RELEASE, SALE_CAP_DECIMAL, SOL_USDC_RATE, TOKEN_PRICE_DECIMALS, VESTING_CYCLE } from "@/constants/constants";
import WalletMultiButtonDynamic, { CustomWalletButton } from "./WalletMultiButtonDynamic";
import { getDefinedNamedExports } from "next/dist/build/utils";

function getNextReleaseDetails_Opt(tge_time: number, id: number, lock_period: number, claimed_time: number, total_amount: number, claimed_amount: number) {
  const currentTime = Math.floor(Date.now() / 1000);
  const lockEndTime = tge_time + lock_period * VESTING_CYCLE;
  const vestingDuration = VESTING_CYCLE * CATEGORY[id].vesting;

  // Full vesting completed
  if (currentTime >= lockEndTime + vestingDuration) {
    return { nextReleaseTime: lockEndTime + vestingDuration, nextReleaseAmount: total_amount - claimed_amount };
  }

  let nextReleaseAmount = 0;
  let nextReleaseTime = lockEndTime;

  if (claimed_time === 0) {
    // Initial claim scenario
    if (currentTime > lockEndTime) {
      const vestedPeriods = Math.floor((currentTime - lockEndTime) / VESTING_CYCLE) + 1;
      nextReleaseAmount = (total_amount * vestedPeriods) / CATEGORY[id].vesting;
    }
  } else {
    // Subsequent claims scenario
    if (currentTime > claimed_time) {

      const claimedIndex = Math.floor((claimed_time - lockEndTime) / VESTING_CYCLE);
      const currentIndex = Math.floor((currentTime - lockEndTime) / VESTING_CYCLE);
      const nextIndex = claimedIndex + 1;
      // console.log('debug release index ::', nextIndex, currentIndex, claimedIndex);
      nextReleaseAmount = (currentIndex > nextIndex)
        ? ((currentIndex - claimedIndex) * total_amount) / CATEGORY[id].vesting
        : total_amount / CATEGORY[id].vesting;

      nextReleaseTime = lockEndTime + VESTING_CYCLE * nextIndex;
    }
  }

  return { nextReleaseTime, nextReleaseAmount };
}


// function getNextReleaseDetails(tge_time: number, id: number, lock_period: number, claimed_time: number, total_amount: number, claimed_amount: number) {
//   const currentTime = Math.floor(Date.now() / 1000);
//   const lockEndTime = tge_time + lock_period * VESTING_CYCLE;
//   let nextReleaseTime = lockEndTime;
//   let nextReleaseAmount = 0;
//   console.log('debug claim current::', id)
//   if (claimed_time == 0) {
//     if (currentTime >= lockEndTime + VESTING_CYCLE * CATEGORY[id].vesting) {
//       nextReleaseAmount = total_amount;
//     } else if (currentTime > lockEndTime) {
//       nextReleaseAmount = total_amount * (Math.floor((currentTime - lockEndTime) / VESTING_CYCLE) + 1) / CATEGORY[id].vesting
//     } else {
//       nextReleaseAmount = 0;
//     }
//   } else {
//     if (currentTime >= lockEndTime + VESTING_CYCLE * CATEGORY[id].vesting) {
//       nextReleaseAmount = total_amount - claimed_amount;
//       nextReleaseTime = lockEndTime + VESTING_CYCLE * CATEGORY[id].vesting;
//     } else if (currentTime > claimed_time) {
//       console.log('debug claim current::', currentTime, claimed_time)
//       const claimedIndex = Math.floor((claimed_time - lockEndTime) / VESTING_CYCLE)
//       const nextIndex = claimedIndex + 1;
//       const currentIndex = Math.floor((currentTime - lockEndTime) / VESTING_CYCLE)
//       if (currentIndex > nextIndex) {
//         nextReleaseAmount = currentIndex * total_amount / CATEGORY[id].vesting;
//         nextReleaseTime = lockEndTime + VESTING_CYCLE * (currentIndex + 1);

//       } else {
//         nextReleaseAmount = total_amount / CATEGORY[id].vesting;
//         nextReleaseTime = lockEndTime + VESTING_CYCLE * nextIndex;
//       }

//     }
//   }
//   return { nextReleaseTime, nextReleaseAmount }
// }


export default function CategoryLayout() {
  const {
    releaseToken,
    transactionPending,
    endTime,
    stageNumber,
    tgeTime,
    walletConnected,
    ecosystemInfo,
  } = usePresale();

  const { publicKey } = useWallet();
  const [nextReleaseInfo, setNextReleaseInfo] = useState({
    nextReleaseTime: 0,
    nextReleaseAmount: 0,
  })

  const onReleaseToken = async () => {
    const currentTs = Math.floor(Date.now() / 1000);
    // if(currentTs < nextReleaseInfo.nextClaimTime) {
    //   toast.error("Wait till next Claim Time")
    //   return;
    // } else {
    //   await claimToken();
    // }
    await releaseToken();
  };

  const selectedCategory = useMemo(
    () => CATEGORY.find(({ address  } ) => address.toLowerCase() === publicKey?.toBase58().toLowerCase()),
    [publicKey]
  );

  const presaleCategories = useMemo(
    () => {
      return [
        {
          "totalAmount": ecosystemInfo.teamTokenAmount,
          "claimedAmount": ecosystemInfo.teamTokenClaimed,
          "claimTime": ecosystemInfo.teamClaimedTime
        },
        {
          "totalAmount": ecosystemInfo.liquidityTokenAmount,
          "claimedAmount": ecosystemInfo.liquidityTokenClaimed,
          "claimTime": 0
        },
        {
          "totalAmount": ecosystemInfo.marketingTokenAmount,
          "claimedAmount": ecosystemInfo.marketingTokenClaimed,
          "claimTime": ecosystemInfo.marketingClaimedTime
        },
        {
          "totalAmount": ecosystemInfo.reserveTokenAmount,
          "claimedAmount": ecosystemInfo.reserveTokenClaimed,
          "claimTime": ecosystemInfo.reserveClaimedTime
        },
        {
          "totalAmount": ecosystemInfo.stakingRewardsAmount,
          "claimedAmount": ecosystemInfo.stakingRewardsClaimed,
          "claimTime": ecosystemInfo.stakingClaimedTime
        },
        {
          "totalAmount": ecosystemInfo.advisorsTokenAmount,
          "claimedAmount": ecosystemInfo.advisorsTokenClaimed,
          "claimTime": ecosystemInfo.advisorsClaimedTime
        },
      ]
    }, [ecosystemInfo]
  )

  useEffect(() => {
    if (selectedCategory) {
      const releseInfo = getNextReleaseDetails_Opt(tgeTime, selectedCategory?.id, selectedCategory?.lock, presaleCategories[selectedCategory?.id].claimTime, presaleCategories[selectedCategory?.id].totalAmount, presaleCategories[selectedCategory?.id].claimedAmount);
      setNextReleaseInfo(releseInfo)
      // console.log('debug release info::', releseInfo,)
    }
  }, [transactionPending, tgeTime, selectedCategory, selectedCategory?.id !== undefined ? presaleCategories[selectedCategory.id].claimTime : null])


  return walletConnected ? (
    <div className="flex flex-col md:flex-row items-center gap-4 w-full justify-center" >
      {/* Left Sidebar Section */}
      < div className="w-full md:w-1/2 bg-[#e7a324] p-4 rounded-lg h-full text-center flex flex-col gap-4 " >
        <span className="text-[#000000] text-[20px] flex justify-start">
          Welcome to {selectedCategory?.name} Category Page!
        </span>
        <div className="flex justify-between stage-info">
          <span> TGE</span>
          <span>
            {" "}
            {tgeTime} || {new Date(tgeTime * 1000).toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between stage-info">
          <span> Total {selectedCategory?.name} Tokens</span>
          <span>
            {" "}
            {/* {selectedCategory ? entireBuyAmount * selectedCategory.distributionPercent / 100 : 0} MKYL */}
            {selectedCategory ? presaleCategories[selectedCategory.id].totalAmount : 0} MKYL
          </span>
        </div>
        <div className="flex justify-between stage-info">
          <span> Last Released Time </span>
          <span>
            {" "}
            {/* {nextReleaseInfo.nextClaimTime != Infinity ? new Date(nextReleaseInfo.nextClaimTime * 1000).toLocaleString() : "All Claimed"} */}
            {selectedCategory ? presaleCategories[selectedCategory.id].claimTime == 0 ? "Not Released yet" : new Date(presaleCategories[selectedCategory.id].claimTime * 1000).toLocaleString() : "All Claimed"}
          </span>
        </div>
        <div className="flex justify-between stage-info">
          <span> Next Release Time </span>
          <span>
            {" "}
            {selectedCategory ? new Date(nextReleaseInfo.nextReleaseTime * 1000).toLocaleString() : "All Claimed"}
          </span>
        </div>

        <div className="flex justify-between stage-info">
          <span> You will get </span>
          <span>
            {" "}
            {stageNumber == 8 && endTime * 1000 < Date.now()
              ? Math.floor(nextReleaseInfo.nextReleaseAmount)
              : 0}{" "}
            MKYL
          </span>
        </div>
        <div className="flex justify-between stage-info">
          <span> Released </span>
          <span> {selectedCategory ? Math.floor(presaleCategories[selectedCategory.id].claimedAmount) : 0} MKYL</span>
        </div>

        <div className="flex justify-end mt-2">
          <button
            className="btn-primary w-full sm:w-1/2"
            onClick={onReleaseToken}
          >
            Release
          </button>
        </div>
      </div>
    </div >
  ) : (
    <>
      <div className="flex flex-col md:flex-row items-center gap-4 w-full justify-center" >
        {/* Left Sidebar Section */}
        < div className="w-full md:w-1/2 bg-[#e7a324] p-4 rounded-lg h-full text-center flex flex-col gap-4 " >
          <span className="text-[#000000] text-[20px] flex justify-start">
            Welcome to {selectedCategory?.name} Category Page!
          </span>
          <div className="flex justify-between stage-info">
            <span> TGE</span>
            <span>
              {" "}
              {tgeTime} || {new Date(tgeTime * 1000).toLocaleString()}
            </span>
          </div>
          <div className="goback-box flex justify-between text-gray-500 text-[16px]">
            <span>Connect your wallet. </span>
          </div>
          <div className="flex justify-center">
            <CustomWalletButton />
          </div>
        </div>
      </div >
    </>
  );
}