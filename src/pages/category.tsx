/* eslint-disable @next/next/no-img-element */
import React, { useEffect, useState } from "react";
import CategoryLayout from "@/layout/category-layout";



export default function Claim() {
  return (
    <div className="flex flex-row justify-center">
      <div className="w-full max-w-[1440px] px-5 py-9 relative flex justify-center">
        <CategoryLayout />
      </div>
    </div>
  );
}
