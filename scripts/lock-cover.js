import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, '..', 'data');
const COVER_LOCKS = path.join(DATA_DIR, 'worship-cover-locks.json');

// Lock a cover for a track
function lockCover(trackId, lockData) {
  let locks = {};
  
  if (fs.existsSync(COVER_LOCKS)) {
    try {
      locks = JSON.parse(fs.readFileSync(COVER_LOCKS, 'utf8'));
    } catch (e) {
      console.warn('⚠️  Could not read cover locks, starting fresh');
    }
  }
  
  locks[trackId] = {
    ...lockData,
    verifiedAt: new Date().toISOString()
  };
  
  fs.writeFileSync(COVER_LOCKS, JSON.stringify(locks, null, 2));
  console.log(`✅ Locked cover for track: ${trackId}`);
}

// Unlock a cover
function unlockCover(trackId) {
  if (!fs.existsSync(COVER_LOCKS)) {
    console.log('No locks file found');
    return;
  }
  
  let locks = {};
  try {
    locks = JSON.parse(fs.readFileSync(COVER_LOCKS, 'utf8'));
  } catch (e) {
    console.error('Could not read locks file');
    return;
  }
  
  delete locks[trackId];
  fs.writeFileSync(COVER_LOCKS, JSON.stringify(locks, null, 2));
  console.log(`✅ Unlocked cover for track: ${trackId}`);
}

// Main
const args = process.argv.slice(2);
if (args.length < 1) {
  console.error('Usage: node lock-cover.js <action> [trackId] [lockData]');
  console.error('Actions: lock, unlock');
  process.exit(1);
}

const action = args[0];
const trackId = args[1];

if (action === 'unlock') {
  if (!trackId) {
    console.error('Track ID required for unlock');
    process.exit(1);
  }
  unlockCover(trackId);
} else if (action === 'lock') {
  if (!trackId || !args[2]) {
    console.error('Track ID and lock data required for lock');
    process.exit(1);
  }
  try {
    const lockData = JSON.parse(args[2]);
    lockCover(trackId, lockData);
  } catch (e) {
    console.error('Invalid lock data JSON:', e.message);
    process.exit(1);
  }
} else {
  console.error('Unknown action:', action);
  process.exit(1);
}

