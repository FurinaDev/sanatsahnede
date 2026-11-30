'use strict';

// Hostinger/OpenLiteSpeed expects a CommonJS entry file.
// The application itself is bundled as ESM by "npm run build".
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

require('dotenv').config({ path: path.resolve(__dirname, '.env') });

// Use this release directory for the compiled frontend (dist/).
process.chdir(__dirname);
process.env.NODE_ENV = 'production';

// Hostinger creates a new version directory for each deployment.
// Persist SQLite data and user uploads outside hbuilds/versions.
const configuredDataDir = process.env.SANATSAHNE_DATA_DIR?.trim();
const persistentDataDir = configuredDataDir
  ? path.resolve(os.homedir(), configuredDataDir)
  : path.join(os.homedir(), 'sanatsahnede-data');
fs.mkdirSync(persistentDataDir, { recursive: true });

// Preserve explicitly configured absolute paths. Relative paths are redirected
// to persistent storage so a new deployment cannot silently start with a fresh DB.
const configuredDatabasePath = process.env.DATABASE_PATH?.trim();
process.env.DATABASE_PATH =
  configuredDatabasePath && path.isAbsolute(configuredDatabasePath)
    ? path.resolve(configuredDatabasePath)
    : path.join(persistentDataDir, 'sanatsahnede.db');

const configuredUploadDir = process.env.UPLOAD_DIR?.trim();
process.env.UPLOAD_DIR =
  configuredUploadDir && path.isAbsolute(configuredUploadDir)
    ? path.resolve(configuredUploadDir)
    : path.join(persistentDataDir, 'uploads');

const serverEntry = path.resolve(__dirname, 'dist-server', 'server.mjs');

if (!fs.existsSync(serverEntry)) {
  console.error(
    'SanatSahnede production build is missing. Run "npm run build" before starting the application.'
  );
  process.exit(1);
}

// server.ts starts only when process.argv[1] matches its own ESM URL.
// Point that check at the generated production entry without changing server.ts.
process.argv[1] = serverEntry;

import(pathToFileURL(serverEntry).href).catch((error) => {
  console.error('SanatSahnede sunucusu başlatılamadı:', error);
  process.exit(1);
});
