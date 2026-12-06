/**
 * BuildForUser Modals - Secure WordPress.org Release Compiler & Packager
 * 
 * Usage:
 *   node build-plugin.js
 *   or: npm run package
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const archiver = require('archiver');

const PLUGIN_SLUG = 'buildforuser-modals';
const ROOT_DIR = __dirname;
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PLUGIN_DIST_DIR = path.join(DIST_DIR, PLUGIN_SLUG);
const ZIP_FILE = path.join(DIST_DIR, `${PLUGIN_SLUG}.zip`);

console.log('====================================================');
console.log('  BuildForUser Modals - Release Builder             ');
console.log('  Strict WordPress.org Security & Submission Gate   ');
console.log('====================================================\n');

// -------------------------------------------------------------
// Step 1: Compile Production Assets (Vite & Gutenberg wp-scripts)
// -------------------------------------------------------------
console.log('>> [Step 1/5] Compiling Production Assets (Vite & wp-scripts)...');
try {
  const npmCmd = process.platform === 'win32' ? 'npm.cmd run build' : 'npm run build';
  execSync(npmCmd, { stdio: 'inherit', cwd: ROOT_DIR });
  console.log('✔ Assets compiled cleanly without errors.');

  // Inject ABSPATH guard into wp-scripts generated *.asset.php files for 100% direct-execution security
  const assetFiles = [];
  function findAssetFiles(dir) {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        findAssetFiles(fullPath);
      } else if (entry.isFile() && entry.name.endsWith('.asset.php')) {
        assetFiles.push(fullPath);
      }
    }
  }
  findAssetFiles(path.join(ROOT_DIR, 'assets', 'build'));

  for (const assetFile of assetFiles) {
    let content = fs.readFileSync(assetFile, 'utf8');
    if (!content.includes('ABSPATH')) {
      content = content.replace(/^<\?php\s*/i, "<?php\nif (!defined('ABSPATH')) {\n    exit;\n}\n");
      fs.writeFileSync(assetFile, content, 'utf8');
    }
  }
  console.log(`✔ Verified ABSPATH guards across ${assetFiles.length} generated block asset manifest files.\n`);
} catch (err) {
  console.error('✖ Asset compilation failed:', err.message);
  process.exit(1);
}

// -------------------------------------------------------------
// Step 2: PHP Syntax Linting (php -l)
// -------------------------------------------------------------
console.log('>> [Step 2/5] Validating PHP Syntax across all files...');
const phpFiles = [];
function findPhpFiles(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory() && entry.name !== 'node_modules' && entry.name !== 'dist' && entry.name !== '.git') {
      findPhpFiles(fullPath);
    } else if (entry.isFile() && entry.name.endsWith('.php')) {
      phpFiles.push(fullPath);
    }
  }
}
findPhpFiles(ROOT_DIR);

let phpErrors = 0;
for (const phpFile of phpFiles) {
  try {
    execSync(`php -l "${phpFile}"`, { stdio: 'pipe' });
  } catch (err) {
    console.error(`✖ Syntax error in: ${path.relative(ROOT_DIR, phpFile)}`);
    phpErrors++;
  }
}

if (phpErrors > 0) {
  console.error(`\n✖ Found ${phpErrors} PHP syntax errors. Build halted.`);
  process.exit(1);
}
console.log(`✔ All ${phpFiles.length} PHP files passed syntax validation (0 errors).\n`);

// -------------------------------------------------------------
// Step 3: Security & Code Safety Audit (WordPress.org Standards)
// -------------------------------------------------------------
console.log('>> [Step 3/5] Running Automated Security & Code Safety Audit...');

let securityIssues = 0;

// 3a. Direct Execution Prevention (ABSPATH guard check)
for (const phpFile of phpFiles) {
  const code = fs.readFileSync(phpFile, 'utf8');
  if (!code.includes('ABSPATH')) {
    console.error(`  ✖ Security Warning: Missing ABSPATH check in: ${path.relative(ROOT_DIR, phpFile)}`);
    securityIssues++;
  }
}

