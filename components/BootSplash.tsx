"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import MieHead from "@/components/MieHead";
import { useSessionWallet } from "@/hooks/useSession";

/**
 * The loading splash: a full-screen page in the sky blue and white
 * theme with the floating head large, "mie" in lowercase, and a
 * liquid line that fills over about 2 seconds with a slow, unhurried
 * ease, then fades out. It shows on every fresh page load, because
 * it lives in the root layout and the layout mounts once per load.
 *
 * When the line finishes, it routes by session: signed in stays on
 * the main chat home, not signed in goes to the landing page. On any
 * other page it just fades away and leaves the user where they are.
 */
export default function BootSplash() {
  const router = useRouter();
  const pathname = usePathname();
  const sessionWallet = useSessionWallet();
  const [phase, setPhase] = useState<"loading" | "fading" | "done">(
    "loading"
  );
  const routed = useRef(false);

  // The line fills for 2s, then the splash fades for 450ms.
  useEffect(() => {
    const fade = setTimeout(() => setPhase("fading"), 2000);
    const away = setTimeout(() => setPhase("done"), 2450);
    return () => {
      clearTimeout(fade);
      clearTimeout(away);
    };
  }, []);

  // Route once, as the fade starts, so the next page is already
  // there when the splash is gone.
  useEffect(() => {
    if (phase !== "fading" || routed.current) return;
    routed.current = true;
    if (pathname === "/" && !sessionWallet) {
      router.replace("/welcome");
    } else if (pathname === "/welcome" && sessionWallet) {
      router.replace("/");
    }
  }, [phase, pathname, sessionWallet, router]);

  if (phase === "done") return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#f4fbff] transition-opacity duration-500 dark:bg-[#051c30] ${
        phase === "fading" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <MieHead size={110} float />
      <p className="mt-5 text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
        mie
      </p>
      <div className="relative mt-6 h-2.5 w-48 overflow-visible rounded-full bg-sky-100 dark:bg-sky-900/40">
        <div className="mie-liquid-fill absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-sky-400 to-sky-600">
          <span className="mie-liquid-blob absolute -right-2 top-1/2 h-4 w-4 rounded-full bg-sky-400" />
        </div>
      </div>
    </div>
  );
}
