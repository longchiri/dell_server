/* ===================== 터미널 실습 2: 쓰기 가능한 폴더 · 리다이렉트 · 서버 OS 명령 · ipmitool · ssh · 재부팅 ===================== */
if (!SIM.bootAt) SIM.bootAt = Date.now() - (2*86400 + 3*3600 + 12*60)*1000;
SIM.msgs = SIM.msgs || [];
const MODEL = () => (typeof TSR!=="undefined"&&TSR&&typeof sysv==="function"&&sysv("Model")) ? String(sysv("Model")).replace(/^PowerEdge\s*/,"") : (SRV?SRV.m:"R760");
const ISAMD = () => SRV ? /AMD/i.test(SRV.cpu) : false;
const SVCTAG = () => (typeof TSR!=="undefined"&&TSR&&typeof sysv==="function"&&sysv("ServiceTag")) || "SVCTAG1";
const IDRAC_IP = () => racGet("iDRAC.IPv4.Address") || "192.168.0.120";
function sysLog(t){ SIM.msgs=SIM.msgs||[]; SIM.msgs.push({t:Date.now(), s:t}); if (SIM.msgs.length>200) SIM.msgs.shift(); }
function tstamp(ms){ const d=new Date(ms), p=n=>String(n).padStart(2,"0"); return `${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getMonth()]} ${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; }

/* ---- 1. 사용자 폴더(쓰기 가능) + 시스템 파일 ---- */
var UFS=(()=>{ try{ return JSON.parse(localStorage.getItem("dellUfs"))||null; }catch(e){ return null; } })() || {d:[], f:{}};
function ufsSave(){ try{ localStorage.setItem("dellUfs", JSON.stringify(UFS)); }catch(e){} buildFS(); }
function normPath(p){
  const base = (p.startsWith("/")||p.startsWith("~")) ? [] : nodePath(CWD).split("/").filter(Boolean);
  for (const seg of p.replace(/^~/,"").split("/").filter(Boolean)){ if (seg===".") continue; if (seg==="..") base.pop(); else base.push(seg); }
  return "/"+base.join("/");
}
const parentOf=p=>p.replace(/\/[^/]*$/,"")||"/", baseOf=p=>p.split("/").pop();
function walkAbs(abs, root){ let n=root||FS; for (const seg of abs.split("/").filter(Boolean)){ if (n.file) return null; const k=n.kids.find(x=>x.name===seg); if(!k) return null; n=k; } return n; }
function isWritableDir(p){ return p==="/" || p==="/tmp" || p.startsWith("/tmp/") || UFS.d.includes(p); }
function mkTxt(p, name, fn, extra){ const n=mkNode(name, name, null, null); n.file=true; n.text=fn; n.parent=p; Object.assign(n, extra||{}); p.kids.push(n); return n; }
function addSysFS(root){
  const etc=addKid(root, mkNode("etc","시스템 설정 파일 (리눅스)"));
  mkTxt(etc,"os-release",()=>`NAME="Ubuntu"\nVERSION="24.04.1 LTS (Noble Numbat)"\nID=ubuntu\nPRETTY_NAME="Ubuntu 24.04.1 LTS"\n# 연습용 가상 서버입니다`);
  mkTxt(etc,"hostname",()=>"dell-server");
  mkTxt(etc,"hosts",()=>`127.0.0.1   localhost\n127.0.1.1   dell-server\n${IDRAC_IP()}   idrac idrac-${SVCTAG().toLowerCase()}`);
  mkTxt(etc,"chrony.conf",()=>`# 시간 동기화 설정 (iDRAC NTP 와 별개로 OS 시간을 맞춤)\npool pool.ntp.org iburst\nmakestep 1.0 3\nrtcsync`);
  const v=addKid(root, mkNode("var","가변 데이터")), lg=addKid(v, mkNode("log","로그 파일"));
  mkTxt(lg,"messages",()=>logLines().join("\n"));
  mkTxt(lg,"dmesg",()=>DMESG().join("\n"));
  const pr=addKid(root, mkNode("proc","커널이 보여 주는 정보"));
  mkTxt(pr,"cpuinfo",()=>{ const c=cpuInfo(); return [0,1].map(i=>`processor\t: ${i}\nvendor_id\t: ${ISAMD()?"AuthenticAMD":"GenuineIntel"}\nmodel name\t: ${c.model}\ncpu cores\t: ${c.cores}\nsiblings\t: ${c.cores*c.tpc}`).join("\n\n")+"\n... (이하 생략)"; });
  mkTxt(pr,"meminfo",()=>`MemTotal:       527814672 kB\nMemFree:        498120344 kB\nMemAvailable:   512004112 kB\nBuffers:          1204556 kB\nCached:          10421880 kB\nSwapTotal:        8388604 kB\nSwapFree:         8388604 kB`);
  mkTxt(pr,"version",()=>`Linux version 6.8.0-49-generic (buildd@lcy02) #49-Ubuntu SMP x86_64`);
  addKid(root, mkNode("tmp","임시 폴더 (자유롭게 만들고 지울 수 있음)"));
  [...UFS.d].sort((a,b)=>a.split("/").length-b.split("/").length).forEach(d=>{ const par=walkAbs(parentOf(d), root); if(!par||par.file||par.kids.some(k=>k.name===baseOf(d))) return; const n=mkNode(baseOf(d), baseOf(d)); n.udir=true; n.parent=par; par.kids.push(n); });
  Object.keys(UFS.f).forEach(f=>{ const par=walkAbs(parentOf(f), root); if(!par||par.file||par.kids.some(k=>k.name===baseOf(f))) return; mkTxt(par, baseOf(f), ()=>UFS.f[f]||"", {ufile:true}); });
}
function textOf(n){ if (n.text) return n.text(); return fileLines(n).join("\n"); }
const _fileLines=fileLines; fileLines=function(n){ return n.text ? String(n.text()).split("\n") : _fileLines(n); };
lsLong=(orig=>function(k){
  if (k.file && k.text){ const sz=new Blob([String(k.text())]).size; return `<div><span class="tdim">-rw-${k.ufile?"rw-":"r--"}r--</span>  <span class="tdim">${String(sz).padStart(6)}</span>  ${link(k)}</div>`; }
  if (k.udir) return `<div><span class="tdim">drwxrwxr-x</span>  ${link(k)}  <span class="tdim">(내가 만든 폴더)</span></div>`;
  return orig(k); })(lsLong);
