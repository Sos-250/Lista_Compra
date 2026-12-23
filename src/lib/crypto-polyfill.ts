// Without crypto.subtle, supabase-js falls back to the weaker "plain" PKCE method.
import * as Crypto from 'expo-crypto';

const g = globalThis as any;
g.crypto ??= {};
g.crypto.getRandomValues ??= Crypto.getRandomValues;
g.crypto.subtle ??= {
  digest: (_algorithm: string, data: BufferSource) =>
    Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, data),
};
