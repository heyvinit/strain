const jwt = require('/tmp/node_modules/jsonwebtoken');
const fs = require('fs');

const TEAM_ID = 'Y827KN5NAR';
const KEY_ID = '88US3S2T39';
const CLIENT_ID = 'fyi.myrace.signin';
const KEY_FILE = process.argv[2];

if (!KEY_FILE) {
  console.error('Usage: node scripts/generate-apple-secret.js /path/to/AuthKey_88US3S2T39.p8');
  process.exit(1);
}

const privateKey = fs.readFileSync(KEY_FILE, 'utf8');

const token = jwt.sign({}, privateKey, {
  algorithm: 'ES256',
  expiresIn: '180d',
  audience: 'https://appleid.apple.com',
  issuer: TEAM_ID,
  subject: CLIENT_ID,
  keyid: KEY_ID,
});

console.log('\nYour Supabase Apple Secret Key:\n');
console.log(token);
console.log('\nPaste this into the Supabase Apple provider "Secret Key" field.');
console.log('Note: expires in 180 days — regenerate before then.\n');
