import {
  encryptionOption,
  type ClassicalAlgorithm,
  type EncryptionId,
  type PqcAlgorithm,
} from "@/lib/spec";
import { PQC } from "@/lib/spec";

export const GUESSES_PER_SECOND = 1_000_000;

export type EstimateStatus = "no-practical-attack" | "not-today" | "depends" | "guessable";

export type EstimateBlock = {
  title: string;
  status: EstimateStatus;
  statusLabel: string;
  years: string;
  yearsNote: string;
  headline: string;
  detail: string;
};

const TRILLION_PER_SECOND = 1e12;
const LOG10_YEAR_SECONDS = Math.log10(365.25 * 86400);

export function yearsFromLog2Ops(log2Ops: number, ratePerSecond = TRILLION_PER_SECOND): string {
  const log10Years = log2Ops * Math.log10(2) - Math.log10(ratePerSecond) - LOG10_YEAR_SECONDS;
  if (!Number.isFinite(log10Years)) return "Not a year count";
  if (log10Years >= 12) return `10^${Math.round(log10Years)} years`;
  if (log10Years >= 9) {
    const billions = Math.max(1, Math.round(10 ** (log10Years - 9)));
    return `${billions.toLocaleString("en-US")} billion years`;
  }
  if (log10Years >= 6) {
    const millions = Math.max(1, Math.round(10 ** (log10Years - 6)));
    return `${millions.toLocaleString("en-US")} million years`;
  }
  if (log10Years >= 3) {
    const thousands = Math.max(1, Math.round(10 ** (log10Years - 3)));
    return `${thousands.toLocaleString("en-US")} thousand years`;
  }
  if (log10Years >= 0) {
    return `${Math.max(1, Math.round(10 ** log10Years)).toLocaleString("en-US")} years`;
  }
  const years = 10 ** log10Years;
  const days = years * 365.25;
  if (days >= 1) return `${Math.max(1, Math.round(days)).toLocaleString("en-US")} days`;
  const hours = days * 24;
  if (hours >= 1) return `${Math.max(1, Math.round(hours)).toLocaleString("en-US")} hours`;
  return "Under 1 hour";
}

const STATUS_LABEL: Record<EstimateStatus, string> = {
  "no-practical-attack": "No practical crack",
  "not-today": "Not today",
  depends: "Depends on the passphrase",
  guessable: "Guessable",
};

export function statusLabel(status: EstimateStatus): string {
  return STATUS_LABEL[status];
}

export function passphraseBits(password: string): number {
  if (!password) return 0;
  let charset = 0;
  if (/[a-z]/.test(password)) charset += 26;
  if (/[A-Z]/.test(password)) charset += 26;
  if (/[0-9]/.test(password)) charset += 10;
  if (/[^A-Za-z0-9]/.test(password)) charset += 33;
  if (charset === 0) return 0;
  return password.length * Math.log2(charset);
}

export function classicalSearchLabel(bits: number): { status: EstimateStatus; label: string } {
  if (bits <= 0) return { status: "depends", label: "Type a passphrase to estimate it" };
  const log10Years = bits * Math.log10(2) - 6 - Math.log10(365.25 * 86400);
  if (log10Years >= 9) return { status: "no-practical-attack", label: "No practical crack" };
  if (log10Years >= 6) return { status: "no-practical-attack", label: "Millions of years or more" };
  if (log10Years >= 3) {
    const years = Math.round(10 ** log10Years);
    return { status: "no-practical-attack", label: `About ${years.toLocaleString("en-US")} years` };
  }
  if (log10Years >= 0) {
    const years = Math.max(1, Math.round(10 ** log10Years));
    return { status: years < 10 ? "guessable" : "no-practical-attack", label: `About ${years.toLocaleString("en-US")} years` };
  }
  const log10Days = bits * Math.log10(2) - 6 - Math.log10(86400);
  if (log10Days >= 0) {
    const days = Math.max(1, Math.round(10 ** log10Days));
    return { status: "guessable", label: days === 1 ? "About 1 day" : `About ${days.toLocaleString("en-US")} days` };
  }
  const log10Hours = bits * Math.log10(2) - 6 - Math.log10(3600);
  if (log10Hours >= 0) {
    const hours = Math.max(1, Math.round(10 ** log10Hours));
    return { status: "guessable", label: hours === 1 ? "About 1 hour" : `About ${hours.toLocaleString("en-US")} hours` };
  }
  return { status: "guessable", label: "Under an hour" };
}

function classicalBlock(classical: ClassicalAlgorithm): EstimateBlock {
  const name = classical === "secp256k1" ? "secp256k1, the Bitcoin key" : "Ed25519";
  const curveNote =
    classical === "ed25519"
      ? " Ed25519 is a 255-bit curve, so this is the same class of estimate. The paper’s worked figure is a 256-bit curve."
      : "";
  return {
    title: name,
    status: "not-today",
    statusLabel: statusLabel("not-today"),
    years: yearsFromLog2Ops(128),
    yearsNote:
      classical === "secp256k1"
        ? "Bitcoin’s secp256k1 key, on today’s computers, at a trillion tries a second. A future quantum computer would not take years: about 10 minutes, or about 38 hours on stricter hardware. That machine is not public."
        : "This Ed25519 key, on today’s computers, at a trillion tries a second. A future quantum computer would not take years: about 10 minutes, or about 38 hours on stricter hardware. That machine is not public.",
    headline: yearsFromLog2Ops(128),
    detail: `Shor’s algorithm would forge a 256-bit elliptic-curve signature once a large fault-tolerant quantum computer exists. A 2023 estimate by Daniel Litinski puts that at about 10 minutes per key on one proposed design with about 6.9 million physical qubits, or about 38 hours if the machine is limited to ordinary 2D connections. No such machine is public. With today’s computers the cost is about 2^128 steps: ${yearsFromLog2Ops(128)}.${curveNote}`,
  };
}

