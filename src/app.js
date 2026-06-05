import { copyText } from './clipboard.js';
import { createEncryptedPayload, createPlainPayload, parsePayload, resolvePayload, serializePayload } from './crypto.js';
import { encodeHiddenText, extractHiddenText } from './stego.js';

const $ = (selector) => document.querySelector(selector);

const ui = {
  secretInput: $('#secretInput'),
  carrierEmoji: $('#carrierEmoji'),
  encryptToggle: $('#encryptToggle'),
  encryptionKeyWrap: $('#encryptionKeyWrap'),
  encryptionKey: $('#encryptionKey'),
  encodeButton: $('#encodeButton'),
  copyButton: $('#copyButton'),
  loadDemoButton: $('#loadDemoButton'),
  clearEncodeButton: $('#clearEncodeButton'),
  emojiOutput: $('#emojiOutput'),
  encodeStats: $('#encodeStats'),
  payloadInput: $('#payloadInput'),
  decryptionKeyWrap: $('#decryptionKeyWrap'),
  decryptionKey: $('#decryptionKey'),
  inspectButton: $('#inspectButton'),
  decodeButton: $('#decodeButton'),
  clearDecodeButton: $('#clearDecodeButton'),
  decodedOutput: $('#decodedOutput'),
  decodeStats: $('#decodeStats'),
  status: $('#status')
};

let currentOutput = '';
let statusTimer = null;

function setStatus(message, type = 'success') {
  clearTimeout(statusTimer);
  ui.status.textContent = message;
  ui.status.className = `status visible ${type}`;
  statusTimer = setTimeout(() => {
    ui.status.className = 'status';
  }, 3600);
}

function updateStats(container, values) {
  const entries = container.querySelectorAll('dd');
  Object.values(values).forEach((value, index) => {
    if (entries[index]) entries[index].textContent = value;
  });
}

function setEncryptedDecodeVisibility(parsed) {
  ui.decryptionKeyWrap.classList.toggle('hidden', !parsed.encrypted);
}

async function handleEncode() {
  const message = ui.secretInput.value;
  const carrier = ui.carrierEmoji.value;
  const shouldEncrypt = ui.encryptToggle.checked;

  if (!message.trim()) {
    setStatus('Enter a message first.', 'error');
    return;
  }

  if (shouldEncrypt && !ui.encryptionKey.value) {
    setStatus('Enter an encryption key first.', 'error');
    ui.encryptionKey.focus();
    return;
  }

  try {
    const payload = shouldEncrypt
      ? await createEncryptedPayload(message, ui.encryptionKey.value)
      : createPlainPayload(message);

    const serialized = serializePayload(payload);
    const encoded = encodeHiddenText(carrier, serialized);

    currentOutput = encoded.carrier;
    ui.emojiOutput.textContent = currentOutput;
    ui.payloadInput.value = currentOutput;

    updateStats(ui.encodeStats, {
      payload: `${encoded.bytes} bytes`,
      tags: String(encoded.hiddenTags),
      encrypted: shouldEncrypt ? 'Yes' : 'No'
    });

    setStatus('Emoji generated.');
  } catch (error) {
    setStatus(error.message || 'Encoding failed.', 'error');
  }
}

async function handleCopy() {
  try {
    await copyText(currentOutput || ui.emojiOutput.textContent);
    setStatus('Copied to clipboard.');
  } catch (error) {
    setStatus(error.message || 'Copy failed.', 'error');
  }
}

function inspectPayload() {
  try {
    const extracted = extractHiddenText(ui.payloadInput.value);

    if (extracted.hiddenTags === 0) {
      ui.decodedOutput.value = '';
      ui.decryptionKeyWrap.classList.add('hidden');
      updateStats(ui.decodeStats, {
        tags: '0',
        format: 'None',
        encrypted: 'Unknown'
      });
      setStatus('No hidden Unicode tag characters found.', 'error');
      return null;
    }

    const parsed = parsePayload(extracted.text);
    setEncryptedDecodeVisibility(parsed);

    updateStats(ui.decodeStats, {
      tags: String(extracted.hiddenTags),
      format: parsed.type === 'json' ? 'v1 JSON' : 'Legacy/raw',
      encrypted: parsed.encrypted ? 'Yes' : 'No'
    });

    setStatus('Payload inspected.');
    return parsed;
  } catch (error) {
    setStatus(error.message || 'Inspection failed.', 'error');
    return null;
  }
}

async function handleDecode() {
  const parsed = inspectPayload();
  if (!parsed) return;

  if (parsed.encrypted && !ui.decryptionKey.value) {
    setStatus('Enter the decryption key first.', 'error');
    ui.decryptionKey.focus();
    return;
  }

  try {
    ui.decodedOutput.value = await resolvePayload(parsed, ui.decryptionKey.value);
    setStatus('Payload decoded.');
  } catch (error) {
    ui.decodedOutput.value = '';
    setStatus(error.message || 'Decoding failed.', 'error');
  }
}

function loadDemo() {
  ui.secretInput.value = 'Remove friction. Create flow. Get it done.';
  ui.carrierEmoji.value = '🛠️';
  ui.encryptToggle.checked = false;
  ui.encryptionKeyWrap.classList.add('hidden');
  setStatus('Demo loaded.');
}

function clearEncode() {
  ui.secretInput.value = '';
  ui.encryptionKey.value = '';
  ui.emojiOutput.textContent = '—';
  currentOutput = '';
  updateStats(ui.encodeStats, {
    payload: '0 bytes',
    tags: '0',
    encrypted: 'No'
  });
}

function clearDecode() {
  ui.payloadInput.value = '';
  ui.decryptionKey.value = '';
  ui.decodedOutput.value = '';
  ui.decryptionKeyWrap.classList.add('hidden');
  updateStats(ui.decodeStats, {
    tags: '0',
    format: 'Unknown',
    encrypted: 'Unknown'
  });
}

function bindEvents() {
  ui.encryptToggle.addEventListener('change', () => {
    ui.encryptionKeyWrap.classList.toggle('hidden', !ui.encryptToggle.checked);
  });

  ui.encodeButton.addEventListener('click', handleEncode);
  ui.copyButton.addEventListener('click', handleCopy);
  ui.loadDemoButton.addEventListener('click', loadDemo);
  ui.clearEncodeButton.addEventListener('click', clearEncode);
  ui.inspectButton.addEventListener('click', inspectPayload);
  ui.decodeButton.addEventListener('click', handleDecode);
  ui.clearDecodeButton.addEventListener('click', clearDecode);
}

bindEvents();
