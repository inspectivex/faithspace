import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, '..', 'data');
const TRACKS_FILE = path.join(DATA_DIR, 'worship-tracks.generated.json');
const METADATA_CACHE = path.join(DATA_DIR, 'worship-metadata.cache.json');
const COVER_LOCKS = path.join(DATA_DIR, 'worship-cover-locks.json');

// Normalize string for matching
function normalize(str) {
  return str
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/- live$|\(live\)$/i, '')
    .trim();
}

// Calculate similarity score (simple Levenshtein-like)
function similarity(a, b) {
  const aNorm = normalize(a);
  const bNorm = normalize(b);
  if (aNorm === bNorm) return 1;
  
  const longer = aNorm.length > bNorm.length ? aNorm : bNorm;
  const shorter = aNorm.length > bNorm.length ? bNorm : aNorm;
  if (longer.length === 0) return 1;
  
  // Simple contains check
  if (longer.includes(shorter)) return 0.8;
  
  // Count common words
  const aWords = aNorm.split(' ');
  const bWords = bNorm.split(' ');
  const common = aWords.filter(w => bWords.includes(w));
  return common.length / Math.max(aWords.length, bWords.length);
}

// Fetch metadata from iTunes
async function fetchITunesMetadata(title, artist) {
  const query = `${artist} ${title}`.replace(/[^\w\s-]/g, ' ').replace(/\s+/g, '+');
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=25`;
  
  try {
    const response = await fetch(url);
    const data = await response.json();
    
    if (!data.results || data.results.length === 0) {
      return null;
    }
    
    // Score candidates
    const candidates = data.results.map(result => ({
      ...result,
      titleScore: similarity(result.trackName || '', title),
      artistScore: similarity(result.artistName || '', artist),
      combinedScore: (similarity(result.trackName || '', title) + similarity(result.artistName || '', artist)) / 2
    })).sort((a, b) => b.combinedScore - a.combinedScore);
    
    const best = candidates[0];
    
    // Only return if confidence is high enough
    if (best.combinedScore >= 0.7) {
      return {
        itunesTrackId: best.trackId,
        itunesCollectionId: best.collectionId,
        verifiedTitle: best.trackName,
        verifiedArtist: best.artistName,
        verifiedAlbum: best.collectionName || 'Single',
        artworkUrlLocked: (best.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
        artworkUrl100: best.artworkUrl100,
        verifiedAt: new Date().toISOString()
      };
    }
    
    return null;
  } catch (error) {
    console.error(`Error fetching metadata for ${artist} - ${title}:`, error.message);
    return null;
  }
}

async function fetchAllMetadata(forceRefresh = false) {
  console.log('🎨 Fetching cover art metadata...\n');
  
  // Load tracks
  if (!fs.existsSync(TRACKS_FILE)) {
    console.error(`❌ Tracks file not found: ${TRACKS_FILE}`);
    console.log('💡 Run "npm run music:import" first');
    process.exit(1);
  }
  
  const tracks = JSON.parse(fs.readFileSync(TRACKS_FILE, 'utf8'));
  console.log(`📊 Found ${tracks.length} tracks\n`);
  
  // Load existing cache and locks
  let cache = {};
  if (fs.existsSync(METADATA_CACHE)) {
    try {
      cache = JSON.parse(fs.readFileSync(METADATA_CACHE, 'utf8'));
    } catch (e) {
      console.warn('⚠️  Could not read metadata cache, starting fresh');
    }
  }
  
  let locks = {};
  if (fs.existsSync(COVER_LOCKS)) {
    try {
      locks = JSON.parse(fs.readFileSync(COVER_LOCKS, 'utf8'));
    } catch (e) {
      console.warn('⚠️  Could not read cover locks, starting fresh');
    }
  }
  
  // Process each track
  for (const track of tracks) {
    const cacheKey = `${track.artist}|${track.title}`;
    
    // Skip if locked and not forcing refresh
    if (locks[track.id] && !forceRefresh) {
      console.log(`🔒 ${track.title} by ${track.artist} (locked, skipping)`);
      continue;
    }
    
    // Check cache first
    if (cache[cacheKey] && !forceRefresh) {
      console.log(`💾 ${track.title} by ${track.artist} (cached)`);
      if (!locks[track.id]) {
        locks[track.id] = cache[cacheKey];
      }
      continue;
    }
    
    // Fetch from iTunes
    console.log(`🔍 Fetching: ${track.title} by ${track.artist}...`);
    const metadata = await fetchITunesMetadata(track.title, track.artist);
    
    if (metadata) {
      cache[cacheKey] = metadata;
      locks[track.id] = metadata;
      console.log(`✅ Found cover art!`);
    } else {
      console.log(`⚠️  No cover art found`);
    }
    
    // Rate limit
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  // Save cache and locks
  fs.writeFileSync(METADATA_CACHE, JSON.stringify(cache, null, 2));
  fs.writeFileSync(COVER_LOCKS, JSON.stringify(locks, null, 2));
  
  console.log(`\n✅ Metadata fetch complete!`);
  console.log(`📄 Cache: ${METADATA_CACHE}`);
  console.log(`🔒 Locks: ${COVER_LOCKS}`);
}

// Run
const force = process.argv.includes('--force');
fetchAllMetadata(force).catch(console.error);
