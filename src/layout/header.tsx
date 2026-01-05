"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSelectChain } from "@/contexts/SelectChainContext";
import { CustomWalletButton } from "./WalletMultiButtonDynamic";
import { Menu, X } from "lucide-react";

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const { selectedChain, setSelectedChain } = useSelectChain();

  const navItems = [
    { name: "Buy MKYL", link: "/", external: false },
    { name: "How To Buy", link: "/how-to-buy", external: false },
    {
      name: "Tokenomics",
      link: "https://monkyland.ai/token/#chart",
      external: true,
    },
    {
      name: "Whitepaper",
      link: "https://whitepaper.monkyland.ai/docs/documentation/",
      external: true,
    },
    { name: "Family Zone", link: "https://monkyland.ai/", external: true },
    { name: "Affiliate", link: "/affiliate", external: false },
    { name: "Claim", link: "/claim", external: false },
    {
      name: "Audit Results",
      link: "https://monkyland.ai/token/wp-content/uploads/2025/10/MONKYLAND-Contract-Audit.pdf",
      external: true,
    },
  ];

  return (
    <header>
      <div className="navbar">
        <Link
          href="/"
          onClick={() => setSelectedItem(null)}
          className="flex flex-row items-center justify-start h-20 gap-4"
        >
          <img
            alt="MonkyLand"
            src="/images/monkyland-logo-new.png"
            className="h-full pb-2"
          />
        </Link>

        <ul className={`nav-links ${mobileMenuOpen ? "active" : ""}`}>
          <button
            className="close-menu xl:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            ✕
          </button>
          {navItems.map((item, index) => (
            <li key={index}>
              <Link
                href={item.link}
                target={item.external ? "_blank" : undefined}
                className={`relative text-md text-[#cfcfcf] h-[40px] font-semibold hover:text-white transition-colors duration-500 flex items-center
                  before:content-[''] before:absolute before:bottom-0 before:left-0 before:w-0 before:h-[2px] before:bg-[#32f0ff] before:transition-all before:duration-[1000ms] before:ease-in-out
                  hover:before:w-full
                  ${
                    selectedItem === item.name
                      ? "border-b-2 border-[#32f0ff] text-white"
                      : ""
                  }`}
                onClick={() => {
                  setSelectedItem(item.name);
                  if (mobileMenuOpen) setMobileMenuOpen(false);
                }}
              >
                {item.name}
              </Link>
            </li>
          ))}
        </ul>
        {selectedChain === 0 ? <CustomWalletButton /> : <w3m-button />}
        <button
          className="menu-toggle xl:hidden"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? "✕" : "☰"}
        </button>
      </div>
    </header>
  );
}
