/**
 * Client-Side Zero-Knowledge End-to-End Encryption (E2EE)
 *
 * Implements AES-GCM-256 client-side encryption using the native Web Crypto API.
 * - Private keys are derived locally in browser RAM using PBKDF2 (100,000 iterations).
 * - Plaintext clinical notes NEVER leave the patient's device unencrypted.
 * - Cloud/Docker databases receive only base64 ciphertext, IV, and salt.
 */

export interface EncryptedPayload {
  version: 'e2ee-v1';
  ciphertext: string; // Base64 encoded
  iv: string;         // Base64 encoded (12 bytes)
  salt: string;       // Base64 encoded (16 bytes)
  encryptedAt: number;
}

/**
 * Converts an ArrayBuffer to a Base64 string.
 */
function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Converts a Base64 string to an ArrayBuffer.
 */
function base64ToBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Derives an AES-GCM-256 key from a user passphrase using PBKDF2.
 */
async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as unknown as BufferSource,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypts arbitrary data (string or serializable object) using AES-GCM-256.
 * The private key stays strictly in local browser memory and is never exposed.
 */
export async function encryptClientData(
  data: string | object,
  passphrase: string
): Promise<EncryptedPayload> {
  if (!passphrase || passphrase.trim().length < 8) {
    throw new Error('Encryption passphrase must be at least 8 characters.');
  }

  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);

  const jsonString = typeof data === 'string' ? data : JSON.stringify(data);
  const encodedData = new TextEncoder().encode(jsonString);

  const ciphertextBuffer = await window.crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: iv,
    },
    key,
    encodedData
  );

  return {
    version: 'e2ee-v1',
    ciphertext: bufferToBase64(ciphertextBuffer),
    iv: bufferToBase64(iv.buffer),
    salt: bufferToBase64(salt.buffer),
    encryptedAt: Date.now(),
  };
}

/**
 * Decrypts an EncryptedPayload using the provided passphrase.
 * Decryption occurs entirely on the client.
 */
export async function decryptClientData<T = string>(
  payload: EncryptedPayload,
  passphrase: string
): Promise<T> {
  if (payload.version !== 'e2ee-v1') {
    throw new Error(`Unsupported E2EE payload version: ${payload.version}`);
  }

  const salt = new Uint8Array(base64ToBuffer(payload.salt));
  const iv = new Uint8Array(base64ToBuffer(payload.iv));
  const ciphertext = base64ToBuffer(payload.ciphertext);

  const key = await deriveKey(passphrase, salt);

  try {
    const decryptedBuffer = await window.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv,
      },
      key,
      ciphertext
    );

    const decryptedText = new TextDecoder().decode(decryptedBuffer);

    // Try parsing as JSON if expected
    try {
      return JSON.parse(decryptedText) as T;
    } catch {
      return decryptedText as unknown as T;
    }
  } catch (err) {
    throw new Error('Decryption failed. Please check that your passphrase is correct.');
  }
}
