/**
 * Anchor program client for the mie escrow program, nothing else lives here.
 * Builds the initialize / confirm / refund instructions; the user's wallet
 * signs them. No agent logic, no swaps, no UI.
 *
 * Program ID: set ESCROW_PROGRAM_ID after `anchor deploy`. Until then it is
 * the placeholder below (sha256("mie-escrow") as base58, not a real
 * program) and `isEscrowProgramDeployed()` is false, so every builder
 * refuses instead of producing a transaction that could never land.
 */
import * as anchor from "@coral-xyz/anchor";
import {
  Connection,
  PublicKey,
  TransactionInstruction,
} from "@solana/web3.js";
import { BN } from "@coral-xyz/anchor";
import { USDC_MINT_DEVNET } from "./solana";

/** Placeholder program ID, replace with the real one after deployment. */
export const ESCROW_PROGRAM_ID_PLACEHOLDER =
  "9yzUpxqWDZp8QjcHQukfuaqpgAcLyXdf2eqaAkKq5f1s";

export const ESCROW_PROGRAM_ID: PublicKey = new PublicKey(
  process.env.ESCROW_PROGRAM_ID ?? ESCROW_PROGRAM_ID_PLACEHOLDER
);

export function isEscrowProgramDeployed(): boolean {
  const fromEnv = process.env.ESCROW_PROGRAM_ID;
  return Boolean(fromEnv) && fromEnv !== ESCROW_PROGRAM_ID_PLACEHOLDER;
}

/** Well-known program IDs (hard-coded so no extra dependency is needed). */
export const TOKEN_PROGRAM_ID = new PublicKey(
  "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
);
export const ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey(
  "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
);

/** Derive the associated token account for (owner, mint). */
export async function getAssociatedTokenAddress(
  mint: PublicKey,
  owner: PublicKey
): Promise<PublicKey> {
  const [address] = await PublicKey.findProgramAddress(
    [owner.toBuffer(), TOKEN_PROGRAM_ID.toBuffer(), mint.toBuffer()],
    ASSOCIATED_TOKEN_PROGRAM_ID
  );
  return address;
}

/**
 * Order IDs from Supabase are UUIDs (36 chars with hyphens), but a PDA seed
 * can be at most 32 bytes. Stripping the hyphens leaves exactly 32 hex
 * chars, which fits. The same value must be used everywhere: the PDA
 * derivation and the order_id passed to the program, so both sides agree.
 * Short IDs without hyphens pass through unchanged.
 */
export function toEscrowOrderId(orderId: string): string {
  const seed = orderId.replace(/-/g, "");
  if (seed.length > 32) {
    throw new Error(
      `Order ID is too long for an escrow seed after removing hyphens (${seed.length} chars, max 32).`
    );
  }
  return seed;
}

/** PDA for an escrow: ["escrow", buyer, orderId]. */
export async function deriveEscrowPda(
  buyer: PublicKey,
  orderId: string
): Promise<[PublicKey, number]> {
  return PublicKey.findProgramAddress(
    [Buffer.from("escrow"), buyer.toBuffer(), Buffer.from(toEscrowOrderId(orderId))],
    ESCROW_PROGRAM_ID
  );
}

// ---------------------------------------------------------------------------
// Inline IDL, must match programs/mie-escrow exactly.
// ---------------------------------------------------------------------------
const MIE_ESCROW_IDL = {
  address: ESCROW_PROGRAM_ID.toBase58(),
  metadata: { name: "mie_escrow", version: "0.1.0", spec: "0.1.0" },
  instructions: [
    {
      name: "initializeEscrow",
      discriminator: [243, 160, 77, 153, 11, 92, 48, 209],
      accounts: [
        { name: "escrow", writable: true, signer: false },
        { name: "buyer", writable: true, signer: true },
        { name: "seller", writable: false, signer: false },
        { name: "buyerUsdc", writable: true, signer: false },
        { name: "escrowUsdc", writable: true, signer: false },
        { name: "usdcMint", writable: false, signer: false },
        { name: "tokenProgram", writable: false, signer: false },
        { name: "associatedTokenProgram", writable: false, signer: false },
        { name: "systemProgram", writable: false, signer: false },
        { name: "rent", writable: false, signer: false },
      ],
      args: [
        { name: "amount", type: "u64" },
        { name: "expiry", type: "i64" },
        { name: "orderId", type: "string" },
      ],
    },
    {
      name: "confirmDelivery",
      discriminator: [11, 109, 227, 53, 179, 190, 88, 155],
      accounts: [
        { name: "escrow", writable: true, signer: false },
        { name: "buyer", writable: false, signer: true },
        { name: "seller", writable: false, signer: false },
        { name: "escrowUsdc", writable: true, signer: false },
        { name: "sellerUsdc", writable: true, signer: false },
        { name: "usdcMint", writable: false, signer: false },
        { name: "tokenProgram", writable: false, signer: false },
      ],
      args: [],
    },
    {
      name: "refund",
      discriminator: [2, 96, 183, 251, 63, 208, 46, 46],
      accounts: [
        { name: "escrow", writable: true, signer: false },
        { name: "buyer", writable: false, signer: true },
        { name: "buyerUsdc", writable: true, signer: false },
        { name: "escrowUsdc", writable: true, signer: false },
        { name: "usdcMint", writable: false, signer: false },
        { name: "tokenProgram", writable: false, signer: false },
      ],
      args: [],
    },
  ],
  accounts: [
    {
      name: "escrow",
      discriminator: [31, 213, 123, 187, 186, 22, 218, 155],
    },
  ],
  errors: [
    { code: 6000, name: "EscrowAlreadySettled", msg: "Escrow already settled" },
    { code: 6001, name: "EscrowNotExpired", msg: "Escrow has not expired yet" },
    { code: 6002, name: "Unauthorized", msg: "Unauthorized" },
    { code: 6003, name: "InvalidAmount", msg: "Amount must be greater than zero" },
    { code: 6004, name: "OrderIdTooLong", msg: "Order ID is too long (max 32 chars)" },
  ],
  types: [],
} as unknown as anchor.Idl;

