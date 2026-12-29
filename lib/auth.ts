/**
 * Sign-in with Solana, server side only. No new dependencies, Node crypto only.
 *
 * Flow: the client asks for a nonce, the wallet signs a short message
 * containing it, the server verifies the Ed25519 signature against the
 * wallet's public key, then issues a session token good for 24 hours.
 * API routes accept a wallet address only when the request carries a
 * session token for that same wallet.
 *
 * Secrets: SESSION_SECRET must be set on the server (Vercel env var).
 * Without it, nonce issuance and verification refuse.
 */
import {
  createHmac,
  createPublicKey,
  randomBytes,
  timingSafeEqual,
  verify as cryptoVerify,
} from "node:crypto";
import { PublicKey } from "@solana/web3.js";
import { upsertUser } from "./queries";

const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const NONCE_TTL_MS = 10 * 60 * 1000; // 10 minutes

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET is not set on the server.");
  }
  return secret;
}

/** The exact message the wallet signs. Rebuilt on verify, so it must match. */
export function buildSignInMessage(
  walletAddress: string,
  nonce: string
): string {
  const issuedAt = Number(nonce.split(".")[1]);
  return (
    `Sign in to mie\n\nWallet: ${walletAddress}\nNonce: ${nonce}\n` +
    `Issued: ${new Date(issuedAt).toISOString()}`
  );
}

/**
 * Issue a one-time nonce for a wallet. The nonce carries its own
 * timestamp and an HMAC, so the server can check it is fresh and
 * unforgeable without storing it anywhere.
 */
export function issueNonce(walletAddress: string): {
  nonce: string;
  message: string;
} {
  const random = randomBytes(16).toString("hex");
  const issuedAt = Date.now();
  const payload = `${walletAddress}.${random}.${issuedAt}`;
  const mac = createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("hex");
  const nonce = `${random}.${issuedAt}.${mac}`;
  return { nonce, message: buildSignInMessage(walletAddress, nonce) };
}

function verifyNonce(walletAddress: string, nonce: string): void {
  const parts = nonce.split(".");
  if (parts.length !== 3) throw new Error("Bad nonce format.");
  const [random, issuedAtRaw, mac] = parts;
  const issuedAt = Number(issuedAtRaw);
  if (!Number.isFinite(issuedAt)) throw new Error("Bad nonce timestamp.");
  if (Date.now() - issuedAt > NONCE_TTL_MS) {
    throw new Error("Sign-in message expired, ask for a fresh one.");
  }
  const payload = `${walletAddress}.${random}.${issuedAt}`;
  const expected = createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("hex");
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new Error("Bad nonce.");
  }
}

/** Verify an Ed25519 signature from a Solana wallet over a message. */
function verifySignature(
  walletAddress: string,
  message: string,
  signatureBase64: string
): boolean {
  const pubkey = new PublicKey(walletAddress);
  // SPKI DER prefix for an Ed25519 key, then the raw 32-byte public key.
  const prefix = Buffer.from("302a300506032b6570032100", "hex");
  const der = Buffer.concat([prefix, Buffer.from(pubkey.toBytes())]);
  const key = createPublicKey({ key: der, format: "der", type: "spki" });
  return cryptoVerify(
    null,
    Buffer.from(message, "utf8"),
    key,
    Buffer.from(signatureBase64, "base64")
  );
}

/**
 * Verify a sign-in: nonce, message and signature must all check out.
 * Returns a session token for the wallet, and records the wallet as a user.
 */
export async function verifySignIn(input: {
  walletAddress: string;
  message: string;
  signature: string;
}): Promise<string> {
  const { walletAddress, message, signature } = input;
  // Throws on an invalid address, so a bad wallet never gets further.
  new PublicKey(walletAddress);
  const nonceLine = message
    .split("\n")
    .find((line) => line.startsWith("Nonce: "));
  if (!nonceLine) throw new Error("Sign-in message has no nonce.");
  const nonce = nonceLine.slice("Nonce: ".length).trim();
  verifyNonce(walletAddress, nonce);
  if (message !== buildSignInMessage(walletAddress, nonce)) {
    throw new Error("Sign-in message does not match.");
  }
  if (!verifySignature(walletAddress, message, signature)) {
    throw new Error("Signature does not match this wallet.");
  }
  await upsertUser(walletAddress);
  return createSessionToken(walletAddress);
}

/** HMAC-signed session token: base64url(payload).base64url(signature). */
export function createSessionToken(walletAddress: string): string {
  const payload = Buffer.from(
    JSON.stringify({ wallet: walletAddress, exp: Date.now() + SESSION_TTL_MS })
  ).toString("base64url");
  const sig = createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

/**
 * A route guard: the request must carry a session token for this wallet.
 * Returns a 401 Response when it does not, or null when it passes.
 * A missing SESSION_SECRET throws, so a misconfigured server fails loud
 * instead of silently letting requests through.
 */
export function requireWalletSession(
  request: Request,
  walletAddress: string
): Response | null {
  if (getSessionWallet(request) !== walletAddress) {
    return Response.json(
      { error: "Sign in with this wallet first." },
      { status: 401 }
    );
  }
  return null;
}

/**
 * Read the wallet from a request's Bearer session token, or null when
 * there is no valid token. A missing token is not an error here, the
 * route decides whether that wallet is required.
 */
export function getSessionWallet(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  const dot = token.lastIndexOf(".");
  if (dot < 1) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { wallet?: unknown; exp?: unknown };
    if (typeof data.wallet !== "string") return null;
    if (typeof data.exp !== "number" || data.exp < Date.now()) return null;
    // Throws on an invalid address, so a forged token never passes.
    new PublicKey(data.wallet);
    return data.wallet;
  } catch {
    return null;
  }
}
