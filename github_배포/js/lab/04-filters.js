/* ---- 5. 리눅스 필터 명령 (파이프·파일 공용) ---- */
function fileOf(path){ const n=resolvePath(path); return n&&n.file?n:null; }
function fileLines(n){ const it=itemByName(n.item); if(!it) return [];
  const L=[`# ${it.n}`, `attribute: ${it.k||"-"}`]; if (it.m) L.push(`설명: ${it.m}`);
  (it.o||[]).forEach(o=>L.push(`선택지: ${o[0]}${o[2]&&o[2]!==o[0]?" ("+o[2]+")":""}${o[1]?" — "+o[1]:""}`));
  if (it.r) L.push(`권장: ${it.r}`); if (it.w) L.push(`주의: ${it.w}`);
  racObjsOf(it).forEach(o=>{ L.push(`값: ${o.obj.split(".").pop()}=${racVal(o.P)}`); L.push(`racadm get ${o.obj}`); });
  return L; }
function gopts(args){ const o={i:false,v:false,n:false,c:false,r:false,A:0,B:0,pat:null,paths:[]};
  args=args.slice(); for (let k=0;k<args.length;k++){ const m=args[k].match(/^-([ABC])(\d*)$/); if (m && o.pat===null){ const n=parseInt(m[2]||args[k+1])||0; if(!m[2]) args.splice(k+1,1); if(m[1]!=="B") o.A=n; if(m[1]!=="A") o.B=n; args.splice(k,1); k--; } }
  args.forEach(a=>{ if (/^-[a-zA-Z]+$/.test(a) && o.pat===null){ for(const ch of a.slice(1)){ if(ch==="i")o.i=true; else if(ch==="v")o.v=true; else if(ch==="n")o.n=true; else if(ch==="c")o.c=true; else if(ch==="r"||ch==="R")o.r=true; } } else if (o.pat===null) o.pat=a; else o.paths.push(a); });
  return o; }
