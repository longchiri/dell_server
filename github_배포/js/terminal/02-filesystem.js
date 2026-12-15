/* ===================== CLI 메인 화면 (가상 폴더 · cd · ls · Tab 자동완성) ===================== */
const slug = s => String(s).toLowerCase().replace(/\(.*?\)/g,"").replace(/[^0-9a-z가-힣]+/g,"-").replace(/^-+|-+$/g,"");
function mkNode(name, title, act, info){ return {name, title:title||name, act, info, kids:[], parent:null}; }
function addKid(p, n){ const ex=p.kids.find(k=>k.name===n.name); if (ex){ if(n.act&&!ex.act){ex.act=n.act; ex.title=n.title; ex.info=n.info;} return ex; } n.parent=p; p.kids.push(n); return n; }
function itemByName(nm){ return ITEMS.find(x=>x.n===nm) || (()=>{ let f=null; SECTIONS.forEach(s=>(s.items||[]).forEach(it=>{ if(!f&&it.n===nm) f=it; })); return f; })(); }
function fileName(nm){
  let s=slug(nm); const it=itemByName(nm);
  if ((/[가-힣]/.test(s)||!s) && it && it.k){ s=slug(it.k.split(",")[0].replace(/\.\d+#/,"-").replace(/([a-z0-9])([A-Z])/g,"$1-$2")); }
  return s||"item";
}
function addFile(p, nm){
  let name=fileName(nm), i=2; while(p.kids.some(k=>k.name===name && k.item!==nm)) name=fileName(nm)+"-"+(i++);
  const ex=p.kids.find(k=>k.name===name); if (ex) return ex;
  const f=mkNode(name, nm, null, null); f.file=true; f.item=nm; f.parent=p; p.kids.push(f); return f;
}
function nodePath(n){ const a=[]; while(n&&n.parent){ a.unshift(n.name); n=n.parent; } return "/"+a.join("/"); }
var FS = null, CWD = null, PREVCWD = null;
function buildFS(){
  const root = mkNode("", "/");
  const dirs = {
    setup: addKid(root, mkNode("setup","System Setup (F2) 화면",null,"서버 켤 때 F2로 들어가는 BIOS·iDRAC·장치 설정 화면")),
    idrac: addKid(root, mkNode("idrac",(ROOTS.web.t||"iDRAC 웹 화면"),null,"브라우저로 접속하는 iDRAC 관리 화면")),
    os:    addKid(root, mkNode("os","OS에서 하는 설정",null,"OS 안에서 맞추는 항목")),
  };
  const rk = {f2:"setup", web:"idrac", os:"os"};
  SCREENS.forEach(s=>{
    let p = dirs[rk[s.root]]; if (!p) return;
    s.path.forEach((seg,i)=>{
      const last = i===s.path.length-1;
      p = addKid(p, mkNode(slug(seg), seg, last?{type:"screen", id:s.id}:null, last?s.desc:null));
    });
    p.items = s.items||[]; p.items.forEach(nm=>addFile(p,nm));
  });
  const tp = addKid(root, mkNode("topics","주제별 해설",null,"주제별로 묶은 해설 (요약·세대 차이·RAID·전원 등)"));
  addKid(tp, mkNode("summary","한눈에 보기",{type:"topic",id:"s-summary"}));
  SECTIONS.forEach(s=>{ const n=addKid(tp, mkNode(s.id.replace(/^s-/,""), s.t, {type:"topic", id:s.id}, s.lead)); n.items=(s.items||[]).map(x=>x.n); n.items.forEach(nm=>addFile(n,nm)); });
  addKid(tp, mkNode("analyzer","내 서버 설정 해석기",{type:"topic",id:"analyzer"},"SCP·racadm 출력 붙여넣기 해석"));
  const ts = addKid(root, mkNode("tsr","내 서버 (TSR)",{type:"tsr",page:"overview"},"TSR zip을 넣으면 이 서버의 실제 값으로 점검"));
  [["overview","서버 개요·점검 결과"],["hw","하드웨어 상태"],["logs","로그 풀이"],["smart","디스크 수명 (SMART)"]].forEach(([id,t])=>addKid(ts, mkNode(id,t,{type:"tsr",page:id})));
  if (typeof TSR!=="undefined" && TSR && TSR.screens){
    const st = addKid(ts, mkNode("settings","이 서버의 실제 설정"));
    TSR.screens.forEach(s=>{ let p=st; s.path.forEach((seg,i)=>{ p=addKid(p, mkNode(slug(seg)||("p"+i), seg, i===s.path.length-1?{type:"tsr",page:s.id}:null)); }); });
  }
  const md = addKid(root, mkNode("models","서버 모델 (14G~17G)",null,"cd로 들어가면 그 모델이 선택됩니다"));
  [17,16,15,14].forEach(g=>{ const gd=addKid(md, mkNode(g+"g", `${g}G · ${g>=17?"iDRAC10":"iDRAC9"}`));
    Object.values(MODELS).filter(x=>x.gen===g).sort((a,b)=>a.m.localeCompare(b.m,"en",{numeric:true})).forEach(x=>addKid(gd, mkNode(x.m.toLowerCase(), `PowerEdge ${x.m} · ${x.cpu} · ${FAM_KO[x.fam]||x.fam}`, {type:"model", m:x.m}))); });
  if (typeof addSysFS==="function") addSysFS(root);
  FS = root; if (!CWD) CWD = root; else { const again = resolvePath(nodePath(CWD)); CWD = again || root; }
}
function allNodes(n=FS, out=[]){ n.kids.forEach(k=>{ out.push(k); allNodes(k,out); }); return out; }
const isDir = n => !n.file;
function resolvePath(p, from){
  let n = p.startsWith("/")||p.startsWith("~") ? FS : (from||CWD);
  for (const seg of p.replace(/^~/,"").split("/").filter(Boolean)){
    if (seg===".") continue;
    if (seg===".."){ n = n.parent||n; continue; }
    if (n.file) return null;
    const k = n.kids.find(x=>x.name===seg) || n.kids.find(x=>x.name.toLowerCase()===seg.toLowerCase()) || n.kids.find(x=>x.name.startsWith(seg.toLowerCase()) && n.kids.filter(y=>y.name.startsWith(seg.toLowerCase())).length===1);
    if (!k) return null; n = k;
  }
  return n;
}
function fuzzy(tokens, dirsOnly){
  const t = tokens.map(x=>x.toLowerCase()).filter(Boolean); if (!t.length) return [];
  return allNodes().filter(n=>!dirsOnly||!n.file).map(n=>{
    const full = (nodePath(n)+" "+n.title).toLowerCase(), last = (n.name+" "+n.title).toLowerCase();
    if (!t.every(w=>full.includes(w))) return null;
    let sc = t.filter(w=>last.includes(w)).length*10 - nodePath(n).split("/").length + (n.act?3:0);
    if (t.every(w=>last.includes(w))) sc += 20;
    return {n, sc};
  }).filter(Boolean).sort((a,b)=>b.sc-a.sc);
}
