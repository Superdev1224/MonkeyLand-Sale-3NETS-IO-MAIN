import { isMainnet } from '@/constants/constants'
import { http, createConfig } from 'wagmi'
import { base, mainnet, optimism, sepolia, bscTestnet, bsc } from 'wagmi/chains'
import { injected, metaMask, safe, walletConnect } from 'wagmi/connectors'

const projectId = '7d80ce11d059ca83849e07dbedb052e1'

export const config = createConfig({
  chains: isMainnet ? [mainnet, bsc] : [sepolia, bscTestnet],
  connectors: [
    injected(),
    walletConnect({ projectId }),
    metaMask(),
    safe(),
  ],
  ssr: false,
  transports: {
    [mainnet.id]: http('https://ethereum-rpc.publicnode.com', {
      fetchOptions: {
        mode: 'cors' // Explicitly enable CORS
      }
    }),
    [bsc.id]: http('https://bsc-rpc.publicnode.com', {
      fetchOptions: {
        mode: 'cors' // Explicitly enable CORS
      }
    }),
    [sepolia.id]: http('https://ethereum-sepolia-rpc.publicnode.com', {
      fetchOptions: {
        mode: 'cors' // Explicitly enable CORS
      }
    }),
    [bscTestnet.id]: http('https://bsc-testnet.public.blastapi.io', {
      fetchOptions: {
        mode: 'cors' // Explicitly enable CORS
      }
    }),
  },
})

// Create per-chain configs
export const sepoliaConfig = createConfig({
  chains: [sepolia],
  transports: {
    [sepolia.id]: http('https://ethereum-sepolia-rpc.publicnode.com')
  }
})

export const bscTestnetConfig = createConfig({
  chains: [bscTestnet],
  transports: {
    [bscTestnet.id]: http('https://bsc-testnet.public.blastapi.io')
  }
})

export const mainnetConfig = createConfig({
  chains: [mainnet],
  transports: {
    [mainnet.id]: http('https://ethereum-rpc.publicnode.com')
  }
})

export const bscConfig = createConfig({
  chains: [bsc],
  transports: {
    [bsc.id]: http('https://bsc-rpc.publicnode.com')
  }
})