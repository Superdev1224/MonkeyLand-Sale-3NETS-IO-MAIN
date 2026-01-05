import { PublicKey } from "@solana/web3.js";
import Web3 from "web3";


// Miscellaneous
export const DIFF_FRONT_SC_TS = 0;
export const isMainnet = process.env.NEXT_PUBLIC_IS_MAINNET == 'true';
export const isBackendLive = process.env.NEXT_PUBLIC_IS_LIVE == 'true';

// export const isMainnet = false;
// export const isBackendLive = false;

export const CLAIM_SERBER_BASE_URL = isBackendLive
  ? "https://deal.monkyland.com"
  : "http://localhost:3000";

// URLs
export const HERMES_URL = "https://hermes.pyth.network/";

// Solana Price Feeds
export const SOL_USD_PRICE_ACCOUNT = new PublicKey(
  "7UVimffxr9ow1uXYxsr4LHAcV58mLzhmwaeKvJ1pjLiE"
);
export const SOL_PRICE_FEED_ID =
  "0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d";

// Solana Token Addresses
export const SOL_ADDRESS = "So11111111111111111111111111111111111111112";
export const USDC_ADDRESS = !isMainnet
  ? "9gJx2b3LatZQuuguGE5cjhhjBDfkEct1HzK3WHmWkhQ7"
  : "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const USDT_ADDRESS = !isMainnet
  ? "7iy3huoxQZ8h71SF29rxHAaWx72h4Lm6RtL3ZALcu5GT"
  : "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB";

export const TOKEN_PUBKEY = !isMainnet
  ? new PublicKey("DecGTmHCn7v7KVSJLe1XYFFxJLX4DQ5xYwtJkDKnEtc5")
  : new PublicKey("9DbAeqnMzN6Jcc5ban7wFuboMu7bDKfdqXf8C4c8dAQj");

// Program and Authority
export const PRESALE_PROGRAM_PUBKEY = !isMainnet
  ? new PublicKey("4LoZkW9ejvbH7jBpJxXdrAAPiFGEnuKw7bkB4hNm9AXd")
  : new PublicKey("GVfSd7LyWSmJtYoVZrpNZvJ7E7T5Z32QnnubsEKG4VSM");

export const PRESALE_AUTHORITY = !isMainnet
  ? new PublicKey("E6DEHNDBqZAbWAzBH774xUiaPpN2V3PtE8Da8f5HNJ6u")
  : new PublicKey("8mLMcpUkxgVVgK5jr1hb1YM266grxf8MSbkoN7yjZxAC");

// Owner Wallet
export const OWNER_WALLET_ADDRESS = !isMainnet
  ? "E6DEHNDBqZAbWAzBH774xUiaPpN2V3PtE8Da8f5HNJ6u"
  : "8mLMcpUkxgVVgK5jr1hb1YM266grxf8MSbkoN7yjZxAC";
export const OWNER_WALLET = new PublicKey(OWNER_WALLET_ADDRESS);
export const DEFAULT_PUBKEY = new PublicKey("11111111111111111111111111111111");

// Seeds
export const ECOSYSTEM_SEED = "MONKYLAND_ECOSYSTEM_SEED";
export const PRESALE_SEED = "MONKYLAND_PRESALE_SEED";
export const VESTING_SEED = "MONKYLAND_VESTING_SEED";
export const PRESALE_RESERVE_SEED = "MONKYLAND_PRESALE_RESERVE_SEED";
export const USER_SEED = "MONKYLAND_USER_SEED";
export const ESCROW_SEED = "MONKYLAND_ESCROW_SEED";
export const REFFERAL_SEED = "MONKYLAND_REFFERAL_INFO_SEED";

// Ecosystem Addresses
export const TEAM_ADDRESS = "HBo3AjPSMh1zHciqn6ccNgRWrMb3WW3DsBndADC2Mpep";
export const LIQUIDTYOWNER_ADDRESS = "HeVeBmHZPX6YEjNBH55Zu4tZLZAiDXQ8pMRAc4sAzUqg";
export const MARKETING_ADDRESS = "2Uq1a2QAoSkreUaHsKdwCgWXJEchJcWhf9h2hqnHk9YB";
export const RESERVE_ADDRESS = "HVga7pQfN8uUoX3G3xTx9Bmg8gWtaaXB2P5bNgiW3JYK";
export const STAKING_ADDRESS = "8qtC4soXV2H8rYLad45cCBPz2tYHKXBZDioR7igHRemF";
export const ADVISORS_ADDRESS = "2XAiYMFbAPMbrq5wTVQpmSfhdvQXKMpgkVTYKJSpuvng";

