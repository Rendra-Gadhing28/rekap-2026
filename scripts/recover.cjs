const fs = require("fs"), path = require("path");
function walk(d){ for(const f of fs.readdirSync(d,{withFileTypes:true})){ const p=path.join(d,f.name); if(f.isDirectory()) walk(p); else if(p.endsWith(".map")){ try{ const m=JSON.parse(fs.readFileSync(p,"utf8")); const i=(m.sources||[]).findIndex(s=>s.includes("PageDeck")); if(i>=0 && m.sourcesContent && m.sourcesContent[i]){ const out="src/components/PageDeck.recovered.tsx"; fs.writeFileSync(out,m.sourcesContent[i]); console.log("RECOVERED from",p,"->",out, m.sourcesContent[i].length,"bytes"); process.exit(0);} }catch{} } } }
walk(".next");
console.log("not found");
