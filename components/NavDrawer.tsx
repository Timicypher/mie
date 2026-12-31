"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/chat", label: "Chat" },
  { href: "/topups", label: "Top-ups" },
  { href: "/orders", label: "Orders" },
  { href: "/history", label: "History" },
  { href: "/schedule", label: "Schedule" },
  { href: "/settings", label: "Settings" },
];

/**
 * Swipeable navigation drawer, like the chat-history sidebar in a
 * chat app. Opens by swiping right from the left edge of the screen,
 * or by tapping the mie logo. Closes by swiping left, tapping the
 * backdrop, tapping a link, or pressing Escape.
 */
export default function NavDrawer({
  open,
  onOpen,
  onClose,
}: {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const gesture = useRef<{
    startX: number;
    startY: number;
    mode: "open" | "close" | null;
  }>({ startX: 0, startY: 0, mode: null });

  useEffect(() => {
    if (open) onClose();
    // Close the drawer whenever the page changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    function onTouchStart(e: TouchEvent) {
      const t = e.touches[0];
      gesture.current = {
        startX: t.clientX,
        startY: t.clientY,
        mode: !open && t.clientX <= 24 ? "open" : open ? "close" : null,
      };
    }

    function onTouchMove(e: TouchEvent) {
      const g = gesture.current;
      if (!g.mode) return;
      const t = e.touches[0];
      const dx = t.clientX - g.startX;
      const dy = t.clientY - g.startY;
      if (Math.abs(dx) < Math.abs(dy)) return;
      if (g.mode === "open" && dx > 60) {
        gesture.current.mode = null;
        onOpen();
      } else if (g.mode === "close" && dx < -60) {
        gesture.current.mode = null;
        onClose();
      }
    }

    function onTouchEnd() {
      gesture.current.mode = null;
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }

    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onOpen, onClose]);

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/40 transition-opacity duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        aria-label="Menu"
        className={`fixed left-0 top-0 z-50 flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-xl transition-transform duration-300 ease-in-out dark:bg-zinc-900 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-2 border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
          <span className="text-xl font-bold tracking-tight">mie</span>
          <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
            DEVNET
          </span>
        </div>
        <nav className="flex flex-col gap-1 px-3 py-3">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                  active
                    ? "bg-sky-50 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300"
                    : "text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <p className="mt-auto px-4 pb-4 text-[11px] text-zinc-400">
          Devnet demo · Not real money
        </p>
      </aside>
    </>
  );
}
