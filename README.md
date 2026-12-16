# Qkey

A browser tool that creates a hybrid key: a classical signature key (secp256k1 or Ed25519) and a NIST ML-DSA key, from the same 24-word backup. You can seal the wallet file with a passphrase (AES-256-GCM), with ML-KEM, or with both.

Private keys are generated in the browser. Nothing is uploaded.

This is preparation, not a wallet. Bitcoin does not check the post-quantum signature. Do not send savings to an address from this tool until you understand that, and until you have tested recovery.

## Run locally

Use Node.js 22.12 or newer.

```bash
npm ci
npm run dev
```

Open [Qkey on localhost](http://127.0.0.1:3847). `npm test` runs the derivation, backup, and interoperability checks. `npm run build` builds for production.

## What you get

- A 24-word BIP-39 phrase (empty passphrase) that restores both keys
- A native SegWit address when you choose Bitcoin
- A sealed wallet: passphrase, ML-KEM-512, ML-KEM-768, ML-KEM-1024, or ML-KEM-768 plus a passphrase
- A quantum estimate based on published costs, including the Litinski 2023 elliptic-curve figures
- A verify flow, a paper sheet, and a public link that carries only public keys

The derivation is `hybrid-btc-1`, documented on the How this works page and implemented in `lib/hybrid.ts` and `lib/seal.ts`.

## Try a recovery or build an integration

- [Recovery walkthrough](docs/recovery-walkthrough.md) uses a published test phrase and checks the result against a known fingerprint.
- [Interoperability guide](docs/interoperability.md) describes `hybrid-btc-1` byte by byte. The [JSON test vectors](fixtures/hybrid-btc-1.json) cover both classical algorithms and all three ML-DSA parameter sets, so an independent implementation can compare its public keys, fingerprints, and Bitcoin addresses with Qkey's.

## License

[MIT](LICENSE)
