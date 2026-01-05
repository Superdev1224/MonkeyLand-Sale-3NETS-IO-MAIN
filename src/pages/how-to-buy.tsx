/* eslint-disable @next/next/no-img-element */
import React, { useEffect, useState } from "react";
import How2BuyLayout from "@/layout/how2buy-layout";



export default function How2Buy() {
  return (
    <div className="flex flex-row justify-center">
      <div className="w-full max-w-[1440px] px-5 py-2 relative flex justify-center">
        <How2BuyLayout />
      </div>
    </div>
  );
}