function pqcBlock(pqc: PqcAlgorithm): EstimateBlock {
  const category = PQC[pqc].category;
  const bits = category === 2 ? 128 : category === 3 ? 192 : 256;
  const years = yearsFromLog2Ops(bits);
  return {
    title: pqc,
    status: "no-practical-attack",
    statusLabel: statusLabel("no-practical-attack"),
    years,
    yearsNote: `Years against known attacks, counted at a trillion tries a second. NIST category ${category}. No method is known that finishes in minutes the way Shor’s algorithm would on Bitcoin. Calling that uncrackable overstates the proof.`,
    headline: "No known attack",
    detail: `${pqc} is a NIST FIPS 204 parameter set, security category ${category}. At a trillion tries a second, known attacks still take ${years}. No published attack, classical or quantum, breaks it the way Shor’s algorithm breaks elliptic curves. Calling that uncrackable overstates the proof. The accurate statement is that no known method finishes.`,
  };
}

function encryptionBlock(encryption: EncryptionId): EstimateBlock {
  const option = encryptionOption(encryption);
  if (!option.kem) {
    const aesYears = yearsFromLog2Ops(128);
    return {
      title: "Wallet encryption, AES-256",
      status: "depends",
      statusLabel: statusLabel("depends"),
      years: aesYears,
      yearsNote:
        "That is the AES-256 key itself, even with a quantum speedup, at a trillion tries a second. A short passphrase is guessed in far fewer years. The rows below assume one million guesses a second and random characters.",
      headline: "The passphrase is the variable",
      detail:
        `AES-256 is not a practical quantum crack. Grover’s algorithm still leaves about 2^128 steps against the key itself: ${aesYears} at a trillion tries a second. A short or common passphrase is a different problem: it can be guessed. The figures below assume one million guesses per second against this file’s password hash, and they assume the characters are random. A sentence of ordinary words is weaker than the count.`,
    };
  }
  const category = option.kem === "ML-KEM-512" ? 1 : option.kem === "ML-KEM-768" ? 3 : 5;
  const bits = category === 1 ? 128 : category === 3 ? 192 : 256;
  const years = yearsFromLog2Ops(bits);
  if (option.needsPassword) {
    return {
      title: `Wallet encryption, ${option.kem} and a passphrase`,
      status: "no-practical-attack",
      statusLabel: statusLabel("no-practical-attack"),
      years,
      yearsNote: `Years to break ${option.kem} alone, NIST category ${category}, at a trillion tries a second. Someone who also has the 24 words still has to guess the passphrase.`,
      headline: "No known attack on the file alone",
      detail: `Someone who steals only the file has to break ${option.kem}, NIST category ${category}: ${years} at a trillion tries a second. No practical attack is known. Someone who also has the 24 words still has to guess the passphrase. Use a long random one.`,
    };
  }
  return {
    title: `Wallet encryption, ${option.kem}`,
    status: "no-practical-attack",
    statusLabel: statusLabel("no-practical-attack"),
    years,
    yearsNote: `Years against known attacks on ${option.kem}, NIST category ${category}. Anyone with the 24 words can open the file. That is what a backup is for.`,
    headline: "No known attack on the sealed file",
    detail: `The file is sealed to ${option.kem}, NIST category ${category}, using a key derived from the 24 words. At a trillion tries a second, known attacks still take ${years}. Anyone who has the words can open it. That is what a backup is for. It is not a proof that the algorithm can never fail.`,
  };
}

export function buildEstimate(input: {
  classical: ClassicalAlgorithm;
  pqc: PqcAlgorithm;
  encryption: EncryptionId;
}): { headline: string; lede: string; blocks: EstimateBlock[]; footnote: string } {
  const option = encryptionOption(input.encryption);
  const blocks = [classicalBlock(input.classical), pqcBlock(input.pqc), encryptionBlock(input.encryption)];
  const headline = option.kem
    ? "No known crack on the new lock. The Bitcoin-style key is different."
    : "No known crack on AES-256. The passphrase can still be guessed.";
  const lede = option.kem
    ? "A future quantum computer could forge the classical signature. It would not, by any known method, break the post-quantum signature or this sealed file."
    : "A future quantum computer could forge the classical signature. AES-256 itself stays out of reach. A weak passphrase does not.";
  return {
    headline: input.classical === "ed25519" ? headline.replace("Bitcoin-style key", "Ed25519 key") : headline,
    lede,
    blocks,
    footnote:
      "Litinski, arXiv:2306.08585 (2023), for the elliptic-curve figure. The 10-minute design assumes a 10 microsecond code cycle and an error rate at 10% of the surface-code threshold. These are published costs, not a delivery date for hardware. Password times assume one million random guesses per second and random characters.",
  };
}

export const PASSPHRASE_SAMPLES = [
  { label: "8 random letters", example: "abcdefgh" },
  { label: "12 random letters", example: "abcdefghijkl" },
  { label: "16 random mixed characters", example: "Abcdefghijkl12!@" },
] as const;
