# `hybrid-btc-1` interoperability

Qkey's test vectors let recovery tools and independent implementations check that the same recovery words produce identical public values. The [fixture](../fixtures/hybrid-btc-1.json) pairs one public, all-zero entropy input with all six supported algorithm combinations. Anyone can derive the fixture keys. Never fund a fixture address or use a fixture key for real signing.

## Key derivation

1. Encode the 32-byte `entropyHex` input as a 24-word English BIP-39 mnemonic. Qkey accepts recovery words in lowercase with whitespace normalized to single spaces.
2. Use BIP-39 with an empty BIP-39 passphrase to create the 64-byte seed. The KDF is PBKDF2-HMAC-SHA512 with 2,048 iterations and UTF-8 salt `mnemonic`.
3. For each chosen algorithm, run HKDF-SHA256 with the BIP-39 seed as input keying material, UTF-8 `hybrid-btc-1` as salt, the exact UTF-8 algorithm ID as `info`, and 32 bytes of output. Algorithm IDs are `secp256k1`, `ed25519`, `ML-DSA-44`, `ML-DSA-65`, and `ML-DSA-87`.
4. For secp256k1, interpret the result as a big-endian scalar. For an invalid scalar, retry HKDF with `info` values `secp256k1#1`, `secp256k1#2`, and `secp256k1#3` in order. Encode the public point as 33 compressed SEC1 bytes. For Ed25519, use the result as the 32-byte Ed25519 seed and encode the public key as 32 RFC 8032 bytes.
5. Use the ML-DSA HKDF output as the 32-byte seed for FIPS 204 deterministic key generation. The encoded public key is 1,312, 1,952, or 2,592 bytes for ML-DSA-44, ML-DSA-65, or ML-DSA-87, respectively.

For secp256k1, the fixture also includes the mainnet native SegWit address. Apply SHA-256 followed by RIPEMD-160 to the compressed public key and encode the resulting 20-byte witness program as SegWit v0 with Bech32 and the `bc` prefix. The ML-DSA key has no effect on that address or Bitcoin's spending rules.

## Public bundle and fingerprint

Each entry in `cases` is a `hybrid-btc-public` bundle with `version` set to `1`. Decode `classicalPublicKey` from hex and `postQuantumPublicKey` from standard Base64 before comparing byte arrays or calculating the fingerprint. `createdAt` is a fixed timestamp for these vectors and is independent of key derivation.

Let `P(bytes)` be a four-byte unsigned big-endian byte length followed by the bytes. Join the following byte strings in order and hash them with SHA-256. Encode the hash in lowercase hex.

1. UTF-8 `hybrid-btc-1`, with no length prefix.
2. `P` of the UTF-8 classical algorithm ID.
3. `P` of the raw classical public key.
4. `P` of the UTF-8 ML-DSA algorithm ID.
5. `P` of the raw ML-DSA public key.

For interoperability, compare the derived raw public keys and recomputed fingerprint with the fixture. For secp256k1, derive the address independently and compare it too. The fingerprint identifies the key pair. Authenticating identity or ownership requires a separate protocol.

Run `npm test -- tests/interoperability.test.ts` to check Qkey against the published fixture. These vectors describe Qkey's format and cover derivation and public output. The backup encryption formats are implemented separately in [`lib/seal.ts`](../lib/seal.ts).
