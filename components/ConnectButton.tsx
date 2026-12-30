"use client";

import { useEffect, useRef, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { WalletReadyState } from "@solana/wallet-adapter-base";
import { shortenAddress } from "@/lib/solana";
import { useSessionWallet, useSignIn } from "@/hooks/useSession";
import { useWalletError } from "./WalletProvider";

/**
 * The top-right wallet button. It always opens the wallet list when
 * tapped, even if a wallet was picked before.
 *
 * Why this exists: the stock WalletMultiButton remembers the last
 * wallet in localStorage, and once one is remembered it connects
 * straight to it on tap instead of showing the list. That sent
 * Timi straight to Phantom with no way to pick another wallet.
 */
export default function ConnectButton() {
  const { publicKey, disconnect, select, wallet, connected, connecting } =
    useWallet();
  const { setVisible } = useWalletModal();
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const sessionWallet = useSessionWallet();
  const { signIn, signOut, signing, error } = useSignIn();
  const { error: walletError, setError: setWalletError } = useWalletError();

  // The library never attempts a connection for a wallet it cannot
  // see: its auto-connect step skips anything that is not Installed
  // or Loadable, and no error is produced. So a missing wallet fails
  // with no error for onError to catch. Derive the message from the
  // selected wallet's state instead, so it always says what is wrong.
  const notDetected =
    wallet !== null &&
    !connected &&
    !connecting &&
    wallet.readyState === WalletReadyState.NotDetected;
  const shownError =
    notDetected && wallet
      ? `${wallet.adapter.name} isn't detected on this page. Make sure the ${wallet.adapter.name} extension is installed and allowed on this site, then refresh and try again.`
      : walletError;

  useEffect(() => {
    if (publicKey) setWalletError(null);
  }, [publicKey, setWalletError]);

  useEffect(() => {
    function onOutside(event: MouseEvent | TouchEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("touchstart", onOutside);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("touchstart", onOutside);
    };
  }, []);

  if (!publicKey) {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            // Forget any wallet remembered from an earlier session, so
            // picking one in the list always starts a fresh connection.
            // Without this, tapping an already-remembered wallet does
            // nothing: the list closes and no connection is attempted.
            setWalletError(null);
            select(null);
            setVisible(true);
          }}
          className="rounded-full bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700"
        >
          Connect Wallet
        </button>
        {shownError && (
          <p className="absolute right-0 top-full z-50 mt-2 w-64 text-right text-xs font-medium text-red-600 dark:text-red-400">
            {shownError}
          </p>
        )}
      </div>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setMenuOpen((o) => !o)}
        aria-expanded={menuOpen}
        className="rounded-full bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700"
      >
        {shortenAddress(publicKey.toBase58())}
      </button>
      {menuOpen && (
        <ul className="absolute right-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-xl border border-zinc-200 bg-white py-1 text-sm shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
          {sessionWallet ? (
            <li>
              <button
                type="button"
                onClick={() => {
                  signOut();
                  setMenuOpen(false);
                }}
                className="block w-full px-4 py-2 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800"
              >
                Sign out
              </button>
            </li>
          ) : (
            <li>
              <button
                type="button"
                disabled={signing}
                onClick={() => void signIn()}
                className="block w-full px-4 py-2 text-left hover:bg-zinc-50 disabled:opacity-50 dark:hover:bg-zinc-800"
              >
                {signing ? "Signing…" : "Sign in"}
              </button>
            </li>
          )}
          {error && (
            <li className="px-4 py-2 text-xs text-red-600 dark:text-red-400">
              {error}
            </li>
          )}
          <li>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(publicKey.toBase58());
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="block w-full px-4 py-2 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              {copied ? "Copied" : "Copy address"}
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setVisible(true);
              }}
              className="block w-full px-4 py-2 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              Change wallet
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                signOut();
                void disconnect();
              }}
              className="block w-full px-4 py-2 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              Disconnect
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}
