/* ---- 출력 ---- */
const term = ()=>document.getElementById("termOut");
var CAP=null, ERRF=false;
function tprint(html, cls){ if (cls && /\bterr\b/.test(cls)) ERRF=true; if (CAP){ CAP.push(html); return; } const d=document.createElement("div"); d.className="tl "+(cls||""); d.innerHTML=html; term().appendChild(d); }
function esc(s){ return he(s); }
function link(n, label){
  if (n.file) return `<span class="tlink file" data-cat="${esc(nodePath(n))}" title="${esc(n.title)}">${esc(label||n.name)}</span>`;
  return `<span class="tlink ${n.kids.length?"dir":"leaf"}" data-cd="${esc(nodePath(n))}" title="${esc(n.title)}">${esc(label||n.name)}${n.kids.length?"/":""}</span>`; }
function promptStr(){
  if (typeof SSH!=="undefined" && SSH) return `<span class="pu">racadm</span>&gt;&gt; `;
  const who = document.body.classList.contains("newbie") ? "newbie" : "engineer";
  const p = nodePath(CWD).replace(/^\/$/,"~").replace(/^\//,"~/");
  return `<span class="pu">${who}@dell-server</span>${SRV?`<span class="pm">[${esc(SRV.m)}]</span>`:""}:<span class="pp">${esc(p)}</span>$ `;
}
function scrollEnd(){ const b=document.getElementById("termBody"); if(b) b.scrollTop=b.scrollHeight; }

/* ---- 명령 ---- */
const CMDS = {
  help(args){
    if (args && args[0]){ if (CMDS.man) return CMDS.man(args); }
    const sec=(t,rows)=>`<span class="th">${t}</span><table class="ttab">${rows.map(([a,b])=>`<tr><td><code>${a}</code></td><td>${b}</td></tr>`).join("")}</table>`;
    tprint(sec("이동·보기 (리눅스 기본)",[
 ["pwd","지금 위치"],["ls [-l -a -R] [경로]","목록 (-l 값까지 자세히, -a 숨김 포함, -R 하위까지)"],["cd &lt;경로&gt; · cd .. · cd - · cd ~","이동 · 위로 · 직전 폴더 · 홈. 대충 쳐도 찾아감 (cd profile setting)"],
 ["tree [경로]","폴더 구조"],["cat &lt;파일&gt;","항목 파일 읽기 (설명·선택지·racadm 명령)"],["open [경로|파일]","그림 화면(설정 화면 따라가기)으로 열기"],
 ["find &lt;단어&gt;","이름으로 찾기"],["grep [-r -i -n -v -c] &lt;단어&gt; [경로]","파일 내용에서 찾기"],["head · tail · wc · sort · uniq","줄 자르기·세기·정렬 (파이프와 함께)"],
 ["명령1 | 명령2","파이프: 앞 출력에서 걸러 보기 (ls -l | grep Disabled)"],["명령1 &amp;&amp; 명령2 · 명령1 ; 명령2","이어서 실행"],["history · !! · !번호","입력 기록 · 직전 명령 다시 · 번호로 다시"],["man &lt;명령&gt;","명령 설명서"]])
 + sec("racadm (가상 iDRAC 실습)",[
 ["racadm help [하위명령]","racadm 명령 목록·사용법"],["racadm get &lt;FQDD.그룹.속성&gt;","값 조회 (예: racadm get BIOS.ProcSettings)"],["racadm set &lt;속성&gt; &lt;값&gt;","값 변경 (BIOS는 jobqueue로 재부팅해야 적용)"],
 ["racadm jobqueue view|create|delete","작업 큐"],["racadm serveraction powerstatus|powercycle…","전원 제어"],["racadm getsysinfo · getversion · getniccfg","서버·펌웨어·네트워크 정보"],
 ["racadm getsel · lclog view · storage get pdisks","로그·디스크 확인"]])
 + sec("실습·환경",[
 ["learn [번호]","단계별 실습 미션 (처음이면 learn 1)"],["hint · skip","미션 힌트 · 건너뛰기"],["explain on|off","racadm 실행 뒤 # 해설 줄 켜기·끄기"],
 ["model [이름]","서버 모델 선택 (model xe9680)"],["mode normal|newbie","일반·신입모드"],["tsr · gui · clear","내 서버(TSR) 화면 · 그림 화면 · 지우기"]])
 + `<span class="tdim">Tab: 자동완성(racadm 속성 이름까지) · Tab 두 번: 후보 · ↑↓: 이전 명령 · Ctrl+L: 지우기 · Ctrl+C: 입력 취소</span>`); },
  ls(args){
    const fl=args.filter(a=>/^-[a-zA-Z]+$/.test(a)).join(""), rest=args.filter(a=>!/^-[a-zA-Z]+$/.test(a));
    const L=fl.includes("l"), A=fl.includes("a"), R=fl.includes("R");
    const n = rest[0] ? (resolvePath(rest[0])||(fuzzy(rest,true)[0]||{}).n) : CWD;
    if (!n){ tprint(`ls: '${esc(rest.join(" "))}': 그런 파일이나 폴더가 없습니다`,"terr"); return; }
    if (n.file){ tprint(L?lsLong(n):link(n)); return; }
    const show=(d,hdr)=>{
      if (hdr) tprint(`<span class="th">${esc(nodePath(d))}:</span>`);
      const kids=[...d.kids.filter(isDir), ...d.kids.filter(k=>k.file)];
      if (L){ tprint(`<div class="tls">${A?`<div><span class="tdim">drwxr-xr-x</span>  ${link(d,".")}</div>${d.parent?`<div><span class="tdim">drwxr-xr-x</span>  ${link(d.parent,"..")}</div>`:""}`:""}${kids.map(lsLong).join("")}</div>`); }
      else if (kids.length) tprint(`<div class="tgrid">${A?`<div>${link(d,".")}</div>${d.parent?`<div>${link(d.parent,"..")}</div>`:""}`:""}${kids.map(k=>`<div>${link(k)}${!k.file&&k.title!==k.name?`<span class="tdim"> ${esc(k.title)}</span>`:""}</div>`).join("")}</div>`);
      else tprint(`<span class="tdim">(비어 있음)</span>`);
    };
    if (R){ let cnt=0; const walk=d=>{ if(cnt++>40) return; show(d,true); d.kids.filter(k=>!k.file&&d.name!=="models").forEach(walk); }; walk(n); if(cnt>40) tprint(`<span class="tdim">… 너무 길어 일부만 보였습니다. 경로를 좁혀 보세요.</span>`); return; }
    show(n,false);
    if (n.kids.some(k=>k.file) && !L) tprint(`<span class="tdim"># 초록 이름은 설정 항목 파일입니다 — cat 이름 (설명) · ls -l (현재 값) · open 이름 (그림 화면)</span>`);
  },
  cd(args){
    if (!args.length || args[0]==="~" || args[0]==="/"){ PREVCWD=CWD; CWD=FS; return; }
    if (args[0]==="-"){ const t=PREVCWD||FS; PREVCWD=CWD; CWD=t; tprint(esc(nodePath(CWD))); cdHint(CWD); return; }
    let n = args.length===1 ? resolvePath(args[0]) : null;
    if (n && n.file){ tprint(`cd: ${esc(args[0])}: 폴더가 아니라 파일입니다. <span class="tdim">파일은 <b>cat ${esc(args[0])}</b> 로 읽습니다.</span>`,"terr"); return; }
    if (!n){
      const r = fuzzy(args.join(" ").split(/[\s/]+/), true);
      if (!r.length){
        const f=fuzzy(args.join(" ").split(/[\s/]+/)).find(x=>x.n.file);
        if (f){ tprint(`cd: 폴더는 없고 같은 이름의 파일이 있습니다 → <span class="tlink file" data-cat="${esc(nodePath(f.n))}">cat ${esc(nodePath(f.n))}</span>`,"terr"); return; }
        tprint(`cd: '${esc(args.join(" "))}': 그런 폴더가 없습니다. <span class="tdim">ls 로 목록을 보거나 find 로 검색해 보세요.</span>`,"terr"); return; }
      if (r.length>1 && r[0].sc===r[1].sc){ tprint(`cd: 여러 곳이 맞습니다. 골라 주세요:`); tprint(r.slice(0,12).map(x=>`<div>${link(x.n, nodePath(x.n))} <span class="tdim">${esc(x.n.title)}</span></div>`).join("")); return; }
      n = r[0].n; tprint(`<span class="tdim">→ ${esc(nodePath(n))}</span>`);
    }
    PREVCWD=CWD; CWD = n;
    if (n.act && n.act.type==="model") openNode(n); else cdHint(n);
  },
  pwd(){ tprint(esc(nodePath(CWD)==="/"?"/home/engineer":nodePath(CWD))); },
  tree(args){ const n=args[0]?(resolvePath(args[0])||CWD):CWD; const lines=[];
    const walk=(x,pre,depth)=>{ x.kids.forEach((k,i)=>{ const lastK=i===x.kids.length-1; lines.push(`${pre}${lastK?"└── ":"├── "}${link(k)} <span class="tdim">${esc(k.title!==k.name?k.title:"")}</span>`); if(depth<3 && k.kids.length && x.name!=="models" && k.name!=="settings") walk(k, pre+(lastK?"    ":"│   "), depth+1); }); };
    lines.push(link(n, nodePath(n))); walk(n,"",n===FS?1:0); tprint(`<pre class="ttree">${lines.join("\n")}</pre>`); },
  find(args){ const q=args.join(" ").toLowerCase().trim(); if(!q){ tprint("find: 찾을 단어를 적어 주세요 (예: find raid)","terr"); return; }
    const scr = SCREENS.filter(s=>(s.path.join(" ")+" "+(s.items||[]).join(" ")).toLowerCase().includes(q)).slice(0,10);
    const its = []; SECTIONS.forEach(s=>(s.items||[]).forEach(it=>{ if((it.n+" "+(it.k||"")+" "+(it.m||"")).toLowerCase().includes(q)) its.push(it); }));
    const nodeOf = id => allNodes().find(n=>n.act&&n.act.type==="screen"&&n.act.id===id);
    if (scr.length) tprint(`<span class="th">화면 (${scr.length})</span>`+scr.map(s=>{ const n=nodeOf(s.id); return `<div>${n?link(n,nodePath(n)):esc(s.path.join(" › "))}</div>`; }).join(""));
    if (its.length) tprint(`<span class="th">설정 항목 (${its.length})</span>`+its.slice(0,20).map(it=>`<div><span class="titem" data-cat="${esc(it.n)}">${esc(it.n)}</span> <span class="tdim">${esc(it.m||"")}</span></div>`).join(""));
    if (!scr.length && !its.length) tprint(`find: '${esc(q)}' 결과가 없습니다`,"terr"); },
  cat(args){
    const q0=args.join(" ").trim(); if(!q0){ tprint("cat: 파일 이름을 적어 주세요 (예: cat logical-processor · cat c states)","terr"); return; }
    let nm=null; const pn=resolvePath(q0);
    if (pn && !pn.file){ tprint(`cat: ${esc(q0)}: 폴더입니다. <span class="tdim">폴더는 ls 로 봅니다.</span>`,"terr"); return; }
    if (pn) nm=pn.item;
    const all=[]; SECTIONS.forEach(s=>(s.items||[]).forEach(it=>all.push(it)));
    let it = nm ? itemByName(nm) : null;
    if (!it){ const q=q0.toLowerCase().replace(/[-_]/g," "); const norm=x=>x.toLowerCase().replace(/[-_]/g," ");
      it = all.find(x=>norm(x.n)===q) || all.find(x=>norm(x.n).startsWith(q)) || all.find(x=>norm(x.n).includes(q)||(x.k||"").toLowerCase().includes(q.replace(/ /g,"")));
      if (!it){ const f=fuzzy(q0.split(/[\s/]+/)).find(x=>x.n.file); if (f) it=itemByName(f.n.item); } }
    if (!it){ tprint(`cat: '${esc(q0)}': 그런 파일이 없습니다. <span class="tdim">ls 로 파일 이름을 확인하거나 find 로 검색해 보세요.</span>`,"terr"); return; }
    const nb=document.body.classList.contains("newbie"); const v=VALS[it.n]||[]; const gn=genNote(it.n);
    const objs = (typeof racObjsOf==="function") ? racObjsOf(it) : [];
    tprint(`<div class="tcard"><span class="th">${esc(it.n)}</span> <span class="tdim">${esc((it.k||"").split(",")[0])}</span>
<div>${esc(it.m||"")}</div>${nb&&it.e?`<div class="tnb">${esc(it.e)}</div>`:""}
<div class="tdim">선택지: ${(it.o||[]).map(o=>`<span class="tval g-${o[3]||"n"}">${esc(o[0])}</span>`).join(" ")}</div>
${it.r?`<div>권장: <b>${esc(it.r)}</b></div>`:""}${v.length?`<div>내 서버(TSR) 값: ${v.map(x=>`<span class="tval g-${(x.o&&x.o[3])||"n"}">${esc(x.v)}</span>`).join(" ")}</div>`:""}
${gn?`<div class="twarn">${esc(SRV.m)}: ${esc(typeof gn==="string"?gn:gn.why)}</div>`:""}${it.w?`<div class="terr">주의: ${esc(it.w)}</div>`:""}
${objs.length?`<div class="tcmd"><span class="tnote"># racadm 으로 보기·바꾸기 (누르면 입력칸에 채워짐)</span>${objs.slice(0,3).map(o=>`<div><span class="tlink" data-fill="racadm get ${esc(o.obj)}">racadm get ${esc(o.obj)}</span></div>${o.ro?"":`<div><span class="tlink" data-fill="racadm set ${esc(o.obj)} ">racadm set ${esc(o.obj)} &lt;값&gt;</span></div>`}`).join("")}${objs.some(o=>o.fq==="BIOS")?`<div class="tnote"># BIOS 값은 set 후 racadm jobqueue create BIOS.Setup.1-1 -r pwrcycle -s TIME_NOW 로 재부팅해야 적용됩니다</div>`:`<div class="tnote"># iDRAC·System 값은 set 하는 즉시 적용됩니다</div>`}</div>`:/^(RAID|PD|Span|Name)/.test(it.k||"")?`<div class="tcmd"><span class="tnote"># 스토리지는 racadm storage 로 봅니다</span><div><span class="tlink" data-fill="racadm storage get controllers -o">racadm storage get controllers -o</span></div></div>`:""}
<div class="tdim">설정 위치: ${screenOf(it.n).map(sc=>{ const n=allNodes().find(x=>x.act&&x.act.type==="screen"&&x.act.id===sc.id); return n?link(n,nodePath(n)):""; }).join("  ")} · <span class="tlink" data-run="open ${esc(it.n)}">open (그림 화면)</span></div></div>`); },
  model(args){
    if (!args.length){ tprint(SRV?`현재 선택: <b>${esc(srvLabel(SRV))}</b> <span class="tdim">(model none 으로 해제)</span>`:`선택된 모델이 없습니다. <span class="tdim">예: model r760 · model 17g amd · model xe</span>`); return; }
    if (/^(none|off|clear|해제)$/i.test(args[0])){ setSrv(null,"select"); tprint("서버 모델 선택을 해제했습니다"); return; }
    const r = srvMatches(args.join(" "));
    if (r.length===1 || (r[0] && r[0].m.toLowerCase()===args.join("").toLowerCase())){ setSrv(r[0].m,"select"); tprint(`서버 모델: <b>${esc(srvLabel(SRV))}</b>`); return; }
    if (!r.length){ tprint(`model: '${esc(args.join(" "))}'에 맞는 모델이 없습니다`,"terr"); return; }
    tprint(`${r.length}개 모델이 맞습니다. 골라 주세요:<div class="tgrid">${r.slice(0,40).map(x=>`<div><span class="tlink leaf" data-run="model ${x.m}">${x.m}</span> <span class="tdim">${x.gen}G ${x.cpu}</span></div>`).join("")}</div>`); },
  tsr(){ PREVCWD=CWD; CWD=resolvePath("/tsr"); openNode(CWD); },
  open(args){
    const q=args.join(" ").trim()||".";
    let n=resolvePath(q); if (!n){ const r=fuzzy(q.split(/[\s/]+/)); n=r.length?r[0].n:null; }
    if (!n){ const it=itemByName(q)||(()=>{ const all=[]; SECTIONS.forEach(s=>(s.items||[]).forEach(x=>all.push(x))); return all.find(x=>x.n.toLowerCase().includes(q.toLowerCase())); })(); if (it){ const sc=screenOf(it.n)[0]; if(sc){ goScreen(sc.id, it.n); window.scrollTo(0,0); return; } } }
    if (!n){ tprint(`open: '${esc(q)}': 열 화면을 찾지 못했습니다`,"terr"); return; }
    if (n.file){ const sc=(n.parent.act&&n.parent.act.type==="screen")?{id:n.parent.act.id}:screenOf(n.item)[0];
      if (sc){ goScreen(sc.id, n.item); window.scrollTo(0,0); return; }
      const tp=n.parent.act&&n.parent.act.type==="topic"?n.parent.act.id:null; if (tp){ goTopic(tp, n.item); return; } }
    if (!n.act){ tprint(`open: ${esc(nodePath(n))}: 그림 화면이 없는 폴더입니다. <span class="tdim">ls 로 안을 보세요.</span>`,"terr"); return; }
    openNode(n); },
  mode(args){ const m=(args[0]||"").toLowerCase(); if(m==="newbie"||m==="신입"){ setMode("newbie"); tprint("신입모드로 바꿨습니다. cat 에 쉬운 설명이 함께 나옵니다."); } else if(m==="normal"||m==="일반"){ setMode("normal"); tprint("일반모드로 바꿨습니다."); } else tprint("사용법: mode normal | mode newbie","terr"); },
  clear(){ term().innerHTML=""; },
  history(){ tprint(HIST.map((h,i)=>`${String(i+1).padStart(3)}  ${esc(h)}`).join("<br>")); },
  gui(){ setView("screen"); },
  whoami(){ tprint(SRV?esc(srvLabel(SRV)):"서버 모델 미선택 — model 명령이나 TSR로 정할 수 있습니다"); },
};
CMDS.dir=CMDS.ls; CMDS.ll=a=>CMDS.ls(["-l",...a]); CMDS.search=CMDS.find; CMDS.exit=CMDS.gui; CMDS.cls=CMDS.clear; CMDS["?"]=CMDS.help; CMDS.neofetch=()=>motd();
function nodeVal(n){ if (!n.file || typeof racObjsOf!=="function") return ""; const it=itemByName(n.item); if(!it) return ""; const o=racObjsOf(it)[0]; return o? `${o.obj.split(".").pop()}=${racVal(o.P)}` : ""; }
function lsLong(k){
  if (k.file){ const v=nodeVal(k); return `<div><span class="tdim">-rw-r--r--</span>  ${link(k)}${v?`  <span class="tdim">→</span> <span class="tkv">${esc(v)}</span>`:""}</div>`; }
  return `<div><span class="tdim">drwxr-xr-x</span>  ${link(k)}  <span class="tdim">${esc(k.title!==k.name?k.title:"")}</span></div>`; }
function cdHint(n){
  if (!n.act) return;
  const what = n.act.type==="screen"?"그림 설정 화면":n.act.type==="topic"?"해설 페이지":n.act.type==="tsr"?"TSR 화면":"";
  if (what) tprint(`<span class="tnote"># ${esc(n.title)} — <span class="tlink" data-run="ls">ls</span> 로 항목 보기 · <span class="tlink" data-run="open .">open</span> 으로 ${what} 열기</span>`);
}
function openNode(n){
  const a=n.act; if(!a) return;
  if (a.type==="screen"){ goScreen(a.id); window.scrollTo(0,0); }
  else if (a.type==="topic"){ goTopic(a.id); }
  else if (a.type==="tsr"){ TPAGE=a.page; TSEL=null; setView("tsr"); window.scrollTo(0,0); }
  else if (a.type==="model"){ setSrv(a.m,"select"); tprint(`서버 모델: <b>${esc(srvLabel(SRV))}</b> <span class="tdim">— 이제 각 화면이 이 모델 기준으로 표시됩니다</span>`); CWD=n.parent; }
}
var HIST=[], HPOS=0;
function tokenize(str){ const out=[]; let cur="", q=null, has=false;
  for (const ch of str){ if(q){ if(ch===q) q=null; else cur+=ch; } else if(ch==='"'||ch==="'"){ q=ch; has=true; } else if(/\s/.test(ch)){ if(cur||has){ out.push(cur); cur=""; has=false; } } else cur+=ch; }
  if (cur||has) out.push(cur); return out; }
function splitTop(str, seps){ const out=[]; let cur="", q=null, op=null;
  for (let i=0;i<str.length;i++){ const ch=str[i];
    if (q){ cur+=ch; if(ch===q) q=null; continue; }
    if (ch==='"'||ch==="'"){ q=ch; cur+=ch; continue; }
    const sp=seps.find(x=>str.startsWith(x,i) && !(x==="|" && str[i+1]==="|"));
    if (sp){ out.push({text:cur, op}); cur=""; op=sp; i+=sp.length-1; continue; }
    cur+=ch; }
  out.push({text:cur, op}); return out.filter(x=>x.text.trim()); }
function htmlToLines(h){ const d=document.createElement("div");
  d.innerHTML=h.replace(/<br\s*\/?>/gi,"\n").replace(/<\/(div|tr|p|li|h\d|table)>/gi,"$&\n").replace(/<\/td>/gi," $&");
  return d.textContent.split("\n").map(x=>x.replace(/\s+$/,"")).filter(x=>x.trim()!==""); }
function exec1(str){
  let tk=tokenize(str); if(!tk.length) return true;
  if (tk[0]==="sudo"){ tk=tk.slice(1); if(!tk.length){ tprint("사용법: sudo 명령","terr"); return false; } tprint(`<span class="tnote"># sudo: 이 연습 셸은 이미 관리자 권한이라 sudo 없이도 됩니다</span>`); str=str.replace(/^\s*sudo\s+/,""); }
  ERRF=false;
  const c=tk[0].toLowerCase(), args=tk.slice(1);
  if (CMDS[c]){ try{ CMDS[c](args, str); }catch(e){ tprint(`${esc(c)}: 내부 오류 — ${esc(e.message)}`,"terr"); console.error(e); } }
  else if (resolvePath(str.trim()) || /^(\.\.|\/|~)/.test(str.trim())) CMDS.cd([str.trim()]);
  else tprint(`${esc(tk[0])}: 명령을 찾을 수 없습니다. <span class="tdim">help 를 입력하면 명령 목록이 나옵니다.</span>`,"terr");
  return !ERRF;
}
function runPipeline(str){
  const st=splitTop(str,["|"]).map(x=>x.text.trim());
  if (st.length===1) return exec1(st[0]);
  const svCap=CAP; CAP=[]; let ok, pnotes=[]; try{ ok=exec1(st[0]); } finally { const isN=h=>/^<span class="tnote">/.test(h); pnotes=CAP.filter(isN); var lines=htmlToLines(CAP.filter(h=>!isN(h)).join("\n")); CAP=svCap; }
  let hlre=null;
  for (const f of st.slice(1)){ const tk=tokenize(f), fn=(tk[0]||"").toLowerCase();
    if (!FILTERS[fn]){ tprint(`${esc(tk[0]||"")}: 파이프 뒤에는 grep · head · tail · wc · sort · uniq · less · jq 만 쓸 수 있습니다`,"terr"); return false; }
    const r=FILTERS[fn](tk.slice(1), lines); if (r===null) return false; lines=r.lines; hlre=r.re||null; }
  tprint(`<pre class="tpre">${lines.map(l=>hl(l,hlre)).join("\n")||'<span class="tdim">(결과 없음)</span>'}</pre>`); pnotes.forEach(h=>tprint(h)); return ok;
}
function hl(line, re){ if(!re) return esc(line); const g=new RegExp(re.source, re.flags.replace("g","")+"g"); let out="",last=0,m;
  while((m=g.exec(line))){ if(!m[0]){ g.lastIndex++; continue; } out+=esc(line.slice(last,m.index))+`<span class="thl">${esc(m[0])}</span>`; last=m.index+m[0].length; }
  return out+esc(line.slice(last)); }
function runCmd(line, echo=true){
  if (echo) tprint(promptStr()+esc(line),"tin");
  let raw=line.trim(); if(!raw){ scrollEnd(); return; }
  if (raw==="!!" || /^!\d+$/.test(raw)){
    const h = raw==="!!" ? HIST[HIST.length-1] : HIST[+raw.slice(1)-1];
    if (!h){ tprint(`${esc(raw)}: 그런 기록이 없습니다`,"terr"); scrollEnd(); return; }
    tprint(`<span class="tdim">${esc(h)}</span>`); raw=h; }
  HIST.push(raw); HPOS=HIST.length; try{ sessionStorage.setItem("dellHist", JSON.stringify(HIST.slice(-80))); }catch(e){}
  const out=term(), before=out.children.length;
  let ok=true;
  for (const seg of splitTop(raw,["&&",";"])){ if (seg.op==="&&" && !ok) break; ok=runPipeline(seg.text.trim()); }
  if (typeof labAfter==="function"){ const txt=[...out.children].slice(before).map(d=>d.textContent).join("\n"); labAfter(raw, txt, ok); }
  updPrompt(); scrollEnd();
}
function updPrompt(){ const p=document.getElementById("termPs"); if(p) p.innerHTML=promptStr(); renderChips(); }
