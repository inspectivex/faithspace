import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import readline from 'readline';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, '..', 'data');
const TRACKS_FILE = path.join(DATA_DIR, 'worship-tracks.generated.json');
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

// Calculate similarity score (0-1)
function similarity(a, b) {
  const aNorm = normalize(a);
  const bNorm = normalize(b);
  if (aNorm === bNorm) return 1;
  
  const longer = aNorm.length > bNorm.length ? aNorm : bNorm;
  const shorter = aNorm.length > bNorm.length ? bNorm : aNorm;
  if (longer.length === 0) return 1;
  
  // Exact contains check
  if (longer.includes(shorter)) return 0.9;
  
  // Word-based similarity
  const aWords = aNorm.split(' ').filter(w => w.length > 0);
  const bWords = bNorm.split(' ').filter(w => w.length > 0);
  const common = aWords.filter(w => bWords.includes(w));
  const total = Math.max(aWords.length, bWords.length);
  
  return common.length / total;
}

// Fetch iTunes candidates
async function fetchITunesCandidates(title, artist) {
  const query = `${artist} ${title}`.replace(/[^\w\s-]/g, ' ').replace(/\s+/g, '+');
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=25`;
  
  try {
    const response = await fetch(url);
    const data = await response.json();
    
    if (!data.results || data.results.length === 0) {
      return [];
    }
    
    // Score candidates
    const candidates = data.results.map(result => ({
      ...result,
      titleScore: similarity(result.trackName || '', title),
      artistScore: similarity(result.artistName || '', artist),
      combinedScore: (similarity(result.trackName || '', title) + similarity(result.artistName || '', artist)) / 2
    })).sort((a, b) => b.combinedScore - a.combinedScore);
    
    return candidates;
  } catch (error) {
    console.error(`Error fetching iTunes data for ${artist} - ${title}:`, error.message);
    return [];
  }
}

// Create lock entry from iTunes result
function createLockEntry(trackId, result) {
  return {
    id: trackId,
    itunesTrackId: result.trackId,
    itunesCollectionId: result.collectionId,
    itunesArtistId: result.artistId,
    verifiedTitle: result.trackName,
    verifiedArtist: result.artistName,
    verifiedAlbum: result.collectionName || 'Single',
    artworkUrlLocked: (result.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
    artworkUrl100: result.artworkUrl100,
    verifiedAt: new Date().toISOString()
  };
}

// Interactive prompt for candidate selection
function promptCandidateSelection(candidates, title, artist) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    
    console.log(`\n📋 Select cover for: ${title} by ${artist}`);
    console.log('─'.repeat(60));
    
    candidates.slice(0, 8).forEach((candidate, index) => {
      const date = candidate.releaseDate ? new Date(candidate.releaseDate).getFullYear() : 'Unknown';
      console.log(`${index + 1}. ${candidate.trackName || 'Unknown'}`);
      console.log(`   Artist: ${candidate.artistName || 'Unknown'}`);
      console.log(`   Album: ${candidate.collectionName || 'Single'}`);
      console.log(`   Year: ${date}`);
      console.log(`   Score: ${(candidate.combinedScore * 100).toFixed(1)}%`);
      console.log('');
    });
    
    console.log('0. Skip this track');
    
    rl.question('Select (1-8 or 0): ', (answer) => {
      rl.close();
      const choice = parseInt(answer);
      if (choice >= 1 && choice <= 8 && choice <= candidates.length) {
        resolve(candidates[choice - 1]);
      } else if (choice === 0) {
        resolve(null);
      } else {
        console.log('Invalid choice, skipping...');
        resolve(null);
      }
    });
  });
}

// Main verification function
async function verifyCovers(force = false, dryRun = false) {
  console.log('🎨 Verifying Cover Art for Keilah\'s Picks\n');
  
  if (!fs.existsSync(TRACKS_FILE)) {
    console.error(`❌ Tracks file not found: ${TRACKS_FILE}`);
    console.log('💡 Run "npm run music:import" first');
    process.exit(1);
  }
  
  // Load tracks
  const tracks = JSON.parse(fs.readFileSync(TRACKS_FILE, 'utf8'));
  const keilahTracks = tracks.filter(t => t.tags && t.tags.includes('keilah'));
  
  if (keilahTracks.length === 0) {
    console.log('⚠️  No Keilah\'s Picks found in tracks');
    return;
  }
  
  console.log(`📊 Found ${keilahTracks.length} Keilah track(s)\n`);
  
  // Load existing locks
  let locks = {};
  if (fs.existsSync(COVER_LOCKS)) {
    try {
      locks = JSON.parse(fs.readFileSync(COVER_LOCKS, 'utf8'));
    } catch (e) {
      console.warn('⚠️  Could not read cover locks, starting fresh');
    }
  }
  
  const STRICT_THRESHOLD = 0.75; // Strict confidence threshold
  let updated = 0;
  let skipped = 0;
  
  for (const track of keilahTracks) {
    const hasLock = locks[track.id] && !force;
    
    if (hasLock) {
      console.log(`⏭️  ${track.title} by ${track.artist} - Already locked (use --force to re-verify)`);
      skipped++;
      continue;
    }
    
    console.log(`\n🔍 Verifying: ${track.title} by ${track.artist}`);
    
    const candidates = await fetchITunesCandidates(track.title, track.artist);
    
    if (candidates.length === 0) {
      console.log('   ❌ No candidates found');
      continue;
    }
    
    const best = candidates[0];
    
    if (best.combinedScore >= STRICT_THRESHOLD) {
      // Auto-lock high confidence match
      const lockEntry = createLockEntry(track.id, best);
      
      if (!dryRun) {
        locks[track.id] = lockEntry;
        console.log(`   ✅ Auto-locked (confidence: ${(best.combinedScore * 100).toFixed(1)}%)`);
        console.log(`      ${best.trackName} by ${best.artistName}`);
      } else {
        console.log(`   [DRY RUN] Would lock: ${best.trackName} by ${best.artistName}`);
      }
      updated++;
    } else {
      // Low confidence - prompt user
      console.log(`   ⚠️  Low confidence (${(best.combinedScore * 100).toFixed(1)}%), manual selection needed`);
      
      if (!dryRun) {
        const selected = await promptCandidateSelection(candidates, track.title, track.artist);
        
        if (selected) {
          const lockEntry = createLockEntry(track.id, selected);
          locks[track.id] = lockEntry;
          console.log(`   ✅ Locked: ${selected.trackName} by ${selected.artistName}`);
          updated++;
        } else {
          console.log('   ⏭️  Skipped');
        }
      } else {
        console.log(`   [DRY RUN] Would prompt for selection`);
      }
    }
    
    // Rate limiting
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  
  // Write locks file
  if (!dryRun && updated > 0) {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(COVER_LOCKS, JSON.stringify(locks, null, 2));
    console.log(`\n✅ Updated ${updated} lock(s) in ${COVER_LOCKS}`);
  } else if (dryRun) {
    console.log(`\n[DRY RUN] Would update ${updated} lock(s)`);
  }
  
  console.log(`\n📊 Summary: ${updated} updated, ${skipped} skipped`);
}

// Parse command line arguments
const args = process.argv.slice(2);
const force = args.includes('--force');
const dryRun = args.includes('--dry-run');

verifyCovers(force, dryRun).catch(error => {
  console.error('❌ Error:', error);
  process.exit(1);
});

