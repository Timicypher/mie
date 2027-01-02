"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { WalletReadyState } from "@solana/wallet-adapter-base";
import {
  getLocalWalletAddress,
  getWalletMode,
  setWalletMode,
} from "@/lib/local-wallet";
import { useActiveWallet, useSessionWallet, useSignIn } from "@/hooks/useSession";
import { useWalletError } from "./WalletProvider";

/**
 * The top-right wallet button. While disconnected it opens a choice:
 * connect a wallet (the usual list) or continue with the Agentic
 * wallet (mie's own wallet on this device, no extension needed).
 *
 * Why the sheet exists: the stock WalletMultiButton remembers the
 * last wallet in localStorage, and once one is remembered it connects
 * straight to it on tap instead of showing the list. That sent Timi
 * straight to Phantom with no way to pick another wallet.
 */
export default function ConnectButton({
  label = "Connect Wallet",
  variant = "primary",
}: {
  label?: string;
  variant?: "primary" | "secondary";
} = {}) {
  const { publicKey, disconnect, select, wallet, connected, connecting } =
    useWallet();
  const { setVisible } = useWalletModal();
  const [menuOpen, setMenuOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const sessionWallet = useSessionWallet();
  const active = useActiveWallet();
  const { signIn, signInWithLocal, signOut, signing, error } = useSignIn();
  const { error: walletError, setError: setWalletError } = useWalletError();

  // Keep the stored mode truthful: the adapter in use means
  // connected mode, and a gone adapter means no mode at all. The
  // Agentic mode is only ever set by picking it in the sheet.
  useEffect(() => {
    if (publicKey && getWalletMode() === "agentic") {
      setWalletMode("connected");
    } else if (!publicKey && getWalletMode() === "connected") {
      setWalletMode(null);
    }
  }, [publicKey]);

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

  useEffect(() => {
    if (!sheetOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setSheetOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheetOpen]);

  function openWalletList() {
    // Forget any wallet remembered from an earlier session, so
    // picking one in the list always starts a fresh connection.
    // Without this, tapping an already-remembered wallet does
    // nothing: the list closes and no connection is attempted.
    setWalletError(null);
    select(null);
    setVisible(true);
  }

  async function continueAgentic() {
    if (active?.mode === "agentic") {
      setSheetOpen(false);
      return;
    }
    const ok = await signInWithLocal();
    if (ok) setSheetOpen(false);
  }

  const isAgentic = active?.mode === "agentic";
  const localAddress = isAgentic ? getLocalWalletAddress() : null;

  const sheet = sheetOpen && (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="How do you want to start?"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black/40"
        onClick={() => setSheetOpen(false)}
      />
      <div className="relative w-full max-w-sm rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-3xl dark:bg-zinc-900">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold tracking-tight">
              How do you want to start?
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Pick one. You can switch any time.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSheetOpen(false)}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            ✕
          </button>
        </div>
        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              setSheetOpen(false);
              openWalletList();
            }}
            className="rounded-2xl border border-zinc-200 p-3 text-left hover:border-sky-300 hover:bg-sky-50/50 dark:border-zinc-700 dark:hover:border-sky-700 dark:hover:bg-sky-900/20"
          >
            <span className="block text-sm font-semibold">
              Connect a wallet
            </span>
            <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
              Use Phantom or another Solana wallet. You sign each action
              yourself.
            </span>
          </button>
          <button
            type="button"
            disabled={signing}
            onClick={() => void continueAgentic()}
            className="rounded-2xl border border-sky-300 bg-sky-50 p-3 text-left hover:bg-sky-100/60 disabled:opacity-50 dark:border-sky-700 dark:bg-sky-900/30 dark:hover:bg-sky-900/40"
          >
            <span className="flex items-center gap-2 text-sm font-semibold">
              Continue with Agentic wallet
              <span className="rounded-full bg-sky-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                Recommended
              </span>
            </span>
            <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
              mie gets its own wallet and acts on your word. No signing
              every step, and your spending cap still applies.
            </span>
          </button>
        </div>
        {error && (
          <p className="mt-2 text-xs text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
        <p className="mt-3 text-center text-[11px] text-zinc-400">
          Devnet for now, so everything here is test funds. Nothing real
          moves until mainnet.
        </p>
      </div>
    </div>
  );

  if (!active) {
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className={
            variant === "secondary"
              ? "rounded-full border border-sky-600 bg-white px-4 py-2 text-sm font-semibold text-sky-700 hover:bg-sky-50 dark:border-sky-500 dark:bg-transparent dark:text-sky-300 dark:hover:bg-sky-900/20"
              : "rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
          }
        >
          {label}
        </button>
        {shownError && (
          <p className="absolute right-0 top-full z-50 mt-2 w-64 text-right text-xs font-medium text-red-600 dark:text-red-400">
            {shownError}
          </p>
        )}
        {sheet}
      </div>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setMenuOpen((o) => !o)}
        aria-expanded={menuOpen}
        className="flex items-center gap-1.5 rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
      >
        {isAgentic && (
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-green-300"
          />
        )}
        {isAgentic ? "Agent wallet" : (wallet?.adapter.name ?? "Wallet")}
      </button>
      {menuOpen && (
        <ul className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-xl border border-zinc-200 bg-white py-1 text-sm shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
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
                onClick={() =>
                  void (isAgentic ? signInWithLocal() : signIn())
                }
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
                const address = isAgentic
                  ? localAddress
                  : publicKey?.toBase58();
                if (!address) return;
                await navigator.clipboard.writeText(address);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="block w-full px-4 py-2 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              {copied ? "Copied" : "Copy address"}
            </button>
          </li>
          {isAgentic && (
            <li>
              <Link
                href="/settings"
                onClick={() => setMenuOpen(false)}
                className="block w-full px-4 py-2 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800"
              >
                Recovery phrase
              </Link>
            </li>
          )}
          <li>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                if (isAgentic) {
                  setSheetOpen(true);
                } else {
                  setVisible(true);
                }
              }}
              className="block w-full px-4 py-2 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              {isAgentic ? "Switch wallet" : "Change wallet"}
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                signOut();
                if (isAgentic) {
                  setWalletMode(null);
                } else {
                  void disconnect();
                }
              }}
              className="block w-full px-4 py-2 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              Disconnect
            </button>
          </li>
        </ul>
      )}
      {sheet}
    </div>
  );
}
