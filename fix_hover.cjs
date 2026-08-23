const fs = require('fs');
const path = require('path');

const walkSync = (dir, filelist = []) => {
  fs.readdirSync(dir).forEach(file => {
    const dirFile = path.join(dir, file);
    if (fs.statSync(dirFile).isDirectory()) {
      filelist = walkSync(dirFile, filelist);
    } else {
      if (dirFile.endsWith('.tsx')) {
        filelist.push(dirFile);
      }
    }
  });
  return filelist;
};

const files = walkSync('./src');

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');

  content = content.replace(/hover:bg-gradient-to-r from-pink-600 to-orange-600/g, "hover:from-pink-600 hover:to-orange-600");
  content = content.replace(/bg-gradient-to-r from-pink-500 to-orange-500/g, "bg-gradient-to-r from-pink-500 via-purple-500 to-orange-500");
  
  // Also remove bg-slate-200 which wasn't fully replaced
  content = content.replace(/bg-slate-200/g, "bg-zinc-800");

  fs.writeFileSync(file, content);
});

console.log("Hover fixed");
