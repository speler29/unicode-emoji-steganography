const encoder = new TextEncoder();
const decoder = new TextDecoder();
const PBKDF2_ITERATIONS = 210000;

function bytesToBase64(bytes) {
  let binary = '';
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary);
}

function base64ToBytes(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function deriveKey(password, salt) {
  if (!password) throw new Error('Encryption key is required.');

  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export function createPlainPayload(message) {
  return {
    v: 1,
    enc: false,
    data: message
  };
}

export async function createEncryptedPayload(message, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoder.encode(message)
  );

  return {
    v: 1,
    enc: true,
    alg: 'AES-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations: PBKDF2_ITERATIONS,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    data: bytesToBase64(new Uint8Array(encrypted))
  };
}

export function serializePayload(payload) {
  return JSON.stringify(payload);
}

export function parsePayload(payloadText) {
  try {
    const payload = JSON.parse(payloadText);
    if (!payload || typeof payload !== 'object' || payload.v !== 1) {
      return { type: 'legacy', encrypted: false, message: payloadText };
    }

    return {
      type: 'json',
      encrypted: Boolean(payload.enc),
      payload
    };
  } catch (_) {
    return { type: 'legacy', encrypted: false, message: payloadText };
  }
}

export async function resolvePayload(parsed, password = '') {
  if (parsed.type === 'legacy') return parsed.message;

  const payload = parsed.payload;
  if (!payload.enc) return payload.data || '';

  const salt = base64ToBytes(payload.salt);
  const iv = base64ToBytes(payload.iv);
  const data = base64ToBytes(payload.data);
  const key = await deriveKey(password, salt);

  try {
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      data
    );

    return decoder.decode(decrypted);
  } catch (_) {
    throw new Error('Could not decrypt payload. Check the decryption key.');
  }
}
