"use client";

import { useCallback, useEffect, useState } from "react";
import { authHeaders } from "@/lib/client-auth";
import { useSessionWallet } from "@/hooks/useSession";

export interface AgentWalletInfo {
  agentWallet: string;
  sol: number | null;
  usdc: number | null;
  loading: boolean;
  error: string;
  refresh: () => void;
}

/** The agent wallet for the signed-in wallet, from /api/agent-wallet. */
export function useAgentWallet(): AgentWalletInfo {
  const sessionWallet = useSessionWallet();
  const [agentWallet, setAgentWallet] = useState("");
  const [sol, setSol] = useState<number | null>(null);
  const [usdc, setUsdc] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!sessionWallet) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/agent-wallet?wallet=${sessionWallet}`, {
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error("Could not load the agent wallet.");
      const data = (await res.json()) as {
        agentWallet?: string;
        sol?: number;
        usdc?: number;
      };
      setAgentWallet(data.agentWallet ?? "");
      setSol(typeof data.sol === "number" ? data.sol : null);
      setUsdc(typeof data.usdc === "number" ? data.usdc : null);
    } catch {
      setError("Could not load the agent wallet right now.");
    } finally {
      setLoading(false);
    }
  }, [sessionWallet]);

  useEffect(() => {
    if (sessionWallet) void refresh();
  }, [sessionWallet, refresh]);

  return { agentWallet, sol, usdc, loading, error, refresh };
}