CMDS.cat=(orig=>function(args){
  const fl=args.filter(a=>/^-[a-zA-Z]+$/.test(a)), ps=args.filter(a=>!/^-[a-zA-Z]+$/.test(a));
  const nodes=ps.map(p=>resolvePath(p));
  if (ps.length && nodes.every(n=>n&&n.file&&n.text)){ let L=[]; nodes.forEach(n=>{ L=L.concat(String(n.text()).split("\n")); }); if (fl.join("").includes("n")) L=L.map((l,i)=>String(i+1).padStart(6)+"  "+l); printLines(L); return; }
  if (ps.length>1 && nodes.every(n=>n&&n.file)){ nodes.forEach(n=>orig([nodePath(n)])); return; }
  return orig(ps);
})(CMDS.cat);
CMDS.less=CMDS.cat; CMDS.more=CMDS.cat;
function ufsWrite(abs, text, append){
  const ex=walkAbs(abs);
  if (ex && !ex.ufile) return ex.file ? `${abs}: 읽기 전용 파일입니다 (Permission denied)` : `${abs}: 폴더입니다 (Is a directory)`;
  const par=parentOf(abs), pn=walkAbs(par);
  if (!pn) return `${par}: 그런 폴더가 없습니다 (No such file or directory)`;
  if (!isWritableDir(par)) return `${abs}: 이 폴더에는 쓸 수 없습니다 (Permission denied) — 홈(~)이나 /tmp, 직접 만든 폴더에 쓰세요`;
  UFS.f[abs] = append && (abs in UFS.f) ? (UFS.f[abs]? UFS.f[abs]+"\n" : "")+text : text; return null;
}
const FERR=(c,m)=>{ tprint(`${c}: ${esc(m)}`,"terr"); };
CMDS.mkdir=function(args){
  const p=args.includes("-p"), ps=args.filter(a=>!/^-/.test(a)); if(!ps.length){ FERR("mkdir","만들 폴더 이름을 적어 주세요 (예: mkdir work)"); return; }
  ps.forEach(x=>{ const abs=normPath(x);
    if (walkAbs(abs)){ if(!p) FERR("mkdir",`'${x}': 이미 있습니다 (File exists)`); return; }
    const chain=[]; let c=abs; while (!walkAbs(c)){ chain.unshift(c); c=parentOf(c); }
    if (chain.length>1 && !p){ FERR("mkdir",`'${x}': 상위 폴더가 없습니다 (No such file or directory) — 한 번에 만들려면 mkdir -p`); return; }
    if (!isWritableDir(parentOf(chain[0])) || walkAbs(parentOf(chain[0])).file){ FERR("mkdir",`'${x}': 이 위치엔 만들 수 없습니다 (Permission denied)`); note("홈(cd ~)이나 /tmp 안에서 만들어 보세요. 설정 해설 폴더는 읽기 전용입니다."); return; }
    chain.forEach(d=>UFS.d.push(d)); });
  ufsSave();
};
CMDS.touch=function(args){ const ps=args.filter(a=>!/^-/.test(a)); if(!ps.length){ FERR("touch","파일 이름을 적어 주세요"); return; }
  ps.forEach(x=>{ const abs=normPath(x), ex=walkAbs(abs); if (ex) return; const e=ufsWrite(abs,"",false); if(e) FERR("touch",e); }); ufsSave(); };
