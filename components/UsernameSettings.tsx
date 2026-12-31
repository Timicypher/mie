"use client";

import { useEffect, useState } from "react";

const NAME_KEY = "mie-user-name";
const LEGACY_NAME_KEY = "gumi-user-name";

/** Lets the user change the name mie greets them with. */
export const NAME_CHANGED_EVENT = "mie-name-changed";

/**
 * Username setting. Saves to the same key the landing page and the
 * chat greeting read from, and fires an event so the greeting updates
 * without a reload.
 */
export default function UsernameSettings() {
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    try {
      setName(
        localStorage.getItem(NAME_KEY) ??
          localStorage.getItem(LEGACY_NAME_KEY) ??
          ""
      );
    } catch {
      // No storage, the field stays empty.
    }
  }, []);

  function save() {
    const trimmed = name.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      localStorage.setItem(NAME_KEY, trimmed);
      window.dispatchEvent(new Event(NAME_CHANGED_EVENT));
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch {
      // No storage, the name only lasts for this visit.
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-sm font-semibold">Username</h2>
      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
        The name mie greets you with on the home page and in chat.
      </p>
      <div className="mt-3 flex items-center gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-transparent px-3 py-1.5 text-sm outline-none focus:border-sky-500 dark:border-zinc-700"
        />
        <button
          type="button"
          onClick={save}
          disabled={!name.trim() || saving}
          className="rounded-full bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
        >
          {saving ? "Saving…" : saved ? "Saved ✓" : "Save"}
        </button>
      </div>
    </section>
  );
}
