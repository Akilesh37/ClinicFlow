const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const zipName = 'clinicflow-healthcare-manager.zip';
const outputPath = path.join(rootDir, zipName);

console.log('📦 Creating clean project submission archive...');

try {
  // Remove existing zip if present
  if (fs.existsSync(outputPath)) {
    fs.unlinkSync(outputPath);
  }

  // Use zip command with exclusions
  const cmd = `zip -r "${outputPath}" . -x "node_modules/*" ".next/*" ".git/*" ".env" ".env.local" "*.db" "*.db-journal" "*.log" "${zipName}"`;
  execSync(cmd, { cwd: rootDir, stdio: 'inherit' });

  const stats = fs.statSync(outputPath);
  const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);

  console.log(`✅ Submission archive created successfully!`);
  console.log(`📁 File: ${zipName} (${sizeMB} MB)`);
} catch (error) {
  console.error('❌ Failed to create zip archive:', error.message);
  process.exit(1);
}
