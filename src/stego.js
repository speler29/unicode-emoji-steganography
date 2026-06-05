const TAG_0 = 0xE0030;
const TAG_1 = 0xE0031;
const TAG_TERMINATOR = 0xE007F;

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: false });

export function encodeHiddenText(carrier, text) {
  if (!carrier) throw new Error('Carrier emoji is required.');
  if (!text) throw new Error('Text is required.');

  const bytes = encoder.encode(text);
  let tags = '';

  for (const byte of bytes) {
    const bits = byte.toString(2).padStart(8, '0');
    for (const bit of bits) {
      tags += String.fromCodePoint(bit === '1' ? TAG_1 : TAG_0);
    }
  }

  tags += String.fromCodePoint(TAG_TERMINATOR);

  return {
    carrier: carrier + tags,
    bytes: bytes.length,
    hiddenTags: bytes.length * 8
  };
}

export function extractHiddenText(input) {
  if (!input) throw new Error('Input is required.');

  const codePoints = Array.from(input).map((char) => char.codePointAt(0));
  let binary = '';
  let hiddenTags = 0;

  for (const cp of codePoints) {
    if (cp === TAG_TERMINATOR) break;

    if (cp === TAG_0) {
      binary += '0';
      hiddenTags++;
    } else if (cp === TAG_1) {
      binary += '1';
      hiddenTags++;
    }
  }

  if (hiddenTags === 0) {
    return { text: '', bytes: 0, hiddenTags: 0 };
  }

  const bytes = [];
  for (let i = 0; i < binary.length; i += 8) {
    const chunk = binary.slice(i, i + 8);
    if (chunk.length === 8) bytes.push(parseInt(chunk, 2));
  }

  return {
    text: decoder.decode(new Uint8Array(bytes)),
    bytes: bytes.length,
    hiddenTags
  };
}
