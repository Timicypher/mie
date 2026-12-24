import SpendingLimitSettings from "@/components/SpendingLimitSettings";

/** Settings page: the daily spending limit. */
export default function SettingsPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-4 pb-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Your limits and preferences.
        </p>
      </div>
      <SpendingLimitSettings />
    </main>
  );
}
