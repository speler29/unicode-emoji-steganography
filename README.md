# Unicode Emoji Steganography Demo

A small browser-based proof of concept that hides UTF-8 text inside emoji by encoding binary data as invisible Unicode tag characters.

The project includes an encoder, decoder, payload inspector and optional AES-GCM encryption using the browser Web Crypto API.

## Why

This project was built as a small experiment in:

- Unicode behavior
- hidden characters
- browser-based encoding and decoding
- security awareness
- playful interface design
- small, dependency-free JavaScript modules

## How it works

1. A message is wrapped in a small JSON payload.
2. Optional encryption uses PBKDF2-SHA256 and AES-GCM.
3. The payload is converted to UTF-8 bytes.
4. Each byte is converted to an 8-bit binary representation.
5. Each `0` and `1` is mapped to an invisible Unicode tag character.
6. The invisible tag sequence is appended to a visible emoji.
7. The decoder extracts the hidden characters and reconstructs the payload.

## Encryption

When encryption is enabled, the app uses:

- PBKDF2-SHA256 for key derivation
- 210,000 iterations
- AES-GCM 256-bit encryption
- random salt
- random IV

The encryption key is not stored or transmitted by the app.

## Project structure

```text
unicode-emoji-steganography/
├── index.html
├── README.md
├── LICENSE
├── assets/
│   └── styles.css
└── src/
    ├── app.js
    ├── clipboard.js
    ├── crypto.js
    └── stego.js
```

## Run locally

No build step required.

Use a local static server so ES modules load correctly:

```bash
python3 -m http.server 8080
```

Then open:

```text
http://localhost:8080
```

## Disclaimer

This project is intended for educational and experimental purposes only. It demonstrates how invisible Unicode characters can be used in text and why applications may need to normalize, sanitize, or inspect user input.

Do not use this for deception, abuse, evasion, or unauthorized communication.

This is not an operational secure messaging system. Platforms may strip, normalize or otherwise alter invisible Unicode characters.

## License

MIT
