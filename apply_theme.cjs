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

  // Replace colors and styles for GTA VI Vice City Neon Dark Mode
  content = content.replace(/bg-slate-50/g, "bg-black");
  content = content.replace(/bg-white/g, "bg-zinc-950/80 backdrop-blur-md");
  content = content.replace(/border-slate-200/g, "border-pink-500/20");
  content = content.replace(/border-slate-100/g, "border-cyan-500/20");
  content = content.replace(/text-slate-900/g, "text-white");
  content = content.replace(/text-slate-800/g, "text-zinc-200");
  content = content.replace(/text-slate-700/g, "text-zinc-300");
  content = content.replace(/text-slate-600/g, "text-zinc-400");
  content = content.replace(/text-slate-500/g, "text-zinc-500");
  content = content.replace(/text-slate-400/g, "text-zinc-600");
  content = content.replace(/bg-blue-600/g, "bg-gradient-to-r from-pink-500 to-orange-500");
  content = content.replace(/bg-blue-700/g, "bg-gradient-to-r from-pink-600 to-orange-600");
  content = content.replace(/bg-blue-50/g, "bg-pink-500/10");
  content = content.replace(/bg-blue-100/g, "bg-pink-500/20");
  content = content.replace(/text-blue-600/g, "text-pink-400");
  content = content.replace(/text-blue-700/g, "text-pink-400");
  content = content.replace(/text-blue-800/g, "text-pink-300");
  content = content.replace(/text-blue-900/g, "text-pink-200");
  content = content.replace(/border-blue-100/g, "border-pink-500/30");
  content = content.replace(/focus:ring-blue-500/g, "focus:ring-pink-500");
  content = content.replace(/focus:ring-blue-100/g, "focus:ring-pink-500/30");
  
  // Custom font class additions for headings
  content = content.replace(/className="(.*?)text-2xl font-bold(.*?)"/g, 'className="$1text-4xl font-display gta-gradient uppercase tracking-wide$2"');
  content = content.replace(/className="(.*?)text-3xl font-bold(.*?)"/g, 'className="$1text-5xl font-display gta-gradient uppercase tracking-wide$2"');
  content = content.replace(/className="(.*?)text-xl font-bold(.*?)"/g, 'className="$1text-3xl font-display gta-gradient uppercase tracking-wide$2"');
  content = content.replace(/className="(.*?)text-lg font-bold(.*?)"/g, 'className="$1text-2xl font-display text-white uppercase tracking-wide$2"');
  content = content.replace(/className="(.*?)font-semibold(.*?)text-white(.*?)"/g, 'className="$1font-display text-xl uppercase tracking-wider text-white$3"');
  
  // Make inputs look cool
  content = content.replace(/bg-slate-50 border border-slate-200/g, "bg-zinc-900 border border-zinc-800 focus:border-pink-500 text-white");
  
  fs.writeFileSync(file, content);
});

console.log("Theme applied");
