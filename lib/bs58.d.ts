/**
 * Minimal types for bs58, which ships no declarations of its own.
 * bs58 is already installed through @solana/web3.js, so this file
 * only teaches TypeScript its shape, it adds no dependency.
 */
declare module "bs58" {
  export function encode(buffer: Uint8Array): string;
  export function decode(string: string): Uint8Array;
  const bs58: {
    encode: (buffer: Uint8Array) => string;
    decode: (string: string) => Uint8Array;
  };
  export default bs58;
}
