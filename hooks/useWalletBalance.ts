"use client";

import { useEffect, useState } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { getSolBalance, getUsdcBalance } from "@/lib/solana";
import { useActiveWallet } from "@/hooks/useSession";

export interface WalletBalances {
  sol: number | null;
  usdc: number | null;
  loading: boolean;
}

/** Live devnet SOL + USDC balances for the wallet in use, connected
 * or device wallet. */
export function useWalletBalance(): WalletBalances {
  const { connection } = useConnection();
  const active = useActiveWallet();
  const address = active?.address ?? null;
  const [balances, setBalances] = useState<WalletBalances>({
    sol: null,
    usdc: null,
    loading: false,
  });

  useEffect(() => {
    if (!address) {
      setBalances({ sol: null, usdc: null, loading: false });
      return;
    }
    let cancelled = false;
    setBalances((b) => ({ ...b, loading: true }));
    const owner = new PublicKey(address);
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
  }, [connection, address]);

  return balances;
}
