/* ---- Tab 자동완성 ---- */
var LASTTAB=null;
var USED_TAB=false;
function complete(inp){
  USED_TAB=true;
  const v=inp.value, sp=v.lastIndexOf(" "), head=v.slice(0,sp+1), word=v.slice(sp+1);
  let cands=[];
  if (/^(sudo\s+)?racadm\s/i.test(v) && typeof racComplete==="function") cands = racComplete(v, word);
  else if (/^(man|help)\s/i.test(v)) cands = Object.keys(CMDS).filter(c=>c.startsWith(word.toLowerCase())).map(c=>({full:c, show:c}));
  else if (sp<0) cands = Object.keys(CMDS).filter(c=>c.startsWith(word.toLowerCase())).map(c=>({full:c+" ", show:c}));
  else if (/^model\s/i.test(v)) cands = srvMatches(word).slice(0,60).map(x=>({full:x.m.toLowerCase(), show:x.m}));
  else if (/^(find|search)\s/i.test(v)) { const all=[]; SECTIONS.forEach(s=>(s.items||[]).forEach(it=>all.push(it.n))); const w=v.slice(v.indexOf(" ")+1).toLowerCase(); cands=all.filter(n=>n.toLowerCase().startsWith(w)).map(n=>({full:n, show:n, whole:true})); }
  else {
    const slash=word.lastIndexOf("/"), dirPart=word.slice(0,slash+1), base=word.slice(slash+1).toLowerCase();
    const dir = dirPart ? resolvePath(dirPart) : CWD;
    if (dir) cands = dir.kids.filter(k=>k.name.startsWith(base)).map(k=>({full:dirPart+k.name+(k.kids.length?"/":""), show:k.name+(k.kids.length?"/":"")}));
    if (!cands.length && word) cands = fuzzy(v.slice(v.indexOf(" ")+1).split(/[\s/]+/)).slice(0,10).map(x=>({full:nodePath(x.n), show:nodePath(x.n), whole:true}));
  }
  if (!cands.length) return;
  const set = (txt, whole)=>{ inp.value = (whole && sp>=0 ? v.slice(0,v.indexOf(" ")+1) : head) + txt; };
  if (cands.length===1){ set(cands[0].full, cands[0].whole); LASTTAB=0; return; }
  const pre = cands.map(c=>c.full).reduce((a,b)=>{ let i=0; while(i<a.length&&a[i]===b[i]) i++; return a.slice(0,i); });
  const cur = cands[0].whole ? v.slice(v.indexOf(" ")+1) : word;
  if (pre.length>cur.length){ set(pre, cands[0].whole); return; }
  if (LASTTAB===v || cands[0].whole){ tprint(promptStr()+esc(v),"tin"); tprint(`<div class="tgrid">${cands.slice(0,60).map(c=>`<div><span class="tlink" data-fill="${esc((cands[0].whole&&sp>=0?v.slice(0,v.indexOf(" ")+1):head)+c.full)}">${esc(c.show)}</span></div>`).join("")}</div>`); scrollEnd(); LASTTAB=0; }
  else LASTTAB=v;
}