export const CATEGORY = [
  {
    id: 0,
    name: "Team",
    address: TEAM_ADDRESS,
    distributionPercent: 10,
    lock: 6,
    vesting: 12,
  },
  {
    id: 1,
    name: "LP",
    address: LIQUIDTYOWNER_ADDRESS,
    distributionPercent: 10,
    lock: 0,
    vesting: 0,
  },
  {
    id: 2,
    name: "Market",
    address: MARKETING_ADDRESS,
    distributionPercent: 8,
    lock: 3,
    vesting: 12,
  },
  {
    id: 3,
    name: "Reserve",
    address: RESERVE_ADDRESS,
    distributionPercent: 10,
    lock: 12,
    vesting: 24,
  },
  {
    id: 4,
    name: "Staking",
    address: STAKING_ADDRESS,
    distributionPercent: 10,
    lock: 2,
    vesting: 12,
  },
  {
    id: 5,
    name: "Advisors",
    address: ADVISORS_ADDRESS,
    distributionPercent: 2,
    lock: 3,
    vesting: 12,
  },
]

// Token Decimals
export const SALE_CAP_DECIMAL = 9;
export const SOL_DECIMALS = 9;
export const TOKEN_DECIMAL = 6;
export const USDC_USDT_DECIMAL = 6;

// Rates
export const SOL_USDC_RATE = 200;
export const BNB_USDC_RATE = 600;
export const ETH_USDC_RATE = 3000;

// Presale Constants
export const TOKEN_PRICE_DECIMALS = 10000;
export const LISTING_PRICE = 0.006;
export const BONUS_PERCENTAGE = [0, 3, 5, 7, 10];
export const BUY_MIN_IN_USD = 1;

// Gas reserve amounts for native tokens (to prevent users from spending all their gas)
export const GAS_RESERVE_AMOUNTS = {
  SOL: 0.01,      // 0.01 SOL reserved for gas
  ETH: 0.001,     // 0.001 ETH reserved for gas
  BNB: 0.001      // 0.001 BNB reserved for gas
};

// Vesting Constants
export const VESTING_CYCLE = 2592000;
export const INITIAL_UNLOCK = [5, 7, 10, 12, 15, 18, 20, 20];
export const CLIFF_MONTHS = [3, 3, 3, 3, 3, 2, 2, 2];
export const LINEAR_RELEASE = [12, 12, 10, 10, 8, 8, 6, 6];

// Web3 Providers
const PROVIDER_URL_ETH = "https://ethereum-rpc.publicnode.com";
const PROVIDER_URL_SEPOLIA = "https://ethereum-sepolia-rpc.publicnode.com";
const PROVIDER_URL_BSC = "https://bsc-rpc.publicnode.com";
const PROVIDER_URL_TESTBSC = "https://bsc-testnet.public.blastapi.io";

export const web3Client = new Web3(new Web3.providers.HttpProvider(PROVIDER_URL_ETH));
export const sepoliaWeb3Client = new Web3(new Web3.providers.HttpProvider(PROVIDER_URL_SEPOLIA));
export const web3ClientBsc = new Web3(new Web3.providers.HttpProvider(PROVIDER_URL_BSC));
export const web3ClientTestBsc = new Web3(new Web3.providers.HttpProvider(PROVIDER_URL_TESTBSC));

export const web3Clients: Record<number, Web3> = {
  1: web3Client,
  11155111: sepoliaWeb3Client,
  56: web3ClientBsc,
  97: web3ClientTestBsc,
};

// EVM Addresses
export const EVM_USDC_ADDRESS: Record<number, { address: string; decimals: number }> = {
  1: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
  56: { address: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", decimals: 18 },
  97: { address: "0xE4acDBF9816c3E6c1F8A1C55781Aa927DBa11064", decimals: 18 },
  11155111: { address: "0x1097dA678809685f7b4086941e2ab8eCc7F631Af", decimals: 6 },
};

export const EVM_USDT_ADDRESS: Record<number, { address: string; decimals: number }> = {
  1: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
  56: { address: "0x55d398326f99059fF775485246999027B3197955", decimals: 18 },
  97: { address: "0x6516A8c4C52698969eBC51fBE3Ac516234083BB3", decimals: 18 },
  11155111: { address: "0x29f0a3aC58F0506e48EaC8Db288e58e53A010E6b", decimals: 18 },
};

export const EVM_PRESALE_ADDRESS: Record<number, string> = {
  1: "0xDeb22a816a4aF16869Eeed1e8E5149E9111D3D54",
  56: "0x796aa179c2159F303E4b0737ac3eEc43a7b2Ba01",
  97: "0xD2Ab90ea1BE0B849129E45DfbE92967a776d7C33",
  11155111: "0xefcaE1fB64A64086C881FC8B65702dcdb84B10B8",
};

// Utility to create a tuple/array of BigInt(0)
const makeBigZeros = (length: number): bigint[] =>
  Array.from({ length }, () => BigInt(0));

// Now define your constants
export const BIG_ZERO3 = makeBigZeros(3);
export const BIG_ZERO5 = makeBigZeros(5);
export const BIG_ZERO6 = makeBigZeros(6);
export const BIG_ZERO7 = makeBigZeros(7);
// Solana RPC URL (Use mainnet or your preferred RPC provider)
export const SOLANA_RPC_URL = isMainnet ?  "https://mainnet.helius-rpc.com/?api-key=e888ac6f-f1c1-42e1-8ef1-49820731df0f" : "https://api.devnet.solana.com/";