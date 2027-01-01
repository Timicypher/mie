"use client";

import { useState } from "react";
import {
  getLocalWalletAddress,
  getLocalWalletSecret,
  getOrCreateLocalWallet,
} from "@/lib/local-wallet";
import { useActiveWallet, useSignIn } from "@/hooks/useSession";

/**
 * The device wallet setting. mie can create a wallet for the user on
 * this device, with its own recovery phrase. The phrase is the base58
 * secret key, shown behind a reveal button and never sent anywhere.
 * Anyone with it controls the wallet, so the user is told to save it
 * somewhere safe.
 */
export default function LocalWalletSettings() {
  const active = useActiveWallet();
  const { signInWithLocal, signing } = useSignIn();
  const [version, setVersion] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  void version;

  const address = getLocalWalletAddress();
  const secret = getLocalWalletSecret();
  const isAgentic = active?.mode === "agentic";

  function create() {
    getOrCreateLocalWallet();
    setRevealed(true);
    setVersion((v) => v + 1);
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable, the text is still shown to copy by hand.
    }
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-sm font-semibold">Your wallet on this device</h2>
      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
        A fresh wallet mie creates for you on this device, with its own
        recovery phrase. It is the wallet the Agentic wallet acts from.
      </p>
      {!address ? (
        <div className="mt-3">
          <button
            type="button"
            onClick={create}
            className="rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
          >
            Create a wallet
          </button>
        </div>
      ) : (
        <div className="mt-3">
          <p className="break-all text-xs text-zinc-600 dark:text-zinc-300">
            {address}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void copy(address)}
              className="rounded-full border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {copied ? "Copied ✓" : "Copy address"}
            </button>
            {isAgentic ? (
              <span className="rounded-full bg-green-100 px-3 py-1.5 text-xs font-semibold text-green-800 dark:bg-green-900/40 dark:text-green-300">
                Agentic wallet active
              </span>
            ) : (
              <button
                type="button"
                disabled={signing}
                onClick={() => void signInWithLocal()}
                className="rounded-full bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
              >
                {signing ? "Starting…" : "Continue with Agentic wallet"}
              </button>
            )}
          </div>
          <div className="mt-3 rounded-xl border border-dashed border-zinc-300 p-3 dark:border-zinc-700">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold">Recovery phrase</h3>
              <button
                type="button"
                onClick={() => setRevealed((r) => !r)}
                className="text-xs font-medium text-sky-600 underline-offset-2 hover:underline dark:text-sky-400"
              >
                {revealed ? "Hide" : "Show"}
              </button>
            </div>
            {revealed && secret ? (
              <>
                <p className="mt-2 break-all text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                  {secret}
                </p>
                <button
                  type="button"
                  onClick={() => void copy(secret)}
                  className="mt-2 rounded-full border border-zinc-300 px-3 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  {copied ? "Copied ✓" : "Copy phrase"}
                </button>
              </>
            ) : (
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Hidden until you tap Show.
              </p>
            )}
            <p className="mt-2 text-[11px] leading-relaxed text-amber-600 dark:text-amber-400">
              Save this somewhere safe. Anyone with it controls this
              wallet, and it only lives on this device.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
