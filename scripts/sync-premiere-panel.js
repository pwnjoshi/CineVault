const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, '..', 'premiere-panel');
const destDir = path.join(__dirname, '..', 'public', 'premiere');

const EXCLUDED = new Set(['generate-icon.js', 'manifest.json']);

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (EXCLUDED.has(entry.name)) continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

copyRecursive(srcDir, destDir);
console.log('[Sync] Synced premiere-panel/ -> public/premiere/');
