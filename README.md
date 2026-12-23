# QuickBuds (Web Edition)

React, TypeScript, and Vite rewrite of [QuickBuds](https://github.com/fawazzeya/QuickBuds), preserving its core features, model catalog, visual styles, and layout for OnePlus, OPPO, realme, DIZO, and Soundcore earbuds.

## Features

- **4 Visual Styles**: Material, QuickBuds, Pixel art (Doto dot-matrix engine), and Glass (with translucent backdrop swatches and pointer spotlight).
- **3 Built-in Themes & Color Engines**: OLED Black, Classic Dark, White, Match system theme, OKLCH Wallpaper tones, HSV/Hex Accent picker, and up to 3 custom 6-token palettes.
- **Full Model Catalog (`src/data/models.json`)**: Searchable brand-grouped picker covering OnePlus, OPPO, realme, DIZO, and Soundcore earbuds with real capability gating.
- **Noise Control & Overview**: Battery rings (L / Case / R or Neckband), ANC mode/level switcher, Soundcore scene/transparency controls, mutual exclusion between Hi-Res and Spatial audio, plus compact Tray panel view.
- **Equalizer**: Interactive draggable SVG curve supporting OPPO/OnePlus/realme 6- or 10-band EQ (recommended + up to 3 custom saved slots), BassWave / 3-band Dynamic sound, and Soundcore 8-band EQ with all 22 presets.
- **Golden Sound Hearing Profile**: Hexagonal radar chart, frequency bar graph, L/R toggles, saved profiles, and 25-stop interactive hearing test with Web Audio API tone preview.
- **Gestures & Earbud Settings**: Brand-specific gesture tables, hold-cycle rules, multipoint device manager, tap sensitivity, alert volume, personalized ANC calibration flow, fit test, and Soundcore tones/lights/timers.
- **Find My Earbuds**: Web Audio API 2400 Hz stepped-volume beep synthesis (Left / Right / Both).
- **Developer Tools & Diagnostics**: Simulated TX/RX packet log, known issues viewer, problem report preview, and automated feature checklist.

## Browser Mode Limitations

Web browsers cannot open Classic Bluetooth RFCOMM/SPP sockets required by earbuds. Accordingly:

- Earbud connections, battery levels, sensor reads, and firmware commands run in an interactive simulator backed by the real `models.json` catalog and protocol rules.
- All user preferences, custom palettes, EQ presets, hearing profiles, and paired devices persist locally in `localStorage`.
- Remote update checks and problem-report/test-summary uploads are disabled in browser mode (reports can be previewed and saved locally).

## Development

```bash
npm install
npm run dev
npm run build
npm run lint
```

## License

GNU General Public License v3.0 — see [LICENSE](LICENSE).
