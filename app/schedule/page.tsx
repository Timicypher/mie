import ScheduleForm from "@/components/ScheduleForm";

/** Schedule page: ask Gumi to do something later. */
export default function SchedulePage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-4 pb-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Schedule</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Set an action for later — Gumi runs it at that time, inside your
          spending limit.
        </p>
      </div>
      <ScheduleForm />
    </main>
  );
}
