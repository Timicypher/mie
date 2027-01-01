"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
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
 * Coin98 and Torus, all from @solana/wallet-adapter-wallets, no
 * extra installs. The SupportedWallets strip on the home screen
 * lists exactly these adapters.
 *
 * Connection errors used to fail silently: tapping a wallet the
 * page cannot see just closed the list and did nothing. onError
 * now reports them into WalletErrorContext, and ConnectButton
 * shows the message, so a failed connection always says why.
 */
const WalletErrorContext = createContext<{
  error: string | null;
  setError: (message: string | null) => void;
} | null>(null);

export function useWalletError() {
  const ctx = useContext(WalletErrorContext);
  if (!ctx) {
    throw new Error("useWalletError must be used inside SolanaWalletProvider");
  }
  return ctx;
}

export default function SolanaWalletProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [error, setError] = useState<string | null>(null);
  // No auto-connect when the user picked the Agentic wallet: the
  // adapter reconnecting would silently take over from the device
  // wallet they chose. Explicit connects still work through the modal.
  const [autoConnect] = useState(() => {
    try {
      return localStorage.getItem("mie-wallet-mode") !== "agentic";
    } catch {
      return true;
    }
  });
  const wallets = useMemo(() => {
    return [
      new PhantomWalletAdapter(),
      new SolflareWalletAdapter(),
      new CoinbaseWalletAdapter(),
      new TrustWalletAdapter(),
      new Coin98WalletAdapter(),
      new TorusWalletAdapter(),
    ];
  }, []);
  return (
    <ConnectionProvider endpoint={DEVNET_RPC_URL}>
      <WalletProvider
        wallets={wallets}
        autoConnect={autoConnect}
        onError={(err) => setError(friendlyWalletError(err))}
      >
        <WalletModalProvider>
          <WalletErrorContext.Provider value={{ error, setError }}>
            {children}
          </WalletErrorContext.Provider>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}

function friendlyWalletError(err: Error): string {
  const message = err.message || "Connection failed.";
  if (/not found|not installed|not detected/i.test(message)) {
    return "Wallet not detected on this page. Make sure the extension is installed and allowed on this site, then refresh and try again.";
  }
  return message;
}
