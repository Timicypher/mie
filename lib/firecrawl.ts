/**
 * Firecrawl — live price fetching only.
 * Scrapes the real Nigerian top-up stores so the catalog shows live prices
 * instead of the seed data in lib/catalog.ts.
 *
 * Requires FIRECRAWL_API_KEY. Without it the caller just keeps the seed
 * catalog — the app never breaks over a missing key.
 * Docs: https://docs.firecrawl.dev
 */
import { CATALOG, type CatalogItem } from "./catalog";

const FIRECRAWL_API = "https://api.firecrawl.dev/v1/scrape";

/** Store pages whose prices we track. Kept tiny on purpose for the demo. */
const PRICE_SOURCES: { itemId: string; url: string }[] = [
  {
    itemId: "codm-80cp",
    url: "https://www.kolagold.com/games",
  },
  {
    itemId: "codm-420cp",
    url: "https://www.xparena.net/store/product/codm-topup",
  },
];

export function isFirecrawlConfigured(): boolean {
  return Boolean(process.env.FIRECRAWL_API_KEY);
}

interface FirecrawlResponse {
  success: boolean;
  data?: { markdown?: string };
}

/** Scrape one page's markdown and pull the first ₦ price out of it. */
async function scrapeNairaPrice(url: string): Promise<number | null> {
  const apiKey = process.env.FIRECRAWL_API_KEY as string;
  const res = await fetch(FIRECRAWL_API, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ url, formats: ["markdown"] }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as FirecrawlResponse;
  const markdown = data.data?.markdown ?? "";
  const match = markdown.match(/₦\s?([\d,]+)/);
  if (!match) return null;
  return Number(match[1].replace(/,/g, ""));
}

/**
 * Refresh catalog prices from live store pages. Items whose scrape fails
 * keep their seed price — a failed scrape never empties the catalog.
 * Returns the catalog with a `live` flag per item.
 */
export async function fetchLivePrices(): Promise<
  (CatalogItem & { live: boolean })[]
> {
  if (!isFirecrawlConfigured()) {
    return CATALOG.map((item) => ({ ...item, live: false }));
  }
  const refreshed = new Map<string, number>();
  for (const source of PRICE_SOURCES) {
    try {
      const price = await scrapeNairaPrice(source.url);
      if (price) refreshed.set(source.itemId, price);
    } catch {
      // Keep the seed price for this item.
    }
  }
  return CATALOG.map((item) => {
    const liveNgn = refreshed.get(item.id);
    if (!liveNgn) return { ...item, live: false };
    return { ...item, priceNgn: liveNgn, live: true };
  });
}
