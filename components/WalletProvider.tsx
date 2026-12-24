"use client";

import { useMemo, type ReactNode } from "react";
import {
  ConnectionProvider,
  WalletProvider,
} from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import {
  PhantomWalletAdapter,
  SolflareWalletAdapter,
  CoinbaseWalletAdapter,
  TrustWalletAdapter,
  Coin98WalletAdapter,
  TorusWalletAdapter,
} from "@solana/wallet-adapter-wallets";
import { DEVNET_RPC_URL } from "@/lib/solana";

import "@solana/wallet-adapter-react-ui/styles.css";

/**
 * Solana wallet setup for the whole app. Devnet only.
 * Keep this in layout.tsx so every page can use `useWallet()`.
 *
 * Multi-wallet: Phantom, Solflare, Coinbase Wallet, Trust Wallet,
 * Coin98 and Torus — all from @solana/wallet-adapter-wallets, no
 * extra installs. The SupportedWallets strip on the home screen
 * lists exactly these adapters.
 */
export default function SolanaWalletProvider({
  children,
}: {
  children: ReactNode;
}) {
  const wallets = useMemo(
    () => [
      new PhantomWalletAdapter(),
      new SolflareWalletAdapter(),
      new CoinbaseWalletAdapter(),
      new TrustWalletAdapter(),
      new Coin98WalletAdapter(),
      new TorusWalletAdapter(),
    ],
    []
  );
  return (
    <ConnectionProvider endpoint={DEVNET_RPC_URL}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>{children}</WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
