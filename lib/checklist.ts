export const WALLETS = [
  { id: "core", name: "Bitcoin Core", group: "desktop" },
  { id: "sparrow", name: "Sparrow", group: "desktop" },
  { id: "electrum", name: "Electrum", group: "desktop" },
  { id: "ledger", name: "Ledger", group: "hardware" },
  { id: "trezor", name: "Trezor", group: "hardware" },
  { id: "coldcard", name: "Coldcard", group: "hardware" },
  { id: "bluewallet", name: "BlueWallet", group: "phone" },
  { id: "muun", name: "Muun", group: "phone" },
  { id: "phoenix", name: "Phoenix", group: "phone" },
  { id: "exodus", name: "Exodus", group: "phone" },
] as const;

export const CHAINS = [
  { id: "ethereum", name: "Ethereum or MetaMask" },
  { id: "solana", name: "Solana or Phantom" },
] as const;

export const STAKES = [
  {
    id: "practice",
    title: "Practice only",
    detail: "I want to learn the steps. No coins, or coins I have already decided to throw away.",
  },
  {
    id: "small",
    title: "A small amount",
    detail: "I might send an amount I can afford to lose.",
  },
  {
    id: "savings",
    title: "Savings",
    detail: "This is money I cannot afford to lose.",
  },
] as const;

export type WalletId = (typeof WALLETS)[number]["id"];
export type ChainId = (typeof CHAINS)[number]["id"];
export type StakeId = (typeof STAKES)[number]["id"];

export type ChecklistStep = { title: string; body: string };

const HARDWARE = new Set<WalletId>(["ledger", "trezor", "coldcard"]);
const PHONE = new Set<WalletId>(["bluewallet", "muun", "phoenix", "exodus"]);
const DESKTOP = new Set<WalletId>(["core", "sparrow", "electrum"]);

export function buildChecklist(input: {
  wallets: WalletId[];
  chains: ChainId[];
  stake: StakeId;
}): ChecklistStep[] {
  const steps: ChecklistStep[] = [];
  const names = WALLETS.filter((wallet) => input.wallets.includes(wallet.id)).map((wallet) => wallet.name);

  if (input.stake === "savings") {
    steps.push({
      title: "Do not move savings here",
      body: "Bitcoin will not enforce the post-quantum half. A hybrid backup does not upgrade coins you already hold, and it does not make a bc1q address quantum-safe. Practice with nothing, or with an amount you can lose.",
    });
  } else if (input.stake === "small") {
    steps.push({
      title: "Any coins on the address are classical",
      body: "If you send a small amount, secp256k1 is the only lock the network checks. The ML-DSA key is a record for a later migration, not a second signature on that spend.",
    });
  } else {
    steps.push({
      title: "Treat this as a rehearsal",
      body: "Generate, write the words, verify them, and then discard the rehearsal if you were only learning. Do not quietly promote a practice key into the real one.",
    });
  }

  steps.push({
    title: "Write the words and the algorithm pair",
    body: "The 24 words restore both keys only with the same choice, such as secp256k1 + ML-DSA-65. Write the algorithms beside the words. There is no extra BIP-39 passphrase in this version.",
  });

  steps.push({
    title: "Verify, then close the tab",
    body: "Open Verify and rebuild the address and fingerprint from the words. If they do not match, fix the copy before you delete anything.",
  });

  if (names.length === 0) {
    steps.push({
      title: "You do not need a wallet for the rehearsal",
      body: "This key does not have to live inside an app today. Paper and a checked backup are enough until a wallet you trust speaks the same scheme.",
    });
  }

  if (input.wallets.some((id) => HARDWARE.has(id))) {
    const picked = names.filter((name) =>
      ["Ledger", "Trezor", "Coldcard"].includes(name),
    );
    steps.push({
      title: `Do not type these words into ${picked.join(", ")}`,
      body: "Those devices protect a seed they generated themselves. This phrase is a separate backup. Entering it on a computer, or into a device setup screen, copies the classical key into a place the device was meant to avoid.",
    });
  }

  if (input.wallets.some((id) => DESKTOP.has(id))) {
    const picked = names.filter((name) => ["Bitcoin Core", "Sparrow", "Electrum"].includes(name));
    steps.push({
      title: `${picked.join(", ")} can only take the classical half`,
      body: "Some of these apps import a WIF private key. What they import is an ordinary Bitcoin key. They will not store or check ML-DSA. Importing also places the private key in an app that is online when it is open.",
    });
  }

  if (input.wallets.includes("electrum")) {
    steps.push({
      title: "Do not paste these words into Electrum’s seed field",
      body: "Electrum’s own recovery phrase is not BIP-39. These 24 words will not restore this key there. A WIF import, if you choose one, is still only the secp256k1 key.",
    });
  }

  if (input.wallets.some((id) => PHONE.has(id))) {
    steps.push({
      title: "Do not keep the phrase in a phone note or a photo",
      body: "BlueWallet, Muun, Phoenix, and Exodus are not an offline backup. A screenshot syncs. A note syncs. Write the words on paper.",
    });
  }

  if (input.chains.includes("ethereum")) {
    steps.push({
      title: "MetaMask cannot use this key",
      body: "Nothing in this backup is an Ethereum account. ETH, and the tokens behind MetaMask, need their own plan. Do not paste these words into MetaMask.",
    });
  }

  if (input.chains.includes("solana")) {
    steps.push({
      title: "Phantom cannot use this key",
      body: "Phantom expects a Solana derivation, not this phrase and not a raw Ed25519 key from this tool. Choosing Ed25519 here still does not create a Phantom account.",
    });
  }

  steps.push({
    title: "Keep the fingerprint with the paper",
    body: "The fingerprint is safe to store next to a label. It is how you recognize this pair later. The spec id hybrid-btc-1 and the date say which version made it.",
  });

  steps.push({
    title: "Expect a new key when wallets catch up",
    body: "When a wallet you trust adds a hybrid or post-quantum spend, compare its derivation with hybrid-btc-1. If it differs, generate a new key in that wallet and move coins with a normal transaction. Do not assume these words will import.",
  });

  return steps;
}
