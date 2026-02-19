const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const nodeModulesPath = path.join(process.cwd(), 'node_modules');
const outputDir = path.join(process.cwd(), 'npm-packages');

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

const getAllDirs = (base) => {
  if (!fs.existsSync(base)) return [];
  return fs.readdirSync(base)
    .filter(f => !f.startsWith('.'))
    .map(f => path.join(base, f))
    .filter(f => {
      try {
        return fs.statSync(f).isDirectory();
      } catch {
        return false;
      }
    });
};

let dirs = getAllDirs(nodeModulesPath);

// Handle scoped packages (@namespace/package)
for (const d of getAllDirs(nodeModulesPath)) {
  if (path.basename(d).startsWith('@')) {
    dirs = dirs.concat(getAllDirs(d));
  }
}

let count = 0;
let failed = 0;

console.log(`\n🔍 Found ${dirs.length} directories to process\n`);

for (const pkgPath of dirs) {
  const pkgJsonPath = path.join(pkgPath, 'package.json');
  
  if (fs.existsSync(pkgJsonPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
      console.log(`📦 Packing ${pkg.name}@${pkg.version}`);
      execSync(`npm pack "${pkgPath}"`, { cwd: outputDir, stdio: 'pipe' });
      count++;
    } catch (e) {
      failed++;
    }
  }
}

console.log(`\n✅ Successfully packed ${count} packages`);
console.log(`❌ Failed: ${failed} packages\n`);