import { PublicKey, Connection } from "@solana/web3.js";
import { getAssociatedTokenAddress, getAccount, createAssociatedTokenAccountInstruction, ASSOCIATED_TOKEN_PROGRAM_ID, TOKEN_PROGRAM_ID } from "@solana/spl-token";
import { SOLANA_RPC_URL, USDC_ADDRESS, USDT_ADDRESS } from "@/constants/constants";


export const connection = new Connection(SOLANA_RPC_URL, "confirmed");

export function isSolAddress(address: string) {
  try {
    new PublicKey(address);
    return true;
  } catch (error) {
    return false;
  }
}

function rot13(s: string) {
  return s.replace(
    /[A-Z]/gi,
    (c) =>
      "NOPQRSTUVWXYZABCDEFGHIJKLMnopqrstuvwxyzabcdefghijklm"[
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz".indexOf(c)
      ]
  );
}

export async function getTokenBalance(walletAddress: PublicKey, mintAddress: PublicKey) {
  try {
    const tokenAccount = await getAssociatedTokenAddress(mintAddress, walletAddress);
    const tokenAccountInfo = await getAccount(connection, tokenAccount);
    return Number(tokenAccountInfo.amount) / 1e6; // Convert from smallest unit (decimals=6)
  } catch (error) {
    return 0; // Token account might not exist
  }
}

export async function checkTokenAccountExists(walletAddress: PublicKey, mintAddress: PublicKey) {
  try {
    const tokenAccount = await getAssociatedTokenAddress(mintAddress, walletAddress);
    await getAccount(connection, tokenAccount);
    return true;
  } catch (error) {
    return false;
  }
}

export async function validateTokenTransaction(walletAddress: PublicKey, mintAddress: PublicKey, requiredAmount: number) {
  try {
    // Check if token account exists
    const tokenAccountExists = await checkTokenAccountExists(walletAddress, mintAddress);
    if (!tokenAccountExists) {
      return {
        valid: false,
        error: "Token account not found. Please create a token account first."
      };
    }

    // Check balance
    const balance = await getTokenBalance(walletAddress, mintAddress);
    if (balance < requiredAmount) {
      return {
        valid: false,
        error: `Insufficient balance. You have ${balance} tokens but need ${requiredAmount}.`
      };
    }

    return {
      valid: true,
      error: null
    };
  } catch (error) {
    return {
      valid: false,
      error: "Failed to validate token account. Please try again."
    };
  }
}

export async function getTokenAccountCreationInstruction(walletAddress: PublicKey, mintAddress: PublicKey, payer: PublicKey) {
  const tokenAccount = await getAssociatedTokenAddress(mintAddress, walletAddress);
  return createAssociatedTokenAccountInstruction(
    payer,
    tokenAccount,
    walletAddress,
    mintAddress,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID
  );
}

export function shortenAddress(address: string, length: number) {
  return address.slice(0, length) + ".." + address.slice(-length);
}

export default rot13;
