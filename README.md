# Qkey

A browser tool that creates a hybrid key: a classical signature key (secp256k1 or Ed25519) and a NIST ML-DSA key, from the same 24-word backup. You can seal the wallet file with a passphrase (AES-256-GCM), with ML-KEM, or with both.

Private keys are generated in the browser. Nothing is uploaded.

This is preparation, not a wallet. Bitcoin does not check the post-quantum signature. Do not send savings to an address from this tool until you understand that, and until you have tested recovery.

## Run

```bash
npm install
npm run dev
```

Open the local URL printed by the dev server. `npm test` runs the derivation, seal, and estimate checks. `npm run build` builds for production.

## What you get

- A 24-word BIP-39 phrase (empty passphrase) that restores both keys
- A native SegWit address when you choose Bitcoin
- A sealed wallet: passphrase, ML-KEM-512, ML-KEM-768, ML-KEM-1024, or ML-KEM-768 plus a passphrase
- A quantum estimate based on published costs, including the Litinski 2023 elliptic-curve figures
- A verify flow, a paper sheet, and a public link that carries only public keys

The derivation is `hybrid-btc-1`, documented on the How this works page and implemented in `lib/hybrid.ts` and `lib/seal.ts`.
