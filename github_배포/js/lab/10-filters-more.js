/* ---- 4. 추가 파이프 필터: cut · awk · sed · tr · nl · tee ---- */
function trSet(s){ return s.replace(/(\w)-(\w)/g,(m,a,b)=>{ let o=""; for(let c=a.charCodeAt(0);c<=b.charCodeAt(0);c++) o+=String.fromCharCode(c); return o; }); }
Object.assign(FILTERS,{
  cut(a, lines){ const di=a.findIndex(x=>x.startsWith("-d")), fi=a.findIndex(x=>x.startsWith("-f")), ci=a.findIndex(x=>x.startsWith("-c"));
    const val=(i,f)=>a[i].length>2?a[i].slice(2):a[i+1];
    const rng=s=>String(s||"").split(",").flatMap(p=>{ const m=p.split("-"); if(m.length===1) return [+m[0]]; const lo=+m[0]||1, hi=m[1]?+m[1]:999; return Array.from({length:Math.min(hi,999)-lo+1},(_,i)=>lo+i); });
    if (ci>=0){ const r=rng(val(ci)); return {lines:lines.map(l=>r.map(i=>l[i-1]||"").join(""))}; }
    if (fi<0){ tprint("cut: -f 필드번호 나 -c 글자위치 를 적어 주세요. 예) cut -d= -f2","terr"); return null; }
    const d=di>=0?val(di):"\t", r=rng(val(fi)); return {lines:lines.map(l=>{ const p=l.split(d); return p.length===1?l:r.map(i=>p[i-1]).filter(x=>x!==undefined).join(d); })}; },
  awk(a, lines){ let F=null, i=0; if (a[0]&&a[0].startsWith("-F")){ F=a[0].length>2?a[0].slice(2):a[1]; i=a[0].length>2?1:2; }
    const prog=(a[i]||"").trim(); const m=prog.match(/^(?:\/(.*?)\/|NR\s*==\s*(\d+))?\s*(?:\{\s*print\s*(.*?)\s*\})?$/);
    if (!m || (!m[1]&&!m[2]&&!m[3])){ tprint("awk: 연습 셸은 '{print $1, $2}' · -F= '{print $2}' · '/패턴/ {print $1}' · 'NR==2' 형태만 지원합니다","terr"); return null; }
    const re=m[1]?new RegExp(m[1]):null, nr=m[2]?+m[2]:null, outs=m[3]?m[3].split(/\s*,\s*/):["$0"];
    return {lines:lines.map((l,k)=>({l,k})).filter(x=>(!re||re.test(x.l))&&(nr==null||x.k+1===nr)).map(({l})=>{ const f=F?l.split(F):l.trim().split(/\s+/);
      return outs.map(o=>o==="$0"?l:/^\$\d+$/.test(o)?(f[+o.slice(1)-1]||""):o==="NF"?String(f.length):o.replace(/^"|"$/g,"")).join(" "); })}; },
  sed(a, lines){ const n=a.includes("-n"), prog=a.filter(x=>x!=="-n")[0]||"";
    let m=prog.match(/^s(.)(.*?)\1(.*?)\1([gi]*)$/); if (m){ const re=new RegExp(m[2], m[4].includes("g")?(m[4].includes("i")?"gi":"g"):(m[4].includes("i")?"i":"")); return {lines:lines.map(l=>l.replace(re,m[3]))}; }
    m=prog.match(/^\/(.*)\/p$/); if (m&&n){ const re=new RegExp(m[1]); return {lines:lines.filter(l=>re.test(l)), re}; }
    m=prog.match(/^(\d+)(?:,(\d+))?d$/); if (m){ const lo=+m[1], hi=m[2]?+m[2]:lo; return {lines:lines.filter((_,i)=>i+1<lo||i+1>hi)}; }
    tprint("sed: 연습 셸은 's/찾을/바꿀/g' · -n '/패턴/p' · '3d' 형태만 지원합니다","terr"); return null; },
  tr(a, lines){ if (a[0]==="-d"){ const s=trSet(a[1]||""); return {lines:lines.map(l=>[...l].filter(c=>!s.includes(c)).join(""))}; }
    const x=trSet(a[0]||""), y=trSet(a[1]||""); return {lines:lines.map(l=>[...l].map(c=>{ const i=x.indexOf(c); return i<0?c:(y[Math.min(i,y.length-1)]||""); }).join(""))}; },
  nl(a, lines){ return {lines:lines.map((l,i)=>String(i+1).padStart(6)+"\t"+l)}; },
  tee(a, lines){ const p=a.filter(x=>!/^-/.test(x))[0]; if(!p){ tprint("tee: 파일 이름을 적어 주세요","terr"); return null; } const e=ufsWrite(normPath(p), lines.join("\n"), a.includes("-a")); if(e){ tprint("tee: "+esc(e),"terr"); return null; } ufsSave(); return {lines}; },
  column(a, lines){ return {lines}; },
});
["cut","awk","sed","tr","nl"].forEach(c=>{ CMDS[c]=function(args){
  const paths=args.filter(x=>{ const n=resolvePath(x); return n&&n.file; });
  if (!paths.length){ tprint(`${c}: 파이프 뒤에서 쓰거나 파일을 적어 주세요. 예) racadm get iDRAC.NIC | ${c==="cut"?"cut -d= -f2":c==="awk"?"awk -F= '{print $2}'":c==="sed"?"sed 's/Enabled/켜짐/'":c==="tr"?"tr a-z A-Z":"nl"}`,"terr"); return; }
  const r=FILTERS[c](args.filter(x=>x!==paths[0]), fileLines(resolvePath(paths[0]))); if (r) printLines(r.lines, r.re); }; });
