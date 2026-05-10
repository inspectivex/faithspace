import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SOURCE_DIR = path.join(__dirname, '..', 'music');
const DEST_DIR = path.join(__dirname, '..', 'public', 'music');
const DATA_DIR = path.join(__dirname, '..', 'data');
const MANIFEST_FILE = path.join(DATA_DIR, 'worship-tracks.generated.json');

// Keilah's Picks - exact matches
const KEILAH_PICKS = [
  { title: "i Repent", artist: "RALI" },
  { title: "Safe Place", artist: "Pauline Zoe Park" },
  { title: "Cycles", artist: "Leslie Perez" },
  { title: "Mountain Top", artist: "Leslie Perez" },
  { title: "Slow Me Down", artist: "Charles Weems" },
  { title: "Yahweh Flow - Live In San Francisco", artist: "Tye Tribbett" },
  { title: "Hallelujah (I'm Saved)", artist: "Avery Doreen" },
  { title: "The Worship Medley (There Is Nothing Like Glory To God Forever) - Live", artist: "Tye Tribbett" },
  { title: "Breathe", artist: "DOE" },
  { title: "God Is In Control", artist: "DOE" },
  { title: "Take Me Back", artist: "DOE" }
];

// Normalize string for matching
function normalize(str) {
  return str
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Generate stable ID from filename
function generateId(filename) {
  return filename
    .replace(/\.[^/.]+$/, '') // Remove extension
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

// Fuzzy match filename to Keilah's picks
function matchToKeilahPick(filename) {
  const normalizedFile = normalize(filename);
  
  for (const pick of KEILAH_PICKS) {
    const normalizedTitle = normalize(pick.title);
    const normalizedArtist = normalize(pick.artist);
    
    // Check if filename contains both title and artist
    if (normalizedFile.includes(normalizedTitle) && normalizedFile.includes(normalizedArtist)) {
      return pick;
    }
    
    // Also try artist - title format
    if (normalizedFile.includes(`${normalizedArtist} ${normalizedTitle}`) ||
        normalizedFile.includes(`${normalizedArtist}-${normalizedTitle}`)) {
      return pick;
    }
  }
  
  return null;
}

// Extract title and artist from filename
function parseFilename(filename) {
  const match = matchToKeilahPick(filename);
  if (match) {
    return { title: match.title, artist: match.artist };
  }
  
  // Try to parse "Artist - Title" format
  const parts = filename.replace(/\.[^/.]+$/, '').split(' - ');
  if (parts.length >= 2) {
    return {
      artist: parts[0].trim(),
      title: parts.slice(1).join(' - ').trim()
    };
  }
  
  // Fallback
  return {
    title: filename.replace(/\.[^/.]+$/, ''),
    artist: 'Unknown Artist'
  };
}

async function importMusic(force = false) {
  console.log('🎵 Starting music import...');
  console.log(`Source: ${SOURCE_DIR}`);
  console.log(`Destination: ${DEST_DIR}`);
  
  // Ensure directories exist
  if (!fs.existsSync(SOURCE_DIR)) {
    console.error(`❌ Source directory not found: ${SOURCE_DIR}`);
    process.exit(1);
  }
  
  if (!fs.existsSync(DEST_DIR)) {
    fs.mkdirSync(DEST_DIR, { recursive: true });
    console.log(`✅ Created destination directory: ${DEST_DIR}`);
  }
  
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    console.log(`✅ Created data directory: ${DATA_DIR}`);
  }
  
  // Read existing manifest
  let existingTracks = [];
  if (fs.existsSync(MANIFEST_FILE)) {
    try {
      existingTracks = JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf8'));
    } catch (e) {
      console.warn('⚠️  Could not read existing manifest, starting fresh');
    }
  }
  
  // Get all audio files
  const files = fs.readdirSync(SOURCE_DIR).filter(file => {
    const ext = path.extname(file).toLowerCase();
    return ['.mp3', '.m4a', '.wav'].includes(ext);
  });
  
  if (files.length === 0) {
    console.warn('⚠️  No audio files found in source directory');
    return;
  }
  
  console.log(`📁 Found ${files.length} audio file(s)`);
  
  const tracks = [];
  const existingIds = new Set(existingTracks.map(t => t.id));
  
  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    const id = generateId(file);
    const destPath = path.join(DEST_DIR, `${id}${ext}`);
    const sourcePath = path.join(SOURCE_DIR, file);
    
    // Check if already exists
    if (fs.existsSync(destPath) && !force) {
      console.log(`⏭️  Skipping ${file} (already exists, use --force to overwrite)`);
      
      // Still add to manifest if not already there
      const existing = existingTracks.find(t => t.id === id);
      if (existing) {
        tracks.push(existing);
      } else {
        // Create track entry from existing file
        const parsed = parseFilename(file);
        tracks.push({
          id,
          title: parsed.title,
          artist: parsed.artist,
          album: parsed.album || 'Single',
          audioSrc: `/music/${id}${ext}`,
          tags: matchToKeilahPick(file) ? ['keilah'] : [],
          importedAt: new Date().toISOString()
        });
      }
      continue;
    }
    
    // Copy file
    try {
      fs.copyFileSync(sourcePath, destPath);
      console.log(`✅ Copied: ${file} → ${id}${ext}`);
    } catch (error) {
      console.error(`❌ Failed to copy ${file}:`, error.message);
      continue;
    }
    
    // Parse metadata
    const parsed = parseFilename(file);
    const keilahMatch = matchToKeilahPick(file);
    
    tracks.push({
      id,
      title: parsed.title,
      artist: parsed.artist,
      album: parsed.album || 'Single',
      audioSrc: `/music/${id}${ext}`,
      tags: keilahMatch ? ['keilah'] : [],
      importedAt: new Date().toISOString()
    });
  }
  
  // Write manifest
  fs.writeFileSync(MANIFEST_FILE, JSON.stringify(tracks, null, 2));
  console.log(`\n✅ Import complete!`);
  console.log(`📊 Total tracks: ${tracks.length}`);
  console.log(`🌸 Keilah's Picks: ${tracks.filter(t => t.tags.includes('keilah')).length}`);
  console.log(`📄 Manifest saved to: ${MANIFEST_FILE}`);
}

// Run import
const force = process.argv.includes('--force');
importMusic(force).catch(console.error);

