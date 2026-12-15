/* ===================== TSR 파싱 ===================== */
var TSR = null, TPAGE = "overview", TSEL = null, TFILT = {diff:false, known:false, ro:false}, TLOG = {all:false, q:""};
function cimInstances(text){
  const doc = new DOMParser().parseFromString(text,"application/xml");
  const out=[];
  for (const inst of doc.getElementsByTagName("INSTANCE")){
    const d={cls:inst.getAttribute("CLASSNAME")};
    for (const pr of inst.children){
      const n=pr.getAttribute("NAME");
      if (pr.tagName==="PROPERTY"){ const v=pr.getElementsByTagName("VALUE")[0]; d[n]=v?v.textContent:null; }
      else if (pr.tagName==="PROPERTY.ARRAY"){ d[n]=[...pr.getElementsByTagName("VALUE")].map(v=>v.textContent); }
    }
    out.push(d);
  }
  return out;
}
function toAttr(d, idx){
  const iid=d.InstanceID||""; let ctx=d.FQDD||"", key=d.AttributeName||"";
  if (iid.includes("#")){ const i=iid.indexOf("#"); ctx=iid.slice(0,i); key=iid.slice(i+1); }
  else if (iid.includes(":")){ ctx=iid.slice(0,iid.lastIndexOf(":")); key=iid.slice(iid.lastIndexOf(":")+1); }
  const cur=(d.CurrentValue||[]).filter(x=>x!=null);
  const def=d.DefaultValue==null?null:(Array.isArray(d.DefaultValue)?d.DefaultValue.filter(x=>x!=null&&x!==""):[d.DefaultValue]);
  const gid = key.includes("#") ? key.split("#")[0] : (d.GroupID||"");
  const a = {pw:d.PasswordState, i:idx, cls:d.cls||"", ctx, key, gid, base:gid.split(".")[0], gname:d.GroupDisplayName||"", name:d.AttributeName||key, disp:d.AttributeDisplayName||"",
    cur, v:cur.join(", "), pend:(d.PendingValue||[]).filter(x=>x!=null&&x!==""), poss:d.PossibleValues||null, possD:d.PossibleValuesDescription||null,
    ro:/^true$/i.test(d.IsReadOnly||""), def, order:+(d.DisplayOrder||9999)};
  a.diff = !a.ro && def && def.length>0 && cur.join("|")!==def.join("|") && a.v!=="******";
  return a;
}
function parseLC(text){
  const doc=new DOMParser().parseFromString(text,"application/xml");
  return [...doc.getElementsByTagName("Event")].map(e=>({seq:e.getAttribute("Sequence"),time:e.getAttribute("Timestamp")||"",sev:e.getAttribute("Severity")||"",cat:e.getAttribute("Category")||"",agent:e.getAttribute("AgentID")||"",
    id:(e.getElementsByTagName("MessageID")[0]||{}).textContent||"",msg:(e.getElementsByTagName("Message")[0]||{}).textContent||"",fqdd:(e.getElementsByTagName("FQDD")[0]||{}).textContent||""}));
}
function parseSEL(text){
  return text.split(/^-{10,}\s*$/m).map(b=>{ const g=k=>{const m=b.match(new RegExp("^"+k+":\\s*(.*)$","m")); return m?m[1].trim():"";}; return {rec:g("Record"),time:g("Date/Time"),src:g("Source"),sev:g("Severity"),msg:g("Description")}; }).filter(x=>x.msg);
}
async function loadTsrZip(file){
  let z = readZip(new Uint8Array(await file.arrayBuffer()));
  if (!Object.keys(z).some(n=>n.startsWith("tsr/"))){
    const inner=Object.keys(z).find(n=>/\.zip$/i.test(n));
    if (!inner) throw new Error("TSR 구조(tsr/ 폴더)를 찾지 못했습니다.");
    z = readZip(await zipGet(z,inner));
  }
  const names=Object.keys(z), find=re=>names.find(n=>re.test(n)), findAll=re=>names.filter(n=>re.test(n));
  const txt = async n => n ? dec(await zipGet(z,n)) : null;
  const T = {file:file.name, meta:null, attrs:[], view:[], lc:[], sel:[], smart:null, missing:[]};
  try{ T.meta = JSON.parse(await txt(find(/tsr\/metadata\.json$/))||"null"); }catch(e){}
  const at = await txt(find(/sysinfo_CIM_BIOSAttribute\.xml$/));
  if (at) T.attrs = cimInstances(at).map(toAttr); else T.missing.push("설정값(sysinfo_CIM_BIOSAttribute.xml)");
  const vw = await txt(find(/sysinfo_DCIM_View\.xml$/));
  if (vw) T.view = cimInstances(vw).filter(d=>!/BIOSCertView|PCIDeviceView/.test(d.cls)); else T.missing.push("하드웨어 상태(sysinfo_DCIM_View.xml)");
  const seen=new Set(), push=e=>{ const k=e.seq+"|"+e.time+"|"+e.id; if(!seen.has(k)){seen.add(k); T.lc.push(e);} };
  const cur = await txt(find(/lcfiles\/curr_lclog\.xml$/)); if (cur) parseLC(cur).forEach(push);
  for (const gz of findAll(/lcfiles\/lclog_\d+\.xml\.gz$/)){ try{ parseLC(dec(await streamConv(await zipGet(z,gz),"gzip"))).forEach(push); }catch(e){} }
  if (!T.lc.length) T.missing.push("Lifecycle 로그");
  T.lc.sort((a,b)=>b.time.localeCompare(a.time));
  const sel = await txt(find(/CurrentMBSEL\.txt$/)); if (sel) T.sel = parseSEL(sel);
  try{ const sm = await txt(find(/storagelog\/SmartLogs\.json$/)); if (sm) T.smart = JSON.parse(sm); }catch(e){}
  return T;
}
function attrsOnlyTsr(name, text){ return {file:name, meta:null, attrs:cimInstances(text).map(toAttr), view:[], lc:[], sel:[], smart:null, missing:["하드웨어 상태","로그","SMART"]}; }

