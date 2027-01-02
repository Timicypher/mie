import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import SolanaWalletProvider from "@/components/WalletProvider";
import WalletBar from "@/components/WalletBar";
import BottomBar from "@/components/BottomBar";
import BootSplash from "@/components/BootSplash";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "mie, your AI agent wallet on Solana",
  description:
    "An AI agent wallet on Solana. Chat to buy game top-ups and gift cards through escrow, swap SOL to USDC, and schedule actions, on devnet.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        {/* Apply the saved theme before first paint, no wrong-theme flash. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("mie-theme");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches)){document.documentElement.classList.add("dark")}else{document.documentElement.classList.remove("dark")}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#f4fbff] text-zinc-900 dark:bg-[#051c30] dark:text-zinc-100">
        <SolanaWalletProvider>
          <BootSplash />
          <WalletBar />
          {children}
          <BottomBar />
        </SolanaWalletProvider>
      </body>
    </html>
  );
}
