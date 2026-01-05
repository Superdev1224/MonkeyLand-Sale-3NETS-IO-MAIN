import { useMemo } from 'react'
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base'
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react'
import { WalletModalProvider} from '@solana/wallet-adapter-react-ui'
import {
    LedgerWalletAdapter,
    PhantomWalletAdapter,
    SolflareWalletAdapter,
    TorusWalletAdapter,
  } from '@solana/wallet-adapter-wallets';
import { clusterApiUrl } from '@solana/web3.js'
import { isMainnet } from '@/constants/constants';

export const WalletConnectProvider = ({ children } : {children : any}) => {
    // The network can be set to 'devnet', 'testnet', or 'mainnet-beta'.
    const network = !isMainnet ? WalletAdapterNetwork.Devnet : WalletAdapterNetwork.Mainnet
    const endpoint = useMemo(() => {
        if (network === WalletAdapterNetwork.Devnet) {
            // return 'https://rpc.hellomoon.io/00f4178d-d782-4d0e-ac29-02706daa7be2'
            return 'https://api.devnet.solana.com/'
            // return 'https://devnet.helius-rpc.com/?api-key=0cbe06fe-486b-4f7d-823e-271385c48b1c'
        }
        if (network === WalletAdapterNetwork.Mainnet) {
            // return 'https://rpc.hellomoon.io/00f4178d-d782-4d0e-ac29-02706daa7be2'
            // return 'https://api.devnet.solana.com/'
            return 'https://mainnet.helius-rpc.com/?api-key=e888ac6f-f1c1-42e1-8ef1-49820731df0f'
        }
        return clusterApiUrl(network)
    }, [network])

    const wallets = useMemo(
        () => [
            new PhantomWalletAdapter(),
            new SolflareWalletAdapter({ network }),
            new TorusWalletAdapter(),
            new LedgerWalletAdapter(),
        ],
        [network]
    );

    return (
        <ConnectionProvider endpoint={endpoint}>
            <WalletProvider wallets={wallets} autoConnect>
                <WalletModalProvider>
                    {children}
                </WalletModalProvider>
            </WalletProvider>
        </ConnectionProvider>
    )
}