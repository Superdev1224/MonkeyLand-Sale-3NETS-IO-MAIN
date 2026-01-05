/* eslint-disable @next/next/no-img-element */
import React, { useEffect, useState } from "react";
import BuyLayout from "@/layout/buy-layout";

import Cookies from "universal-cookie";
import { useSearchParams } from "next/navigation";
import rot13 from "@/utils/solWeb3";
import { CLAIM_SERBER_BASE_URL } from "@/constants/constants";
import InfoBox from "@/components/InfoBox";
import axios from "axios";

export default function Home() {
  const cookies = new Cookies();
  const searchParams = useSearchParams();
  const [referralCode, setReferralCode] = useState('')
  const ref = searchParams.get("ref");

  useEffect(() => {
    if (ref && ref.length == 10) {
        setReferralCode(ref);
    }
  }, [ref]);

  useEffect(() => {
    const fetchReferralAddr = async (_ref_code: string) => {
        const refResp = await axios.get(`${CLAIM_SERBER_BASE_URL}/api/ref_from_code`, {
        params: {
          code: _ref_code,
        },
      });
      const data = refResp.data;
      if(data) {
        cookies.set("sref", rot13(data.solAddress));
        cookies.set("eref", rot13(data.evmAddress));
      }
    }
    if(referralCode) {
      fetchReferralAddr(referralCode);
    }
  }, [referralCode])


  return (
    <div className="">
      <div className="w-full px-5 py-2 relative flex justify-center">
        <BuyLayout />
      </div>
      {/*<div className="flex justify-center  w-full mb-9">
        <InfoBox />
      </div>*/}
    </div>
  );
}