/* 해석기와 연결 */
function analyzePairs(pairs){
  const hits=[], unknown=[]; VALS={};
  pairs.forEach(p=>{ const it=keyMatch(p.ctx,p.k); if(it){ const o=valueMatch(it,p.v); const h={...p,it,o}; hits.push(h); (VALS[it.n]=VALS[it.n]||[]).push(h); } else unknown.push({...p,cat:category(p.ctx,p.k)}); });
  adjustGrades(hits);
  lastResult={pairs,hits,unknown};
  renderResult(lastResult);
  if (VIEW==="screen") renderScreen();
  if (VIEW==="topic") renderTopic();
  buildNav();
}
function gOf(h){ return h.o ? (h.o[3]||"") : ""; }
function adjustGrades(hits){
  const neutral=(h,note)=>{ h.o=[...(h.o||[h.v||"(빈 값)",h.v,"",""])]; h.o[3]=""; h.note=note; };
  hits.forEach(h=>{
    if (/^(Write Policy|Read Policy|Disk Cache Policy)$/.test(h.it.n) && /BOSS/i.test(h.ctx)) neutral(h,"BOSS(부팅 전용 M.2 카드)는 캐시가 없어 이 값이 정상입니다.");
    if (h._a && /Password/.test(h._a.cls)) neutral(h,"TSR에는 비밀번호 설정 여부가 숫자 상태값으로만 남아 이 문서에서는 판정하지 않습니다. F2 → System BIOS → System Security 화면에서 직접 확인하세요.");
  });
  const alertOn=(VALS["Alert (Email / SNMP Trap / Syslog)"]||[]).filter(h=>/enabled/i.test(h.v));
  const anyDest=(VALS["알림 수신처 (Email / SNMP Trap)"]||[]).some(h=>/enabled/i.test(h.v)) || (VALS["Remote Syslog"]||[]).some(h=>/enabled/i.test(h.v));
  if (alertOn.length && (VALS["알림 수신처 (Email / SNMP Trap)"]||[]).length && !anyDest){
    alertOn.forEach(h=>{ h.o=[...h.o]; h.o[3]="a"; h.note="알림 기능은 켜져 있지만 받을 곳(메일·SNMP Trap·Syslog)이 하나도 켜져 있지 않습니다. 장애가 나도 아무에게도 전달되지 않는 상태입니다."; });
  }
  const agentOff = (VALS["SNMP Agent"]||[]).some(h=>/disabled/i.test(h.v));
  hits.forEach(h=>{
    if (h.it.n==="SNMP Community" && gOf(h)==="r" && agentOff){ h.o=[...h.o]; h.o[3]="a"; h.note="SNMP 에이전트가 꺼져 있어 당장은 쓰이지 않지만, 켜는 순간 노출되므로 미리 바꿔 두세요."; }
  });
  const grid = (VALS["PSU Grid Mapping"]||[]).map(h=>h.v.toUpperCase()).filter(Boolean);
  const pol = (VALS["PSU Redundancy Policy"]||[])[0];
  if (pol && /grid/i.test(pol.v) && grid.length>=2 && new Set(grid).size===1){
    (VALS["PSU Grid Mapping"]||[]).forEach(h=>{ h.o=[...(h.o||["",h.v,"",""])]; h.o[3]="a"; h.note="이중화 정책은 A/B Grid Redundant인데 PSU가 모두 같은 계통("+grid[0]+")으로 기록돼 있습니다. 실제 케이블이 A·B 전원에 나눠 꽂혀 있는지 확인하세요."; });
  }
}
function tsrAnalyze(){
  const pairs = TSR.attrs.map(a=>({ctx:a.ctx,k:a.key,v:a.v,_a:a}));
  analyzePairs(pairs);
  TSR.attrs.forEach(a=>a.hit=null);
  lastResult.hits.forEach(h=>{ if(h._a) h._a.hit=h; });
  TSR.descHits=[];
  TSR.attrs.forEach(a=>{ a.desc = a.hit ? null : descOf(a); const g=a.desc&&!a.ro?descGrade(a):null; a.dg=g;
    if (g==="a"||g==="r") TSR.descHits.push({it:{n:a.desc.n,p:a.desc.r?"권장: "+a.desc.r:""},_a:a,k:a.key,v:a.v,o:[a.v,a.desc.m,"",g],note:a.desc.w||null}); });
  buildTsrScreens();
}
