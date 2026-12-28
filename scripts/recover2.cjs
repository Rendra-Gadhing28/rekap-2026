const fs=require("fs"),path=require("path");
const hits=[];
function walk(d){ for(const f of fs.readdirSync(d,{withFileTypes:true})){ const p=path.join(d,f.name); if(f.isDirectory()) walk(p); else if(p.endsWith(".map")){ try{ const m=JSON.parse(fs.readFileSync(p,"utf8")); (m.sources||[]).forEach((s,i)=>{ const c=m.sourcesContent&&m.sourcesContent[i]; if(c && c.includes("createVerticalCardFlipTimeline") && c.includes("getTemplateInteractionPx")===false && c.length>3000) hits.push({p,s,c}); }); }catch{} } } }
walk(".next");
hits.sort((a,b)=>b.c.length-a.c.length);
console.log("hits",hits.length);
hits.slice(0,5).forEach(h=>console.log(h.p,"|",h.s,"|",h.c.length,"|",h.c.slice(0,80).replace(/\n/g," ")));
if(hits[0]){ fs.writeFileSync("src/components/PageDeck.recovered.tsx",hits[0].c); console.log("WROTE recovered"); }
