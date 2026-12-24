import ChatPanel from "@/components/ChatPanel";
import SupportedWallets from "@/components/SupportedWallets";

/**
 * Chat is dynamic: it reads `?say=` from the URL, so it cannot be
 * prerendered statically.
 */
export const instant = false;

/**
 * Chat page. A `?say=` link (from the Top-ups page) sends that
 * message to Gumi as soon as the page loads.
 */
export default async function ChatPage({
  searchParams,
}: {
  searchParams: Promise<{ say?: string }>;
}) {
  const { say } = await searchParams;
  const seed = say ? { text: say, nonce: Date.now() } : null;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-4 pb-10">
      <SupportedWallets />
      <ChatPanel externalMessage={seed} />
    </main>
  );
}
