# Rehearse a recovery with test keys

This exercise uses public test words. Anyone can recover these keys. Never send funds to a test address or use it to receive payments.

1. Run `npm ci` and `npm run dev`, then open [Verify on localhost](http://127.0.0.1:3847/verify).
2. Under **Recovery words**, paste the `mnemonic` from the [test fixture](../fixtures/hybrid-btc-1.json).
3. Select **Bitcoin** and **ML-DSA-65**, then choose **Rebuild public keys**.
4. Find the fixture entry whose `algorithms` is `secp256k1+ML-DSA-65`. Compare the displayed Bitcoin address and fingerprint with `address` and `fingerprint`. Read the two fingerprint lines as one string.
5. Switch to **ML-DSA-44** and rebuild using the same words. Compare with the corresponding entry. The Bitcoin address stays the same and the fingerprint changes because the ML-DSA key changed.

For a sealed-file exercise, generate a fresh throwaway key on your local instance, download its ML-KEM-768 backup, and open it in the **Key file** tab using the same 24 words. Compare its fingerprint with the one shown at generation. Keep generated words and sealed files out of the repository and issue tracker.
