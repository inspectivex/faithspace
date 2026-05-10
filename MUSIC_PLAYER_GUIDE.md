# FaithSpace Music Player - Implementation Guide

## ✅ Completed Features

### 1. Music Import System
- ✅ Script: `scripts/import-music.js`
- ✅ Imports audio files from `~/Documents/faithspace/music` → `public/music`
- ✅ Generates manifest: `data/worship-tracks.generated.json`
- ✅ All 11 Keilah's Picks songs are configured

**Usage:**
```bash
npm run music:import          # Import new files (skips existing)
npm run music:import:force    # Force re-import all files
```

### 2. Cover Art System
- ✅ Script: `scripts/fetch-metadata.js`
- ✅ Fetches cover art from iTunes API
- ✅ Locked covers stored in: `data/worship-cover-locks.json`
- ✅ Automatic fallback to gradient placeholders (pink/white theme)

**Usage:**
```bash
npm run music:metadata        # Fetch covers for new tracks
npm run music:metadata:force  # Re-fetch all covers
```

### 3. Track Loading
- ✅ Tracks load from JSON manifest on page load
- ✅ Cover art merged from locks file
- ✅ Graceful fallbacks for missing data
- ✅ No undefined values in UI

### 4. Player Features
- ✅ Full song playback from local files
- ✅ Play/Pause controls
- ✅ Next/Previous track
- ✅ Progress bar with seeking
- ✅ Volume control
- ✅ Repeat modes (none/one/all)
- ✅ Shuffle
- ✅ Keyboard shortcuts (Space, Arrow keys, M, N, P)
- ✅ Visualizer animation
- ✅ Recently played tracking

### 5. Library Views
- ✅ All Songs
- ✅ Keilah's Picks (tagged songs)
- ✅ Favorites
- ✅ Recently Played
- ✅ Artists
- ✅ Search/Filter

### 6. Bug Fixes
- ✅ Fixed undefined values in rendering
- ✅ Fixed cover art loading (gradient fallbacks)
- ✅ Fixed track selection
- ✅ Proper error handling for missing audio files

## 🎵 Keilah's Picks (All 11 Songs)

1. i Repent — RALI
2. Safe Place — Pauline Zoe Park
3. Cycles — Leslie Perez
4. Mountain Top — Leslie Perez
5. Slow Me Down — Charles Weems
6. Yahweh Flow - Live In San Francisco — Tye Tribbett
7. Hallelujah (I'm Saved) — Avery Doreen
8. The Worship Medley (There Is Nothing Like Glory To God Forever) - Live — Tye Tribbett
9. Breathe — DOE
10. God Is In Control — DOE
11. Take Me Back — DOE

All songs are automatically tagged with "keilah" and appear in the Keilah's Picks tab.

## 📁 File Structure

```
faithspace/
├── music/                              # Source audio files (your local files)
│   ├── RALI - i Repent.mp3
│   ├── Pauline Zoe Park - Safe Place.mp3
│   └── ...
├── public/music/                       # Copied audio files (served by app)
│   ├── rali-i-repent.mp3
│   ├── pauline-zoe-park-safe-place.mp3
│   └── ...
├── data/
│   ├── worship-tracks.generated.json   # Track manifest (auto-generated)
│   ├── worship-metadata.cache.json     # iTunes API cache
│   └── worship-cover-locks.json        # Locked cover art (source of truth)
└── scripts/
    ├── import-music.js                 # Import audio files
    └── fetch-metadata.js               # Fetch cover art
```

## 🚀 Adding New Songs

1. **Place audio file** in `~/Documents/faithspace/music/`
   - Format: `Artist - Title.mp3` (or .m4a, .wav)
   - Example: `Chris Tomlin - How Great Is Our God.mp3`

2. **Run import:**
   ```bash
   npm run music:import
   ```

3. **Fetch cover art:**
   ```bash
   npm run music:metadata
   ```

4. **Refresh browser** - new track appears automatically!

## 🎨 Cover Art System

### Automatic Locking
- Covers are automatically locked if confidence score ≥ 0.7
- Locked covers never change unless manually unlocked
- Lock file: `data/worship-cover-locks.json`

### Fallback System
1. Try locked cover art (from iTunes)
2. Fall back to gradient placeholder (pink/white)
3. Never shows broken images or undefined

### Manual Override
Edit `data/worship-cover-locks.json` to manually set/change covers:
```json
{
  "track-id": {
    "artworkUrlLocked": "https://...",
    "verifiedTitle": "Song Title",
    "verifiedArtist": "Artist Name",
    ...
  }
}
```

## ⌨️ Keyboard Shortcuts

- **Space** - Play/Pause
- **Left/Right** - Seek ±5 seconds
- **Shift+Left/Right** - Seek ±15 seconds
- **Up/Down** - Volume ±10%
- **M** - Mute/Unmute
- **N** - Next track
- **P** - Previous track

## 🐛 Troubleshooting

### Audio file not playing
- Check file exists in `public/music/`
- Verify file format (.mp3, .m4a, .wav)
- Check browser console for errors
- Ensure file path matches `audioSrc` in manifest

### Cover art not showing
- Run `npm run music:metadata` to fetch covers
- Check `data/worship-cover-locks.json` for locked covers
- Gradient placeholder will show if no cover found

### Tracks not appearing
- Run `npm run music:import` to regenerate manifest
- Check `data/worship-tracks.generated.json` exists
- Refresh browser after importing

## 📝 Technical Notes

- **Color Palette**: Pink (#ffd6f4, #ffe0f5) and white - DO NOT CHANGE
- **Storage**: Tracks loaded from JSON, preferences in localStorage
- **Audio**: HTMLAudioElement for full playback
- **No External APIs**: Only iTunes for cover art (optional)
- **No Lyrics Scraping**: Lyrics feature requires licensed API

## 🔒 Privacy & Security

- All audio files stored locally
- No external music services
- Cover art cached locally
- User preferences in localStorage
- No data sent to external servers (except iTunes API for covers)

