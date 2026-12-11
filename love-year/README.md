# One Year of Love — demo

A phone-first page for a one-year anniversary. Lavender, soft glass, script type.

## What it does

1. **Intro** — the screen opens on a dark lavender veil that fades, then a solid heart assembles itself from ~2,500 tiny glowing molecules. *one year of love* appears in script underneath.
2. **The sparkle sign** above the heart opens **our memories** (the photo story).
3. **Tap the heart** — it bursts and the month timeline opens as a grid of **liquid-glass squircle tiles** (iOS-style): December 2025 → December 2026. Tap a tile to read that month. At the end there is the letter, led only by a glowing **∞**.
4. **Highlights** — Snapchat-memories style: photos **and videos**, up to **50**, saved on the device (IndexedDB). They play as a story with progress bars. When the last one ends you get **replay** and **exit — back to dashboard**.

### Little delights

- Drag your finger across the intro and the heart throws off **sparkles**; **shooting stars** cross the sky now and then.
- Tapping the heart **rains hearts** as the months open.
- Month tiles **tilt in 3D** and a **glare** follows your finger, like liquid glass.
- In a month you can **swipe** left/right or use the ‹ › arrows to move through the year.
- The **♡** in the top-right opens a **random month**.
- Tap the **∞** at the end for a small **secret whisper**.
- The letter **fades in paragraph by paragraph** when you scroll to it.

## How to put your own words in

Open `content.js`:

- `MONTHS` — one object per month. `body` is a list of paragraphs. Replace the placeholder strings with your text. Each string becomes its own paragraph.
- `LETTER` — the long paragraph at the end. `body` is a list of paragraphs; the ∞ above it is automatic.
- `HERO` — the words under the heart.

## How to add photos and videos

On the page, tap **+** in the story and pick photos or videos. Up to **50** total. Photos are compressed and everything is stored in IndexedDB on this device (much larger than the old localStorage limit). Clearing site data removes them.

For a permanent version (photos synced for everyone), the next step is a small image store — can be added later.

## Files

- `index.html` — structure
- `style.css` — lavender theme + animations
- `script.js` — heart canvas, months, story player
- `content.js` — **all the text you will edit**

## Notes

- Works from the file itself, no build step.
- Mobile first, max width 480px, respects reduce-motion.
