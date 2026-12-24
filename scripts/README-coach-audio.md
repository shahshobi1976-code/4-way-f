# Coach & AI Dialogue Audio Generator — Step-by-Step Guide

This guide walks you through creating the pre-recorded MP3 voice files for your Ludo game on **Windows** using a free Gemini API key (or Microsoft Edge Neural voices). It is written for non-developers — just copy and paste each command one at a time.

---

## 1. Install Node.js and ffmpeg (one-time setup)

Open **PowerShell** (press the Windows key, type `PowerShell`, and press Enter), then run:

```powershell
winget install OpenJS.NodeJS.LTS
winget install Gyan.FFmpeg
```

When both finish installing, **close PowerShell and open a new PowerShell window** so Windows picks up the new tools.

Check that both work:

```powershell
node -v
ffmpeg -version
```

You should see version numbers printed for both. (If you ever run this on macOS, use `brew install node ffmpeg`. On Linux, use `sudo apt install nodejs ffmpeg`.)

---

## 2. Get a free Gemini API key (no credit card needed)

1. Go to **https://aistudio.google.com/** and sign in with your Google account.
2. Click **Get API key** (in the left sidebar or top corner).
3. Click **Create API key**.
4. Copy the key somewhere safe temporarily. You do **not** need to add a credit card or turn on billing.

### Put the key into PowerShell (never into any file!)

In the PowerShell window inside your project folder, run:

```powershell
$env:GEMINI_API_KEY="PASTE_YOUR_KEY_HERE"
```

- Replace `PASTE_YOUR_KEY_HERE` with your real key.
- This key stays only in that open PowerShell window. It is **never** saved into the project files, repo, or logs.
- When you close PowerShell, the key is gone — just run that same `$env:GEMINI_API_KEY="..."` line again next time you open PowerShell.

*(Optional: on macOS/Linux the command is `export GEMINI_API_KEY="PASTE_YOUR_KEY_HERE"`.)*

---

## 3. Make sure the text export file is ready

If any lesson, tour, How to Play, or AI dialogue text changed, re-export the text list first:

```powershell
npm run export:coach-texts
```

This creates `exports/coach-texts.json`, which the audio generator reads.

---

## 4. Run a dry run first (uses zero API calls)

A dry run shows how many clips would be created, how many are already finished, how many API requests it will take, and roughly how long it will run — **without calling any API or using any quota**:

```powershell
npx tsx scripts/generate-coach-audio.ts --provider gemini --lang ur --voice man --limit 5 --dry-run
```

Check the numbers printed on screen before doing a real run.

---

## 5. Run a small first test (5 Urdu lines)

### Option A: Gemini TTS

Make sure `$env:GEMINI_API_KEY` is set in this PowerShell window, then run:

```powershell
npx tsx scripts/generate-coach-audio.ts --provider gemini --lang ur --voice man --limit 5
```

This saves 5 MP3 files and updates `manifest.json` inside:

```
public/coach-audio/ur/man/
```

Open one of the `.mp3` files by double-clicking it in File Explorer to check how natural the voice sounds.

### Option B: Microsoft Edge Neural voices (no API key needed)

You can also inspect which Edge voices are available per language (and see which languages have fewer than 4 distinct voices):

```powershell
npx tsx scripts/generate-coach-audio.ts --list-edge-voices
```

And generate 5 Urdu test lines with Edge:

```powershell
npx tsx scripts/generate-coach-audio.ts --provider edge --lang ur --voice man --limit 5
```

---

## 6. Run the full batch (and resume tomorrow)

To generate everything for a language (or multiple languages, e.g. `--lang ur,fa,en`), pass your daily limit and an optional character safety cap (`--max-chars`):

```powershell
npx tsx scripts/generate-coach-audio.ts --provider gemini --lang ur --voice man --rpm 3 --rpd 10 --max-chars 50000
```

Helpful flags:
- `--lang ur,en` or `--lang all` — choose which languages to generate.
- `--voice man,woman` or `--voice all` — choose which voice slots (`man`, `woman`, `boy`, `girl`).
- `--group ai_dialogues` | `rules` | `howto` | `tour` | `all` — choose which category to generate.
- `--limit N` — stop after generating `N` new clips.
- `--max-chars N` — hard safety cap so a single run never goes past `N` characters.
- `--model <name>` — override the Gemini TTS model name if Google releases a newer free-tier model.
- `--dry-run` — preview everything without calling any API.

### What happens when the daily limit is reached?

- Every clip is saved and written to `manifest.json` **immediately** after it finishes.
- If your daily quota runs out (or you hit `--rpd` / press `Ctrl+C`), the script stops cleanly and prints:
  ```
  resume tomorrow with the same command
  ```
- The next day, just set `$env:GEMINI_API_KEY` again and run the **exact same command**. Every line whose `.mp3` already exists with a matching text hash is automatically skipped, so it picks up right where it stopped.

### Checking failures

If any single line fails, the script logs it and keeps going with the next line. Open:

```
logs/coach-audio-failures.jsonl
```

Each line shows the failed clip `id` and error message (with your API key scrubbed out). Re-running the same command later will retry any skipped/failed lines automatically.

---

## 7. Upload the generated audio folders to hosting

Your generated audio lives in per-language folders:

```
public/coach-audio/
  en/
    man/
      manifest.json
      <unitId>.mp3
    woman/
    boy/
    girl/
  ur/
    man/
      manifest.json
      <unitId>.mp3
    ...
```

When deploying:
- Upload one language folder at a time (for example `ur/`, `en/`, `fa/`) to your static hosting (keeping the exact `<lang>/<voice>/<unitId>.mp3` and `<lang>/<voice>/manifest.json` structure).
- Keeping the full audio library on separate static hosting (instead of committing thousands of MP3s into the app repo) keeps the app build fast and small.
- If your audio is hosted on a different domain from the game, make sure CORS allows `GET` requests from your game's domain.
- Whenever you edit any game dialogue or lesson text, re-run `npm run export:coach-texts` and then re-run the generator for that language — only the changed lines will have a new text hash and be regenerated.

---

## Quick troubleshooting

| Problem | Fix |
|---|---|
| `ffmpeg is not installed or not on your PATH` | Run `winget install Gyan.FFmpeg`, then close and reopen PowerShell. |
| `GEMINI_API_KEY environment variable is not set` | Run `$env:GEMINI_API_KEY="YOUR_KEY"` in the same PowerShell window. |
| `Input file not found: exports/coach-texts.json` | Run `npm run export:coach-texts` first. |
| `resume tomorrow with the same command` | You hit the daily free quota. Wait until the daily reset, set your key again, and run the exact same command. |
| Need to test without spending quota | Always add `--dry-run` to the end of the command. |
