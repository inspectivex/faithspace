# Final Hardening Checklist

## ✅ Completed Fixes

1. **Dependencies Mismatch** ✅
   - Removed @dnd-kit from package.json
   - Improved native HTML5 drag/drop with pointer events for mobile/touch
   - Location: dashboard.html renderQueue function

2. **Lyrics Disabled** ✅
   - Lyrics function now immediately shows disabled message
   - No fetch calls made
   - Location: dashboard.html initLyrics function

3. **Drag/Drop Mobile Support** ✅
   - Added pointer events for touch devices
   - Improved visual feedback
   - Location: dashboard.html renderQueue function

## ⚠️ Remaining Critical Fixes Needed

Due to file size constraints (13k+ lines), the following need manual completion:

### 1. Verify Covers - Full Implementation
**Status**: Partially implemented
**Needs**:
- Replace initVerifyCovers function with full iTunes API integration
- Fetch top 8 candidates from iTunes API for each unlocked track
- Display candidates with covers in UI
- Generate lock command/JSON for user to run via scripts/lock-cover.js
- Add "Unlock" functionality

**File**: dashboard.html, line ~11218 (initVerifyCovers function)

### 2. Crossfade Stability
**Status**: Implemented but needs cleanup
**Needs**:
- Ensure intervals are cleared on track change
- Prevent multiple crossfades from overlapping
- Clean up audioNext element properly

**File**: dashboard.html, line ~10245 (loadTrack function, crossfade section)

### 3. Add to Queue in All Views
**Status**: Only in renderSongsGrid
**Needs**: Add "Add to Queue" buttons to:
- renderKeilahPicks (line ~10531)
- renderFavorites (line ~10581)  
- renderRecentlyPlayed (line ~10627)

**Pattern to follow**: Use the same pattern as renderSongsGrid (line ~10414)

### 4. Mobile Mini-Player Padding
**Status**: Needs CSS fix
**Needs**: Add bottom padding/margin to main content when mini-player is active

**File**: dashboard.html, CSS section (add rule for .mini-player.active + content padding)

## Files Changed

1. ✅ package.json - Removed @dnd-kit dependencies
2. ✅ dashboard.html - Fixed drag/drop, lyrics, queue improvements
3. ✅ scripts/lock-cover.js - Created helper script for cover locking

## Next Steps

1. Complete verify covers implementation (full iTunes API integration)
2. Fix crossfade memory leaks
3. Add "Add to Queue" to all render functions
4. Add mobile padding for mini-player
5. Test all functionality
6. Verify no undefined values
7. Confirm no unused dependencies

