"use client";

import { useEffect, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { getSolBalance, getUsdcBalance } from "@/lib/solana";

export interface WalletBalances {
  sol: number | null;
  usdc: number | null;
  loading: boolean;
}

/** Live devnet SOL + USDC balances for the connected wallet. */
export function useWalletBalance(): WalletBalances {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const [balances, setBalances] = useState<WalletBalances>({
    sol: null,
    usdc: null,
    loading: false,
  });

  useEffect(() => {
    if (!publicKey) {
      setBalances({ sol: null, usdc: null, loading: false });
      return;
    }
    let cancelled = false;
    setBalances((b) => ({ ...b, loading: true }));
    const owner = new PublicKey(publicKey.toBase58());
    Promise.all([
      getSolBalance(connection, owner),
      getUsdcBalance(connection, owner),
    ])
      .then(([sol, usdc]) => {
        if (!cancelled) setBalances({ sol, usdc, loading: false });
      })
      .catch(() => {
        if (!cancelled) setBalances({ sol: null, usdc: null, loading: false });
      });
    return () => {
      cancelled = true;
    };
  }, [connection, publicKey]);

  return balances;
}
