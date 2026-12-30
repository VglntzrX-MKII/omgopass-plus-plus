# omgopass++

[![Test and publish](https://github.com/VglntzrX-MKII/omgopass-plus-plus/actions/workflows/pages.yml/badge.svg)](https://github.com/VglntzrX-MKII/omgopass-plus-plus/actions/workflows/pages.yml)
[![Live site](https://img.shields.io/badge/live-site-0a6fd6)](https://vglntzrx-mkii.github.io/omgopass-plus-plus/)
![Dependencies](https://img.shields.io/badge/page_dependencies-none-56C838)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

A memorable password generator that can also do the serious kind.

- **Simple:** open the page and a password is already waiting
- **Flexible:** six presets, three modes and your own patterns
- **Secure:** uses the browser's [cryptographically strong random API](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues), without the bias of `Math.random` or `byte % n`
- **Honest:** shows how strong each password is, in bits
- **No dependencies:** one HTML file, no install, no build, no server

It's built on [omgopass](https://github.com/omgovich/omgopass) by Vlad Shilov, a tiny and lovely library for
passwords like `Tu6Log5Bam4`. omgopass++ keeps that idea and fills in what was missing: stronger defaults,
more control and a clear strength reading.

### [Generate a password online](https://vglntzrx-mkii.github.io/omgopass-plus-plus/)

<img src="docs/img/demo.gif" width="400" alt="Animation of omgopass++: generating passwords, switching presets, typing a pattern and copying the result">

## Using it

Go to the [live site](https://vglntzrx-mkii.github.io/omgopass-plus-plus/), press **Copy**, and you're done. If you
want a different kind of password, pick a preset. If you want to fine-tune it, open **Options**.

You can also download `index.html` and open it straight from your computer, or host it anywhere that serves
static files.

## Presets

The page opens on **Strong Login**. Here's what each preset gives you:

| Preset | Good for | Example | Strength |
|---|---|---|---|
| **Memorable** | something you have to type from memory | `Val7=He3-Fu2=Do5` | at least 51 bits, Fair |
| **Passphrase** | something easy to say and type | `gugota vumaze qykyh bedyc` | at least 62 bits, Strong |
| **Strong Login** | accounts saved in a password manager | `4wM1%ymkxPwph-!3DcTR` | about 124 bits, Very strong |
| **No Ambiguous** | passwords someone has to read and retype | `@w&@PBZ#24!4edF?` | about 98 bits, Very strong |
| **6-Digit PIN** | phones and cards that lock after wrong guesses | `959092` | about 20 bits, Weak |
| **API Key** | tokens and secrets for software | `sOcsQEvoowm9cbWKess43ExqMRrbbUqJ` | about 190 bits, Very strong |

*These examples are public now, so please don't use them as your own passwords.*

## The three modes

### Pronounceable

This is the omgopass way. Passwords are made of little syllables that alternate consonants and vowels, so your
mouth can say them and your memory can hold them. By default each syllable starts with a capital and ends with a
digit, and syllables are joined by a symbol.

You can choose between 2 and 10 syllables, turn numbers or capitals off, and decide what goes between syllables:
nothing, symbols or spaces. With spaces you get a passphrase of short made-up words, all lowercase. If you like,
you can even swap in your own vowels, consonants and separators.

### Random

This is for when you don't need to remember anything. Pick a length from 4 to 128 and which kinds of characters
you want: capitals, lowercase, numbers and symbols. Every kind you tick is guaranteed to show up at least once, and
every password that fits your choices is equally likely.

### Advanced

This mode is for when a site has strange rules, or you do. You can type the exact characters to use, say how many
of each kind you need at minimum, and go up to 256 characters long.

Or you can describe the shape of the password with a **pattern**:

| You write | You get |
|---|---|
| ordinary text | the same text |
| `[a-f0-9]` | one character from that set |
| `\d`, `\c`, `\v` | a digit, a consonant, a vowel |
| `( )` | a group |
| `{4}` or `{2,6}` | a repeat |
| `\[` and friends | a special character, as itself |

For example:

| Pattern | Example |
|---|---|
| `[A-Z]{3}-\d{4}` | `AKP-8591` |
| `(\c\v\c-){2}\d{4}` | `dof-vof-8520` |
| `ID_[a-f0-9]{8}` | `ID_c2ed75d6` |
| `WiFi-(\c\v){3}-\d{2}` | `WiFi-puvovu-35` |

It's a small subset of regular expressions. If you write something it doesn't support, it tells you. Patterns are
great for matching a format, but short ones are weak, and the strength reading will say so.

## Leaving characters out

Type anything into **Never use** and it won't be picked at random, in any mode, even when you switch presets. (Text
you write into a pattern stays exactly as written.) There's also a tick box to skip the look-alikes `0 O 1 l I`.

## How strong is it?

The number of **bits** tells you how hard a password is to guess, assuming the attacker knows your settings. Each
extra bit doubles the work. Under 40 bits reads Weak, under 55 Fair, under 90 Strong, and anything above that is
Very strong.

For random passwords the figure is exact, so it says "about". For pronounceable passwords and patterns it says
"at least", because it counts the worst case, such as every syllable coming out short.

## Privacy

Passwords are made in your browser and never sent anywhere. Your custom characters and pattern are remembered in
your browser's storage; passwords never are.

The one outside request is for the fonts (IBM Plex), which come from Google Fonts, so Google sees your IP address.
Offline, the page simply uses your system's fonts.

## Browsers

You need a reasonably recent browser with JavaScript on. The glass look has one extra touch, a lens that bends what's
under your pointer, which only Chrome, Edge and other Chromium browsers can draw. It's tested in Chromium; Safari
and Firefox haven't been checked yet.

## Working on it

The whole app is `index.html`. Tests use Node 26 LTS (see `.nvmrc`):

```bash
node test.js
```

The browser tests also need Playwright:

```bash
npm i --no-save playwright && npx playwright install chromium
```

```bash
node test-ui.js
```

Every push to `main` runs both, then publishes to GitHub Pages only if they pass. To do the same in your own copy,
set **Settings → Pages → Source** to **GitHub Actions**.

## Credit

Built on the idea and syllable method of [omgopass](https://github.com/omgovich/omgopass) by
[Vlad Shilov](https://github.com/omgovich). MIT licensed, see [LICENSE](LICENSE).
