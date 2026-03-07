/**
 * E2E Encryption utilities using Web Crypto API (RSA-OAEP)
 *
 * - Each user generates an RSA key pair on first use.
 * - The public key is stored in the database for others to fetch.
 * - The private key is stored ONLY in the browser's IndexedDB.
 * - Messages are encrypted with the recipient's public key.
 * - Only the recipient can decrypt with their private key.
 */

const DB_NAME = "shiftmd-e2e";
const STORE_NAME = "keys";
const KEY_ID = "private-key";

const ALGO: RsaHashedKeyGenParams = {
  name: "RSA-OAEP",
  modulusLength: 2048,
  publicExponent: new Uint8Array([1, 0, 1]),
  hash: "SHA-256",
};

/* ------------------------------------------------------------------ */
/*  IndexedDB helpers for private key storage                          */
/* ------------------------------------------------------------------ */

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE_NAME);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function storePrivateKey(key: CryptoKey): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(STORE_NAME, "readwrite");
  tx.objectStore(STORE_NAME).put(key, KEY_ID);
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function loadPrivateKey(): Promise<CryptoKey | null> {
  const db = await openDB();
  const tx = db.transaction(STORE_NAME, "readonly");
  const req = tx.objectStore(STORE_NAME).get(KEY_ID);
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
  });
}

/* ------------------------------------------------------------------ */
/*  Key generation & export                                            */
/* ------------------------------------------------------------------ */

export async function generateKeyPair(): Promise<{
  publicKeyPem: string;
  privateKey: CryptoKey;
}> {
  const keyPair = await crypto.subtle.generateKey(ALGO, true, [
    "encrypt",
    "decrypt",
  ]);

  // Export public key as base64 for DB storage
  const pubRaw = await crypto.subtle.exportKey("spki", keyPair.publicKey);
  const publicKeyPem = btoa(
    String.fromCharCode(...new Uint8Array(pubRaw))
  );

  // Store private key in IndexedDB (non-extractable after re-import)
  await storePrivateKey(keyPair.privateKey);

  return { publicKeyPem, privateKey: keyPair.privateKey };
}

/** Get private key from IndexedDB, or null if not yet generated */
export async function getPrivateKey(): Promise<CryptoKey | null> {
  return loadPrivateKey();
}

/** Check if user has a key pair set up */
export async function hasLocalKeyPair(): Promise<boolean> {
  const key = await loadPrivateKey();
  return key !== null;
}

/* ------------------------------------------------------------------ */
/*  Import a public key from its base64/PEM representation             */
/* ------------------------------------------------------------------ */

async function importPublicKey(publicKeyBase64: string): Promise<CryptoKey> {
  const binaryStr = atob(publicKeyBase64);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i);

  return crypto.subtle.importKey(
    "spki",
    bytes.buffer,
    { name: "RSA-OAEP", hash: "SHA-256" },
    false,
    ["encrypt"]
  );
}

/* ------------------------------------------------------------------ */
/*  Encrypt / Decrypt                                                  */
/* ------------------------------------------------------------------ */

/**
 * Encrypt a plaintext message using the recipient's public key.
 * Returns a base64-encoded ciphertext string prefixed with "e2e:".
 */
export async function encryptMessage(
  plaintext: string,
  recipientPublicKeyBase64: string
): Promise<string> {
  const pubKey = await importPublicKey(recipientPublicKeyBase64);
  const encoded = new TextEncoder().encode(plaintext);

  // RSA-OAEP can only encrypt data up to (keySize/8 - 2*hashSize/8 - 2) bytes
  // For 2048-bit key with SHA-256: 256 - 66 = 190 bytes max
  // For longer messages, use hybrid encryption (AES + RSA)
  if (encoded.byteLength <= 190) {
    const ciphertext = await crypto.subtle.encrypt(
      { name: "RSA-OAEP" },
      pubKey,
      encoded
    );
    return "e2e:" + btoa(String.fromCharCode(...new Uint8Array(ciphertext)));
  }

  // Hybrid: generate AES key, encrypt message with AES, encrypt AES key with RSA
  const aesKey = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt"]
  );
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aesCiphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    aesKey,
    encoded
  );

  // Export and encrypt the AES key with RSA
  const aesRaw = await crypto.subtle.exportKey("raw", aesKey);
  const encryptedAesKey = await crypto.subtle.encrypt(
    { name: "RSA-OAEP" },
    pubKey,
    aesRaw
  );

  // Pack: [encryptedAesKey (256 bytes)] + [iv (12 bytes)] + [aesCiphertext]
  const packed = new Uint8Array(
    encryptedAesKey.byteLength + iv.byteLength + aesCiphertext.byteLength
  );
  packed.set(new Uint8Array(encryptedAesKey), 0);
  packed.set(iv, encryptedAesKey.byteLength);
  packed.set(
    new Uint8Array(aesCiphertext),
    encryptedAesKey.byteLength + iv.byteLength
  );

  return "e2e-hybrid:" + btoa(String.fromCharCode(...packed));
}

/**
 * Decrypt a ciphertext message using the local private key.
 * Returns the plaintext string, or a fallback if decryption fails.
 */
export async function decryptMessage(ciphertext: string): Promise<string> {
  const privateKey = await getPrivateKey();
  if (!privateKey) return "[Encrypted — key not available on this device]";

  try {
    if (ciphertext.startsWith("e2e:")) {
      const raw = ciphertext.slice(4);
      const bytes = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));
      const decrypted = await crypto.subtle.decrypt(
        { name: "RSA-OAEP" },
        privateKey,
        bytes
      );
      return new TextDecoder().decode(decrypted);
    }

    if (ciphertext.startsWith("e2e-hybrid:")) {
      const raw = ciphertext.slice(11);
      const packed = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));

      // RSA-OAEP with 2048-bit key = 256 bytes encrypted AES key
      const encryptedAesKey = packed.slice(0, 256);
      const iv = packed.slice(256, 268);
      const aesCiphertext = packed.slice(268);

      // Decrypt AES key with RSA
      const aesRaw = await crypto.subtle.decrypt(
        { name: "RSA-OAEP" },
        privateKey,
        encryptedAesKey
      );
      const aesKey = await crypto.subtle.importKey(
        "raw",
        aesRaw,
        { name: "AES-GCM" },
        false,
        ["decrypt"]
      );

      // Decrypt message with AES
      const decrypted = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv },
        aesKey,
        aesCiphertext
      );
      return new TextDecoder().decode(decrypted);
    }

    // Not encrypted
    return ciphertext;
  } catch (err) {
    console.error("Decryption failed:", err);
    return "[Unable to decrypt message]";
  }
}

/** Check if a message string is encrypted */
export function isEncrypted(message: string): boolean {
  return message.startsWith("e2e:") || message.startsWith("e2e-hybrid:");
}