CMDS.rm=function(args){
  const fl=args.filter(a=>/^-[a-zA-Z]+$/.test(a)).join(""), r=/r/i.test(fl), f=fl.includes("f"), ps=args.filter(a=>!/^-[a-zA-Z]+$/.test(a));
  if (!ps.length){ FERR("rm","지울 파일을 적어 주세요"); return; }
  ps.forEach(x=>{ const abs=normPath(x), n=walkAbs(abs);
    if (!n){ if(!f) FERR("rm",`'${x}': 그런 파일이 없습니다 (No such file or directory)`); return; }
    if (!n.ufile && !n.udir){ FERR("rm",`'${x}': 지울 수 없습니다 (Permission denied)`); if (abs==="/") note("rm -rf / 는 실제 서버라면 모든 것을 지우는 가장 위험한 명령입니다. 경로를 두 번 확인하는 습관을 들이세요."); else note("내가 만든 파일·폴더만 지울 수 있습니다."); return; }
    if (n.udir && !r){ FERR("rm",`'${x}': 폴더입니다 (Is a directory) — 폴더는 rm -r`); return; }
    if (n.udir){ UFS.d=UFS.d.filter(d=>d!==abs && !d.startsWith(abs+"/")); Object.keys(UFS.f).forEach(k=>{ if(k.startsWith(abs+"/")) delete UFS.f[k]; }); }
    else delete UFS.f[abs]; });
  if (CWD && !walkAbs(nodePath(CWD))) CWD=FS;
  ufsSave();
};
CMDS.rmdir=function(args){ args.filter(a=>!/^-/.test(a)).forEach(x=>{ const abs=normPath(x), n=walkAbs(abs);
  if (!n||!n.udir){ FERR("rmdir",`'${x}': 내가 만든 폴더가 아닙니다`); return; } if (n.kids.length){ FERR("rmdir",`'${x}': 비어 있지 않습니다 (Directory not empty) — rm -r 로 지우세요`); return; }
  UFS.d=UFS.d.filter(d=>d!==abs); }); ufsSave(); };
CMDS.cp=function(args){ const ps=args.filter(a=>!/^-/.test(a)); if (ps.length<2){ FERR("cp","사용법: cp 원본 대상"); return; }
  const src=resolvePath(ps[0]); if(!src){ FERR("cp",`'${ps[0]}': 그런 파일이 없습니다`); return; } if(!src.file){ FERR("cp",`'${ps[0]}': 폴더 복사는 연습 셸에서 지원하지 않습니다`); return; }
  let dst=normPath(ps[1]); const dn=walkAbs(dst); if (dn && !dn.file) dst=(dst==="/"?"":dst)+"/"+src.name;
  const e=ufsWrite(dst, textOf(src), false); if(e) FERR("cp",e); else ufsSave(); };
CMDS.mv=function(args){ const ps=args.filter(a=>!/^-/.test(a)); if (ps.length<2){ FERR("mv","사용법: mv 원본 대상"); return; }
  const sa=normPath(ps[0]), s=walkAbs(sa); if(!s){ FERR("mv",`'${ps[0]}': 그런 파일이 없습니다`); return; } if(!s.ufile){ FERR("mv",`'${ps[0]}': 내가 만든 파일만 옮길 수 있습니다 (Permission denied)`); return; }
  let dst=normPath(ps[1]); const dn=walkAbs(dst); if (dn && !dn.file) dst=(dst==="/"?"":dst)+"/"+s.name;
  const txt=UFS.f[sa]; delete UFS.f[sa]; const e=ufsWrite(dst, txt, false); if(e){ UFS.f[sa]=txt; FERR("mv",e); } else ufsSave(); };
["vi","vim","nano"].forEach(c=>{ CMDS[c]=()=>{ tprint(`${c}: 웹 연습 셸에는 편집기가 없습니다.`,"terr"); note("대신 echo '내용' > 파일 (새로 쓰기) · echo '내용' >> 파일 (뒤에 덧붙이기) 로 파일을 만드세요. 실제 서버에서는 vi 의 i(입력) → Esc → :wq(저장 후 종료) 를 먼저 익히세요."); }; });
CMDS.chmod=CMDS.chown=(a,raw)=>{ tprint(`${esc(tokenize(raw)[0])}: (연습) 권한 변경은 흉내만 냅니다.`); note("chmod 644 파일 = 주인 읽기·쓰기, 나머지 읽기. chmod +x 스크립트 = 실행 가능하게."); };
