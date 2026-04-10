# Tool Atlas Audit

Audit date: 2026-04-10

This file checks the current repo state only.

Status keys:
- `Working engine-backed` = tool has real logic in `tools/tool-engine.js`
- `Partial / needs browser verification` = tool has engine code but should still be tested in browser
- `Listed but no real handler` = tool exists in JSON and opens the shared page, but the engine does not really implement it
- `Explicitly not implemented` = the engine itself says it is not implemented
- `Wrapper only` = tiny `tools/*.html` launcher page, not a separate standalone implementation

## Quick Summary

- Total catalog tools in JSON: `125`
- Strongest categories right now: `Audio`, `Video`, `Utilities`, `Units`, core `PDF`
- Weakest categories right now: `HEIC / Office / advanced PDF extras`, `json/html to pdf`, and the unimplemented document converters

## Important Notes

- Almost all small files in `tools/*.html` are only wrapper launch pages into `tools/tool.html`.
- `tools/coming-soon-stub.html` is a real placeholder/stub page.
- A tool showing up in nav or search does **not** automatically mean it has real engine logic.

## Category Audit

### Image

`Working engine-backed`
- `jpg-to-png`
- `png-to-jpg`
- `webp-to-jpg`
- `webp-to-png`
- `jpg-to-webp`
- `png-to-webp`
- `image-resize`
- `image-crop`
- `image-rotate`
- `image-compress`
- `image-flip`
- `image-to-pdf`

`Listed but no real handler / mismatch`
- `heic-to-jpg`
  Reason: listed, but no dedicated HEIC conversion logic found

### Text

`Working engine-backed`
- `case-converter`
- `word-counter`
- `text-to-speech`
- `text-reverser`
- `remove-duplicates`
- `sort-lines`
- `markdown-preview`
- `html-entities`
- `lorem-generator`
- `lorem-ipsum`
- `text-diff`
- `xml-formatter`

### PDF

`Working engine-backed`
- `pdf-merger`
- `pdf-splitter`
- `pdf-compressor`

### Video

`Partial / needs browser verification`
- `video-format-detect`
- `video-histogram`
- `video-metadata-viewer`
- `video-overlay-text`
- `video-screenshot`
- `video-subtitle-convert`
- `video-thumbnail`
- `video-watermark-add`
- `subtitle-editor`

Note: video category is one of the stronger ones in the current engine.

### Audio

`Partial / needs browser verification`
- `audio-format-detect`
- `audio-loudness-detect`
- `audio-metadata`
- `audio-peak-detect`
- `audio-pitch`
- `audio-silence-detect`
- `audio-spectrum`
- `audio-speed`
- `audio-visualizer`
- `audio-waveform`
- `audio-converter`
- `audio-trimmer`
- `audio-joiner`
- `volume-booster`
- `voice-recorder`
- `speech-to-text`
- `voice-cleaner`
- `audio-stems-splitter`
- `loudness-normalizer`

Note: audio is the strongest category in the repo by engine coverage.

### Developer

`Working engine-backed`
- `json-formatter`
- `hash-generator`
- `jwt-decoder`
- `base64-encode`
- `base64-decode`
- `url-encode`
- `url-decode`
- `json-minify`
- `regex-tester`
- `json-to-csv`
- `ascii-to-text`
- `xor-rot13-hex`
- `css-minify`
- `js-minify`

`Listed but no real handler / likely no-op`
- `json-to-pdf`
- `html-to-pdf`

### Units

`Working engine-backed`
- `length-converter`
- `weight-converter`
- `temperature-converter`
- `area-converter`
- `speed-converter`
- `data-size-converter`
- `energy-converter`
- `pressure-converter`
- `volume-converter`

### Utilities

`Working engine-backed`
- `qr-generator`
- `password-generator`
- `random-number`
- `spinning-wheel`
- `gradient-generator`
- `timezone-converter`
- `percentage-calculator`
- `coin-flipper`
- `dice-roller`
- `binary-to-decimal`
- `age-calculator`
- `bmi-calculator`
- `color-converter`
- `color-picker`
- `countdown-timer`
- `stopwatch`
- `time-converter`
- `unix-timestamp`
- `uuid-generator`
- `word-counter-doc`
- `area-converter`
- `data-size-converter`
- `energy-converter`
- `length-converter`
- `pressure-converter`
- `speed-converter`
- `temperature-converter`
- `volume-converter`
- `weight-converter`

Note: the utility category is now broadly engine-backed.

### Documents

`Working engine-backed`
- `csv-to-json`
- `csv-to-pdf`
- `excel-to-csv`

`Explicitly not implemented`
- `word-to-pdf`
- `excel-to-pdf`
- `powerpoint-to-pdf`

`Listed but no real PDF handler`
- `pdf-crop`
- `pdf-delete-pages`
- `pdf-extract-images`
- `pdf-page-numbers`
- `pdf-password`
- `pdf-rearrange`
- `pdf-rotate`
- `pdf-to-jpg`
- `pdf-watermark`

Reason: these load as PDF tools, but `runPdfTool()` only has real logic for merger, splitter, and compressor. The rest fall through to `No PDF handler mapped`.

## Wrapper Pages

These are mostly launcher pages only:
- almost every `tools/*.html` file around `410` to `450` bytes
- they are not full standalone tool implementations
- they mainly route into `tools/tool.html`

Real special pages:
- `tools/tool.html` = shared runtime page
- `tools/coming-soon-stub.html` = placeholder

## Most Important Fixes To Do Next

1. Finish remaining image/document gaps:
- `heic-to-jpg`
- Office conversions

2. Finish remaining developer/document gaps:
- `json-to-pdf`
- `html-to-pdf`

3. Finish document/PDF extras:
- `pdf-crop`
- `pdf-delete-pages`
- `pdf-extract-images`
- `pdf-page-numbers`
- `pdf-password`
- `pdf-rearrange`
- `pdf-rotate`
- `pdf-to-jpg`
- `pdf-watermark`

## Bottom Line

Current repo status:
- `Audio`: strong
- `Video`: strong
- `Utilities`: strong
- `Units`: strong
- `PDF core`: okay
- `Image`: much stronger, still incomplete on HEIC
- `Text`: much stronger
- `Developer`: improved but still incomplete on PDF exporters
- `Documents`: mixed to weak
