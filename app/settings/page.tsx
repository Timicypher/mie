import SettingsProfile from "@/components/SettingsProfile";
import SpendingLimitSettings from "@/components/SpendingLimitSettings";
import UsernameSettings from "@/components/UsernameSettings";
import VoiceSettings from "@/components/VoiceSettings";
import AgentWalletSettings from "@/components/AgentWalletSettings";
import LocalWalletSettings from "@/components/LocalWalletSettings";

/** Settings page: profile, username, wallets, spending limit, voice. */
export default function SettingsPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-4 pb-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Your name, voice, limits, wallets and preferences.
        </p>
      </div>

      <SettingsProfile />

      <section>
        <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Profile
        </h2>
        <UsernameSettings />
      </section>

      <section>
        <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Wallet
        </h2>
        <div className="flex flex-col gap-4">
          <LocalWalletSettings />
          <AgentWalletSettings />
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Spending
        </h2>
        <SpendingLimitSettings />
      </section>

      <section>
        <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Voice
        </h2>
        <VoiceSettings />
      </section>
    </main>
  );
}
