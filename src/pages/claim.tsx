/* eslint-disable @next/next/no-img-element */
import React, { useEffect, useState } from "react";
import ClaimLayout from "@/layout/claim-layout";

export default function Claim() {
  return (
    <div className="flex flex-row justify-center">
      <div className="w-full max-w-[1200px] px-5 py-2 relative flex justify-center">
        <ClaimLayout />
      </div>
    </div>
  );
}
