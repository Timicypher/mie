/**
 * Catalog data only — no fetching, no pricing logic, no UI.
 *
 * These are SEED prices from real Nigerian top-up stores (checked 28 Nov
 * 2026: Codashop Nigeria, KolaGold, XP Arena). They are the starting catalog
 * for the demo; lib/firecrawl.ts refreshes them from live store pages when
 * a Firecrawl key is configured.
 */
export interface CatalogItem {
  id: string;
  game: string;
  name: string;
  detail: string;
  priceUsd: number;
  priceNgn: number;
}

export const CATALOG: CatalogItem[] = [
  {
    id: "codm-80cp",
    game: "Call of Duty: Mobile",
    name: "80 CP",
    detail: "COD Points — battle pass, skins, weapons",
    priceUsd: 1.6,
    priceNgn: 1600,
  },
  {
    id: "codm-420cp",
    game: "Call of Duty: Mobile",
    name: "420 CP",
    detail: "COD Points — battle pass + crate pulls",
    priceUsd: 7.5,
    priceNgn: 7425,
  },
  {
    id: "codm-2400cp",
    game: "Call of Duty: Mobile",
    name: "2,400 CP",
    detail: "COD Points — big bundle",
    priceUsd: 37.0,
    priceNgn: 37125,
  },
  {
    id: "ff-100diamonds",
    game: "Free Fire",
    name: "100 Diamonds",
    detail: "Free Fire diamonds — crates, characters",
    priceUsd: 1.0,
    priceNgn: 1471,
  },
  {
    id: "ff-310diamonds",
    game: "Free Fire",
    name: "310 Diamonds",
    detail: "Free Fire diamonds — bundle",
    priceUsd: 3.0,
    priceNgn: 4400,
  },
  {
    id: "steam-10",
    game: "Steam",
    name: "$10 Steam Gift Card",
    detail: "Steam wallet code — games, DLC, items",
    priceUsd: 10.0,
    priceNgn: 15000,
  },
  {
    id: "steam-25",
    game: "Steam",
    name: "$25 Steam Gift Card",
    detail: "Steam wallet code — games, DLC, items",
    priceUsd: 25.0,
    priceNgn: 37500,
  },
];

export function findCatalogItem(id: string): CatalogItem | undefined {
  return CATALOG.find((item) => item.id === id);
}

/** Match a chat phrase ("80 cp", "steam", "free fire diamonds") to an item. */
export function matchCatalogItem(text: string): CatalogItem | undefined {
  const lower = text.toLowerCase();
  // Prefer an exact CP/diamond amount match first.
  const amountMatch = lower.match(/(\d[\d,]*)\s*(cp|diamonds?)/);
  if (amountMatch) {
    const amount = Number(amountMatch[1].replace(/,/g, ""));
    const unit = amountMatch[2];
    const byAmount = CATALOG.find((item) => {
      const itemAmount = Number(item.name.replace(/[^0-9]/g, ""));
      return (
        itemAmount === amount &&
        (unit.startsWith("cp")
          ? item.name.toLowerCase().includes("cp")
          : item.name.toLowerCase().includes("diamond"))
      );
    });
    if (byAmount) return byAmount;
  }
  if (lower.includes("steam")) {
    // "$25" in the message means the $25 card, "$10" the $10 card.
    const dollarMatch = lower.match(/\$(\d+)/);
    if (dollarMatch) {
      const dollars = Number(dollarMatch[1]);
      const byPrice = CATALOG.find(
        (item) =>
          item.game === "Steam" && Math.round(item.priceUsd) === dollars
      );
      if (byPrice) return byPrice;
    }
    return CATALOG.find((item) => item.id === "steam-10");
  }
  if (lower.includes("free fire") || lower.includes("diamond")) {
    return CATALOG.find((item) => item.id === "ff-100diamonds");
  }
  if (lower.includes("cod") || lower.includes("cp")) {
    return CATALOG.find((item) => item.id === "codm-80cp");
  }
  return undefined;
}