function getProgram(connection: Connection): anchor.Program {
  if (!isEscrowProgramDeployed()) {
    throw new Error(
      "Escrow program is not deployed yet: set ESCROW_PROGRAM_ID to the " +
        "real program address after `anchor deploy` (see programs/mie-escrow/README.md)."
    );
  }
  // Read-only wallet: instruction building needs a publicKey, not a signer.
  const readOnlyWallet = {
    publicKey: PublicKey.default,
    signTransaction: async () => {
      throw new Error("Read-only wallet cannot sign");
    },
    signAllTransactions: async () => {
      throw new Error("Read-only wallet cannot sign");
    },
  };
  const provider = new anchor.AnchorProvider(
    connection,
    readOnlyWallet as never,
    { commitment: "confirmed" }
  );
  return new anchor.Program(MIE_ESCROW_IDL, provider);
}

export interface InitializeEscrowParams {
  buyer: PublicKey;
  seller: PublicKey;
  orderId: string;
  /** Amount in USDC (human units, e.g. 1.6). Converted to 6-decimal base units. */
  amountUsdc: number;
  /** Unix timestamp (seconds) after which a refund is allowed. */
  expiry: number;
}

/** Build the unsigned initialize_escrow instruction for the user's wallet. */
export async function buildInitializeEscrowInstruction(
  connection: Connection,
  params: InitializeEscrowParams
): Promise<{ instruction: TransactionInstruction; escrowPda: PublicKey }> {
  const program = getProgram(connection);
  const [escrowPda] = await deriveEscrowPda(params.buyer, params.orderId);
  const buyerUsdc = await getAssociatedTokenAddress(
    USDC_MINT_DEVNET,
    params.buyer
  );
  const escrowUsdc = await getAssociatedTokenAddress(
    USDC_MINT_DEVNET,
    escrowPda
  );
  const instruction = await (
    program.methods as never as {
      initializeEscrow: (
        amount: BN,
        expiry: BN,
        orderId: string
      ) => {
        accounts: (a: Record<string, PublicKey>) => {
          instruction: () => Promise<TransactionInstruction>;
        };
      };
    }
  )
    .initializeEscrow(
      new BN(Math.round(params.amountUsdc * 1_000_000)),
      new BN(params.expiry),
      toEscrowOrderId(params.orderId)
    )
    .accounts({
      escrow: escrowPda,
      buyer: params.buyer,
      seller: params.seller,
      buyerUsdc,
      escrowUsdc,
      usdcMint: USDC_MINT_DEVNET,
      tokenProgram: TOKEN_PROGRAM_ID,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      systemProgram: anchor.web3.SystemProgram.programId,
      rent: anchor.web3.SYSVAR_RENT_PUBKEY,
    })
    .instruction();
  return { instruction, escrowPda };
}

export interface SettleParams {
  buyer: PublicKey;
  seller: PublicKey;
  escrow: PublicKey;
}

/** Build the unsigned confirm_delivery instruction (buyer releases funds). */
export async function buildConfirmDeliveryInstruction(
  connection: Connection,
  params: SettleParams
): Promise<TransactionInstruction> {
  const program = getProgram(connection);
  const escrowUsdc = await getAssociatedTokenAddress(
    USDC_MINT_DEVNET,
    params.escrow
  );
  const sellerUsdc = await getAssociatedTokenAddress(
    USDC_MINT_DEVNET,
    params.seller
  );
  return (
    program.methods as never as {
      confirmDelivery: () => {
        accounts: (a: Record<string, PublicKey>) => {
          instruction: () => Promise<TransactionInstruction>;
        };
      };
    }
  )
    .confirmDelivery()
    .accounts({
      escrow: params.escrow,
      buyer: params.buyer,
      seller: params.seller,
      escrowUsdc,
      sellerUsdc,
      usdcMint: USDC_MINT_DEVNET,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .instruction();
}

/** Build the unsigned refund instruction (buyer, after expiry). */
export async function buildRefundInstruction(
  connection: Connection,
  params: { buyer: PublicKey; escrow: PublicKey }
): Promise<TransactionInstruction> {
  const program = getProgram(connection);
  const escrowUsdc = await getAssociatedTokenAddress(
    USDC_MINT_DEVNET,
    params.escrow
  );
  const buyerUsdc = await getAssociatedTokenAddress(
    USDC_MINT_DEVNET,
    params.buyer
  );
  return (
    program.methods as never as {
      refund: () => {
        accounts: (a: Record<string, PublicKey>) => {
          instruction: () => Promise<TransactionInstruction>;
        };
      };
    }
  )
    .refund()
    .accounts({
      escrow: params.escrow,
      buyer: params.buyer,
      buyerUsdc,
      escrowUsdc,
      usdcMint: USDC_MINT_DEVNET,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .instruction();
}