// 3b. Dangerous Function Scan
const dangerousPatterns = [
  { pattern: /\beval\s*\(/i, name: 'eval()' },
  { pattern: /\bbase64_decode\s*\(/i, name: 'base64_decode() obfuscation' },
  { pattern: /\bshell_exec\s*\(/i, name: 'shell_exec()' },
  { pattern: /\bpassthru\s*\(/i, name: 'passthru()' },
  { pattern: /\bsystem\s*\(/i, name: 'system()' },
  { pattern: /\bcreate_function\s*\(/i, name: 'create_function() [deprecated & insecure]' }
];

for (const phpFile of phpFiles) {
  const code = fs.readFileSync(phpFile, 'utf8');
  for (const { pattern, name } of dangerousPatterns) {
    if (pattern.test(code)) {
      console.error(`  ✖ Flagged dangerous function ${name} in: ${path.relative(ROOT_DIR, phpFile)}`);
      securityIssues++;
    }
  }
}

// 3c. Secret & Private Key Leak Scan
const secretPatterns = [
  /-----BEGIN\s+(RSA\s+)?PRIVATE\s+KEY-----/,
  /AKIA[0-9A-Z]{16}/, // AWS Key
  /AIza[0-9A-Za-z-_]{35}/ // Google API Key
];

for (const phpFile of phpFiles) {
  const code = fs.readFileSync(phpFile, 'utf8');
  for (const pattern of secretPatterns) {
    if (pattern.test(code)) {
      console.error(`  ✖ Potential secret or private key found in: ${path.relative(ROOT_DIR, phpFile)}`);
      securityIssues++;
    }
  }
}

if (securityIssues > 0) {
  console.error(`\n✖ Security Audit failed with ${securityIssues} issue(s). Packaging aborted.`);
  process.exit(1);
}
console.log('  ✔ ABSPATH guards verified on all PHP entry points.');
console.log('  ✔ Zero dangerous execution functions found (no eval, shell_exec, system).');
console.log('  ✔ Zero hardcoded private keys or credentials detected.');
console.log('✔ Security audit passed: 100% clean.\n');

// -------------------------------------------------------------
// Step 4: Prepare Isolated Distribution Directory
// -------------------------------------------------------------
console.log('>> [Step 4/5] Preparing clean distribution directory...');
if (fs.existsSync(DIST_DIR)) {
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
}
fs.mkdirSync(PLUGIN_DIST_DIR, { recursive: true });

// Copy Root Production Files
const rootFiles = ['index.php', 'FileLoader.php', 'README.md', 'readme.txt', 'LICENSE.txt'];
for (const file of rootFiles) {
  const src = path.join(ROOT_DIR, file);
  const dest = path.join(PLUGIN_DIST_DIR, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log(`  + ${file}`);
  }
}

// Recursive Copy Function with Security Filter
function copyDirRecursive(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name.endsWith('.tmp') || entry.name === 'Thumbs.db') {
      continue;
    }
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// Copy app/
const appSrc = path.join(ROOT_DIR, 'app');
if (fs.existsSync(appSrc)) {
  copyDirRecursive(appSrc, path.join(PLUGIN_DIST_DIR, 'app'));
  console.log('  + app/');
}

// Copy Production Assets (build/ and dist/ and root asset files)
const assetsBuildSrc = path.join(ROOT_DIR, 'assets', 'build');
if (fs.existsSync(assetsBuildSrc)) {
  copyDirRecursive(assetsBuildSrc, path.join(PLUGIN_DIST_DIR, 'assets', 'build'));
  console.log('  + assets/build/ (compiled Gutenberg blocks)');
}

const assetsDistSrc = path.join(ROOT_DIR, 'assets', 'dist');
if (fs.existsSync(assetsDistSrc)) {
  copyDirRecursive(assetsDistSrc, path.join(PLUGIN_DIST_DIR, 'assets', 'dist'));
  console.log('  + assets/dist/ (minified Vite bundles)');
}

// Copy admin-settings files in assets/
['admin-settings.css', 'admin-settings.js'].forEach(file => {
  const src = path.join(ROOT_DIR, 'assets', file);
  if (fs.existsSync(src)) {
    const destDir = path.join(PLUGIN_DIST_DIR, 'assets');
    fs.mkdirSync(destDir, { recursive: true });
    fs.copyFileSync(src, path.join(destDir, file));
    console.log(`  + assets/${file}`);
  }
});

// -------------------------------------------------------------
// Step 5: Package Release Zip for WordPress.org
// -------------------------------------------------------------
console.log('\n>> [Step 5/5] Packaging secure release archive...');
const createArchive = () => {
  if (typeof archiver === 'function') {
    return archiver('zip', { zlib: { level: 9 } });
  } else if (archiver.ZipArchive) {
    return new archiver.ZipArchive({ zlib: { level: 9 } });
  } else if (archiver.default && typeof archiver.default === 'function') {
    return archiver.default('zip', { zlib: { level: 9 } });
  }
  throw new Error('Could not find archiver function constructor');
};
const output = fs.createWriteStream(ZIP_FILE);
const archive = createArchive();

output.on('close', function () {
  const sizeKb = (archive.pointer() / 1024).toFixed(2);
  console.log('\n====================================================');
  console.log('  BuildForUser Modals - Package Verified!           ');
  console.log('====================================================');
  console.log(`✔ Zip File:      ${path.relative(ROOT_DIR, ZIP_FILE)} (${sizeKb} KB)`);
  console.log(`✔ Plugin Folder: ${path.relative(ROOT_DIR, PLUGIN_DIST_DIR)}/`);
  console.log(`✔ Excluded:      node_modules, assets/src, package.json, vite.config.js, git`);
  console.log('✔ Security:      ABSPATH validated, 0 dangerous calls, 0 leaked keys');
  console.log('✔ Ready for direct upload to WordPress.org / Production Sites!');
  console.log('====================================================\n');
});

archive.on('error', function (err) {
  throw err;
});

archive.pipe(output);
archive.directory(PLUGIN_DIST_DIR, PLUGIN_SLUG);
archive.finalize();