function mkRe(o){ try{ return new RegExp(o.pat, o.i?"i":""); }catch(e){ return new RegExp(o.pat.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"), o.i?"i":""); } }
function nOpt(args, d){ for (let i=0;i<args.length;i++){ if (args[i]==="-n") return parseInt(args[i+1])||d; const m=args[i].match(/^-(\d+)$/); if(m) return +m[1]; } return d; }
const FILTERS = {
  grep(args, lines){ const o=gopts(args); if (o.pat===null){ tprint("grep: 찾을 단어를 적어 주세요. 예) | grep -i enabled","terr"); return null; }
    const re=mkRe(o); let out=lines.map((l,i)=>({l,i})).filter(x=>re.test(x.l)!==o.v);
    if (o.c) return {lines:[String(out.length)]};
    if ((o.A||o.B) && !o.v){ const keep=new Set(); out.forEach(x=>{ for(let j=Math.max(0,x.i-o.B); j<=Math.min(lines.length-1,x.i+o.A); j++) keep.add(j); });
      const idx=[...keep].sort((a,b)=>a-b), R=[]; idx.forEach((j,k)=>{ if (k && j!==idx[k-1]+1) R.push("--"); R.push((o.n?(j+1)+":":"")+lines[j]); }); return {lines:R, re}; }
    return {lines:out.map(x=>(o.n?(x.i+1)+":":"")+x.l), re:o.v?null:re}; },
  head(args, lines){ return {lines:lines.slice(0,nOpt(args,10))}; },
  tail(args, lines){ const n=nOpt(args,10); return {lines:lines.slice(-n)}; },
  wc(args, lines){ if (args.includes("-l")) return {lines:[String(lines.length)]}; const w=lines.reduce((s,l)=>s+l.split(/\s+/).filter(Boolean).length,0), c=lines.reduce((s,l)=>s+l.length+1,0); return {lines:[`${String(lines.length).padStart(7)} ${String(w).padStart(7)} ${String(c).padStart(7)}`]}; },
  sort(args, lines){ const r=[...lines].sort((a,b)=>a.localeCompare(b,"ko",{numeric:args.includes("-n")})); return {lines:args.includes("-r")?r.reverse():r}; },
  uniq(args, lines){ const out=[]; lines.forEach(l=>{ const t=out[out.length-1]; if(t&&t.l===l) t.c++; else out.push({l,c:1}); }); return {lines:out.map(x=>args.includes("-c")?`${String(x.c).padStart(7)} ${x.l}`:x.l)}; },
  less(a, lines){ return {lines}; },
};
FILTERS.more=FILTERS.less; FILTERS.cat=FILTERS.less; FILTERS.egrep=FILTERS.grep;
function printLines(lines, re){ tprint(`<pre class="tpre">${lines.map(l=>hl(l,re)).join("\n")}</pre>`); }
CMDS.grep=function(args){
  const o=gopts(args);
  if (o.pat===null){ tprint("grep: 사용법 grep [-r -i -n -v -c] 단어 [파일|폴더]  예) grep -ri disabled /setup","terr"); return; }
  if (!o.paths.length){ tprint(`<span class="tnote"># grep 은 원래 '파일 안의 내용'을 찾는 명령입니다. 파일·폴더를 안 적어서 이름 검색(find)으로 대신 찾습니다. 예) grep -r ${esc(o.pat)} .</span>`); CMDS.find([o.pat]); return; }
  const re=mkRe(o), res=[]; let cnt=0;
  o.paths.forEach(p=>{ const n=resolvePath(p); if(!n){ tprint(`grep: ${esc(p)}: 그런 파일이나 폴더가 없습니다`,"terr"); return; }
    const files = n.file?[n] : o.r ? allNodes(n).filter(x=>x.file) : null;
    if (!files){ tprint(`grep: ${esc(p)}: 폴더입니다. <span class="tdim">폴더 전체를 뒤지려면 -r 을 붙이세요 (grep -r ${esc(o.pat)} ${esc(p)})</span>`,"terr"); return; }
    files.forEach(f=>{ const L=fileLines(f), multi=files.length>1||o.paths.length>1; let c=0;
      L.forEach((l,i)=>{ if (re.test(l)!==o.v){ c++; if(!o.c && res.length<400) res.push((multi?nodePath(f)+":":"")+(o.n?(i+1)+":":"")+l); } });
      if (o.c) res.push((multi?nodePath(f)+":":"")+c); cnt+=c; }); });
  if (!res.length){ if(!ERRF) tprint(`<span class="tdim">(일치하는 줄 없음)</span>`); return; }
  printLines(res.slice(0,400), o.c||o.v?null:re);
  if (cnt>400) tprint(`<span class="tdim">… ${cnt}줄 중 400줄만 보였습니다. | head 나 경로를 좁혀 보세요.</span>`);
};
["head","tail","wc","sort","uniq"].forEach(c=>{ CMDS[c]=function(args){
  const paths=args.filter((a,i)=>!/^-/.test(a) && !(args[i-1]==="-n"));
  if (!paths.length){ tprint(`${c}: 파일을 적거나 파이프 뒤에 쓰세요. 예) ls -l | ${c}${c==="head"||c==="tail"?" -n 5":""}`,"terr"); return; }
  const n=fileOf(paths[0]); if(!n){ tprint(`${c}: ${esc(paths[0])}: 그런 파일이 없습니다`,"terr"); return; }
  printLines(FILTERS[c](args.filter(a=>a!==paths[0]), fileLines(n)).lines); }; });
CMDS.less=CMDS.cat; CMDS.more=CMDS.cat;
CMDS.echo=a=>tprint(esc(a.join(" ").replace(/\$USER/g,"engineer").replace(/\$HOME/g,"/home/engineer").replace(/\$PWD/g,nodePath(CWD))));
CMDS.date=()=>tprint(esc(new Date().toString()));
CMDS.hostname=()=>tprint("dell-server");
CMDS.uname=a=>tprint(a.includes("-a")?"Linux dell-server 6.8.0-dell-sh #1 SMP x86_64 GNU/Linux (연습용 셸)":"Linux");
CMDS.which=a=>{ const m={racadm:"/opt/dell/srvadmin/sbin/racadm"}; a.forEach(x=>tprint(m[x]||(CMDS[x]?"/usr/bin/"+x:`which: no ${esc(x)}`), CMDS[x]||m[x]?"":"terr")); };
CMDS.reset=CMDS.clear;
CMDS.explain=a=>{ const v=(a[0]||"").toLowerCase(); if(v==="on"||v==="off"){ LAB.explain=v==="on"; labSave(); tprint(`# 해설 줄 ${v==="on"?"켬":"끔"}`); } else tprint(`explain on | off  (지금: ${LAB.explain?"on":"off"})`); };
CMDS.mkdir=CMDS.rm=CMDS.touch=CMDS.mv=CMDS.cp=CMDS.vi=CMDS.nano=CMDS.chmod=function(a,raw){ tprint(`${esc(tokenize(raw)[0])}: 읽기 전용 실습 폴더라 파일을 만들거나 지울 수 없습니다. <span class="tdim">설정 변경은 racadm set 으로 연습하세요.</span>`,"terr"); };
