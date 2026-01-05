// contexts/SelectChainContext.tsx
import React, { createContext, useState, useContext, ReactNode } from "react";

type SelectChainContextType = {
  selectedChain: number;
  setSelectedChain: (chain: number) => void;
};

const SelectChainContext = createContext<SelectChainContextType | undefined>(undefined);

// 0: Solana, 1: Ethereum, 2: Bnb
export const SelectChainProvider = ({ children }: { children: ReactNode }) => {
  const [selectedChain, setSelectedChain] = useState(0); // Default to Solana

  return (
    <SelectChainContext.Provider value={{ selectedChain, setSelectedChain }}>
      {children}
    </SelectChainContext.Provider>
  );
};

export const useSelectChain = () => {
  const context = useContext(SelectChainContext);
  if (!context) {
    throw new Error("useSelectChain must be used within a SelectChainProvider");
  }
  return context;
};
