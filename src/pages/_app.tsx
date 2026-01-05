import Header from "@/layout/header";
import "@/styles/globals.css";
import "@/styles/new-theme.css";
import type { AppProps } from "next/app";
import { useRouter } from "next/router";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { WalletConnectProvider } from "@/components/WalletConnectProvider";
import { SelectChainProvider } from "@/contexts/SelectChainContext";
// 1. Import EVM modules
import { createWeb3Modal, defaultWagmiConfig } from '@web3modal/wagmi/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAccount, WagmiProvider, useSwitchChain } from 'wagmi'
import { sepolia, bscTestnet, mainnet, bsc } from 'wagmi/chains'
import { config } from '../evm-config/wagmi-config'
import { Account } from "@/evm-config/account";
import { WalletOptions } from "@/evm-config/wallet-options";

import Sidebar from "@/components/Sidebar";
import Footer from "@/layout/footer";
import { isMainnet } from "@/constants/constants";

const projectId = '7d80ce11d059ca83849e07dbedb052e1'
// 2. Set up a React Query client.
const queryClient = new QueryClient()

const metadata = {
  name: 'Monky',
  description: 'Monky Land Presale',
  url: 'https://monkyland-sale-interface.vercel.app/',
  icons: ['']
}

const DEFAULT_DEVNET_CHAINS: readonly [typeof sepolia, typeof bscTestnet] = [sepolia, bscTestnet];
const DEFAULT_MAINNET_CHAINS: readonly [typeof mainnet, typeof bsc] = [mainnet, bsc];
const wagmiConfig = defaultWagmiConfig({ chains: isMainnet ? DEFAULT_MAINNET_CHAINS : DEFAULT_DEVNET_CHAINS, projectId, metadata });

createWeb3Modal({
  themeVariables: {
    '--w3m-accent': 'var(--blue)',
    '--w3m-border-radius-master': '1px'
  },
  projectId,
  metadata,
  wagmiConfig
})

// export function ConnectWallet() {
//   const { isConnected } = useAccount()
//   if (isConnected) return <Account />
//   return <WalletOptions />
// }


export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();
  
  // Define page-specific titles and subtitles
  const pageConfig: Record<string, {title: string, subtitle: string}> = {
    '/': {
      title: "MonkyLand Presale",
      subtitle: "Join the most vibrant crypto world for kids and dreamers. $MKYL is live — be early, have fun, and grow!"
    },
    '/claim': {
      title: "CLAIM",
      subtitle: "Welcome to the $MKYL Claim Page — claim your unlocked tokens instantly!"
    },
    '/affiliate': {
      title: "Affiliate Dashboard",
      subtitle: "Earn instantly with your $MKYL affiliate rewards — withdraw anytime!"
    }
  };
  
  const currentConfig = pageConfig[router.pathname] || pageConfig['/'];
  const pageTitle = router.pathname.replace("/", "").toUpperCase() || "PRESALE";
  
  return (
    <>
      <WagmiProvider config={config}>
        <QueryClientProvider client={queryClient}>
          <WalletConnectProvider>
            <SelectChainProvider>
              <Header />
              {/* Floating monkey icons */}
              <div className="float-icon left-bottom" style={{animation: "floatY 14s ease-in-out infinite"}}>
                <img src="/images/float-monkey-1.png" style={{"--size": "56px"} as React.CSSProperties} />
              </div>
              <div className="float-icon right-top" style={{animation: "floatY 18s ease-in-out infinite"}}>
                <img src="/images/float-monkey-1.png" style={{"--size": "64px"} as React.CSSProperties} />
              </div>
              <div className="float-icon left-top" style={{animation: "floatY 16s ease-in-out infinite"}}>
                <img src="/images/float-monkey-2.png" style={{"--size": "42px"} as React.CSSProperties} />
              </div>
              <div className="float-icon mid-right" style={{animation: "floatY 20s ease-in-out infinite"}}>
                <img src="/images/float-monkey-2.png" style={{"--size": "28px"} as React.CSSProperties} />
              </div>
              <main className="flex flex-col justify-center">
                <section className="hero">
                  <img src="/images/monkyland-logo-new.png" alt="MonkyLand Logo" className="mx-auto mt-2"/>
                  <h1>{currentConfig.title}</h1>
                  <p>{currentConfig.subtitle}</p>
                </section>
                <Component {...pageProps} />
              </main>
              <div className="z-[100]">
                <Footer></Footer>
              </div>
              <ToastContainer
                autoClose={3000}
                draggableDirection="x"
                position="top-right"
                style={{ zIndex: 99999 }}
                className="toast-container-override"
              />
            </SelectChainProvider>
          </WalletConnectProvider>
        </QueryClientProvider>
      </WagmiProvider>
    </>
  );
}
