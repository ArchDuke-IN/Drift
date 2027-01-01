const SAS_EMOJIS = [
  "🪨", "🌿", "🌊", "🔥", "🌙", "☀️", "⚡", "❄️",
  "🦊", "🦉", "🐋", "🦋", "🌲", "🍄", "🐚", "🪶",
  "💎", "🧭", "🔑", "🪐", "🪁", "⚓", "🏔️", "🫧"
];

export interface EphemeralIdentity {
  keyPair: CryptoKeyPair;
  publicKeyBase64: string;
}

function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export async function generateEphemeralIdentity(): Promise<EphemeralIdentity> {
  const keyPair = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveKey"]
  );
  const rawPub = await crypto.subtle.exportKey("raw", keyPair.publicKey);
  return {
    keyPair,
    publicKeyBase64: arrayBufferToBase64(rawPub),
  };
}

export async function deriveSessionKeyAndSAS(
  myPrivateKey: CryptoKey,
  myPubBase64: string,
  peerPubBase64: string
): Promise<{ aesKey: CryptoKey; sasEmojis: [string, string, string]; fingerprint: string }> {
  const peerRaw = base64ToArrayBuffer(peerPubBase64);
  const peerPublicKey = await crypto.subtle.importKey(
    "raw",
    peerRaw,
    { name: "ECDH", namedCurve: "P-256" },
    true,
    []
  );

  const aesKey = await crypto.subtle.deriveKey(
    { name: "ECDH", public: peerPublicKey },
    myPrivateKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );

  // Order-independent SAS derivation so both peers see identical emojis
  const sorted = [myPubBase64, peerPubBase64].sort().join(":");
  const hashBuf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sorted));
  const hashBytes = new Uint8Array(hashBuf);

  const sasEmojis: [string, string, string] = [
    SAS_EMOJIS[hashBytes[0] % SAS_EMOJIS.length],
    SAS_EMOJIS[hashBytes[1] % SAS_EMOJIS.length],
    SAS_EMOJIS[hashBytes[2] % SAS_EMOJIS.length],
  ];

  const fingerprint = Array.from(hashBytes.slice(0, 6))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join(":")
    .toUpperCase();

  return { aesKey, sasEmojis, fingerprint };
}

/**
 * Encrypts a binary payload with AES-256-GCM.
 * Output format: [12-byte IV][ciphertext + auth tag]
 */
export async function encryptChunk(aesKey: CryptoKey, plain: ArrayBuffer): Promise<ArrayBuffer> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aesKey, plain);
  const out = new Uint8Array(12 + cipher.byteLength);
  out.set(iv, 0);
  out.set(new Uint8Array(cipher), 12);
  return out.buffer;
}

export async function decryptChunk(aesKey: CryptoKey, packet: ArrayBuffer): Promise<ArrayBuffer> {
  const bytes = new Uint8Array(packet);
  const iv = bytes.slice(0, 12);
  const cipher = bytes.slice(12);
  return crypto.subtle.decrypt({ name: "AES-GCM", iv }, aesKey, cipher);
}

export async function sha256Hex(file: Blob): Promise<string> {
  const buf = await file.arrayBuffer();
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
