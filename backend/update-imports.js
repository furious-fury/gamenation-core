const fs = require('fs');
const path = require('path');

const TEST_DIR = path.join(__dirname, 'tests');
const SRC_DIR = path.join(__dirname, 'src');

const updateFileImports = (filePath) => {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    let updated = false;
    
    // Convert Windows paths to forward slashes for consistent processing
    const normalizedPath = filePath.replace(/\\/g, '/');
    const isTestFile = normalizedPath.includes('/tests/');
    
    // Replace relative paths with @/ aliases for src imports
    const srcImportRegex = /from ['"](?:\.\.?\/)+(src\/[^'"\/]+(?:\/[^'"\/]+)*)['"]/g;
    content = content.replace(srcImportRegex, (match, importPath) => {
      updated = true;
      return `from '@/${importPath.replace(/^src\//, '')}'`;
    });
    
    // Replace relative paths with @test/ aliases for test file imports
    if (isTestFile) {
      const testImportRegex = /from ['"](?:\.\.?\/)+(tests\/[^'"\/]+(?:\/[^'"\/]+)*)['"]/g;
      content = content.replace(testImportRegex, (match, importPath) => {
        updated = true;
        return `from '@test/${importPath.replace(/^tests\//, '')}'`;
      });
      
      // Handle relative imports within test files
      const relativeImportRegex = /from ['"](\.\.?\/[^'"\/]+(?:\/[^'"\/]+)*)['"]/g;
      content = content.replace(relativeImportRegex, (match, importPath) => {
        // Skip if it's already using an alias
        if (importPath.startsWith('@/') || importPath.startsWith('@test/')) {
          return match;
        }
        
        // Calculate the relative path from the current file to src/
        const currentDir = path.dirname(filePath);
        const targetPath = path.resolve(currentDir, importPath);
        
        // Check if the import points to a file in src/
        if (targetPath.startsWith(SRC_DIR)) {
          const srcRelativePath = path.relative(SRC_DIR, targetPath).replace(/\\/g, '/');
          updated = true;
          return `from '@/${srcRelativePath.replace(/\.(ts|js|tsx|jsx)$/, '')}'`;
        }
        
        // Check if the import is a test file
        if (targetPath.includes('tests/')) {
          const testRelativePath = path.relative(path.join(__dirname, 'tests'), targetPath).replace(/\\/g, '/');
          updated = true;
          return `from '@test/${testRelativePath.replace(/\.(spec|test)\.(ts|js|tsx|jsx)$/, '')}'`;
        }
        
        return match;
      });
    }
    
    // Write the updated content back to the file if changes were made
    if (updated) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`Updated imports in ${path.relative(process.cwd(), filePath)}`);
    } else {
      console.log(`No imports to update in ${path.relative(process.cwd(), filePath)}`);
    }
  } catch (error) {
    console.error(`Error updating ${filePath}:`, error.message);
  }
};

const processDirectory = (dir) => {
  try {
    const files = fs.readdirSync(dir);
    
    files.forEach(file => {
      const fullPath = path.join(dir, file);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        processDirectory(fullPath);
      } else if (file.match(/\.(test|spec)\.(ts|js|tsx|jsx)$/i)) {
        updateFileImports(fullPath);
      }
    });
  } catch (error) {
    console.error(`Error processing directory ${dir}:`, error.message);
  }
};

// Run the script
console.log('Updating import paths in test files...');
processDirectory(TEST_DIR);
console.log('Import path update complete!');