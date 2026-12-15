/* ---- 2. 가상 서버 상태 ---- */
var SIM=(()=>{ try{ return JSON.parse(sessionStorage.getItem("dellSim"))||null; }catch(e){ return null; } })() || {set:{}, pend:{}, jobs:[], power:"ON", lc:[], selClr:false, seq:0};
function simSave(){ try{ sessionStorage.setItem("dellSim", JSON.stringify(SIM)); }catch(e){} }
const SIMEX={ "iDRAC.IPv4.1.Address":"192.168.0.120","iDRAC.IPv4.1.Netmask":"255.255.255.0","iDRAC.IPv4.1.Gateway":"192.168.0.1","iDRAC.IPv4.1.DNS1":"0.0.0.0","iDRAC.IPv4.1.DNS2":"0.0.0.0",
  "iDRAC.IPv4.1.DHCPEnable":"Disabled","iDRAC.IPv4Static.1.Address":"192.168.0.120","iDRAC.IPv4Static.1.Netmask":"255.255.255.0","iDRAC.IPv4Static.1.Gateway":"192.168.0.1",
  "iDRAC.Users.2.UserName":"root","iDRAC.Users.2.Enable":"Enabled","iDRAC.Users.2.IpmiLanPrivilege":"Administrator","iDRAC.Users.2.Privilege":"511",
  "iDRAC.NIC.1.DNSRacName":"idrac-SVCTAG1","iDRAC.Time.1.Timezone":"UTC","iDRAC.NIC.1.Enable":"Enabled","BIOS.BootSettings.BootMode":"Uefi" };
function tsrVal(P){
  if (typeof TSR==="undefined" || !TSR || !TSR.attrs) return null;
  const ctx=FQDD[P.fq], a=P.rec[0];
  const x = P.fq==="BIOS" ? TSR.attrs.find(t=>t.ctx===ctx && t.name===a && (!t.gid||t.gid===P.g.base))
                         : TSR.attrs.find(t=>t.ctx===ctx && t.key===`${P.g.base}.${P.idx}#${a}`);
  return x ? x.v : null;
}
function racVal(P){
  const k=simKey(P);
  if (k in SIM.set) return SIM.set[k];
  if (k==="iDRAC.IPv4.1.Address" && racGet("iDRAC.IPv4.DHCPEnable")==="Disabled" && ("iDRAC.IPv4Static.1.Address" in SIM.set)) return SIM.set["iDRAC.IPv4Static.1.Address"];
  const tv=tsrVal(P); if (tv!=null) return tv;
  if (k in SIMEX) return SIMEX[k];
  const r=P.rec; if (r[1]==="E") return r[4]||(r[3]||[])[0]||""; if (r[1]==="I") return r[4]||((r[3]||[])[0])||"0"; return "";
}
function racGet(o){ const P=racParse(o); return P&&P.rec?racVal(P):""; }
function racLine(P, rec){ const Q={...P, rec}; const pw=rec[1]==="P"||/Password$/.test(rec[0]); const k=simKey(Q);
  return `${rec[2]?"#":""}${rec[0]}=${pw?"******":racVal(Q)}${(k in SIM.pend)?` (Pending Value=${SIM.pend[k]})`:""}`; }
function racNA(P){
  if (!SRV || !P.rec) return null; const a=P.rec[0], full=`${P.g.base}.${P.idx}#${a}`;
  const it=ITEMS.find(x=>(x.k||"").split(",").some(k=>k===a&&P.fq==="BIOS"||k===full)); if(!it) return null;
  const g=genNote(it.n); return g&&g.na?{it, why:g.why}:null;
}
function racObjsOf(it){
  const out=[], I=racIndex();
  (it.k||"").split(",").forEach(k=>{
    let P=null;
    if (k.includes("#")){ const [gid,a]=k.split("#"), m=gid.match(/^(.*?)(?:\.(\d+))?$/);
      for (const fq of ["iDRAC","System","LifecycleController"]){ const g=I.groups[(fq+"."+m[1]).toLowerCase()]; if(g && g.insts[m[2]||""]){ const rec=g.insts[m[2]||""].find(r=>r[0]===k.split("#")[1]); if(rec){ P={fq,g,idx:m[2]||"",rec}; break; } } } }
    else for (const g of Object.values(I.groups)){ if (g.fq==="iDRAC") continue; const recs=g.insts[g.idxs[0]]; const rec=recs.find(r=>r[0]===k); if(rec){ P={fq:g.fq,g,idx:g.idxs[0],rec}; break; } }
    if (P) out.push({obj:objName(P), fq:P.fq, ro:!!P.rec[2], P});
  });
  return out;
}

/* ---- 3. 작업(job) 진행 ---- */
function nowStr(){ const d=new Date(), p=n=>String(n).padStart(2,"0"); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; }
function newJid(){ SIM.seq=(SIM.seq||0)+1; return String(Date.now()).slice(-10)+String(SIM.seq%100).padStart(2,"0"); }
function lcAdd(id, cat, sev, msg){ SIM.lc.unshift({seq:String(1000+SIM.lc.length), id, cat, sev, msg, time:nowStr()}); }
function simReboot(){ const t=Date.now(); SIM.jobs.forEach(j=>{ if(j.status==="Scheduled" && j.kind==="bios"){ j.runAt=t+1500; } }); }
function simTick(){
  const t=Date.now(); let fin=[];
  SIM.jobs.forEach(j=>{
    if (j.kind==="reboot" && j.status!=="Completed" && t>=j.doneAt){ j.status="Completed"; j.msg="Reboot is complete."; j.pct=100; }
    if (j.kind!=="bios" || j.status==="Completed" || !j.runAt) return;
    const el=t-j.runAt;
    if (el<0) return;
    if (el<6000){ j.status="Running"; j.msg="Task successfully scheduled. 재부팅 중 BIOS 설정 적용"; j.pct=Math.min(95, Math.round(el/60)); j.start=j.start||nowStr(); return; }
    j.status="Completed"; j.pct=100; j.msg="PR19: Job completed successfully."; j.end=nowStr();
    Object.entries(j.changes).forEach(([k,v])=>{ SIM.set[k]=v; delete SIM.pend[k]; });
    lcAdd("-","Configuration","Informational",`(연습) ${j.id} BIOS 설정 작업 완료: ${Object.keys(j.changes).map(k=>k.split(".").pop()).join(", ")}`); fin.push(j);
  });
  if (fin.length) simSave();
  return fin;
}
setInterval(()=>{ const f=simTick(); if (f.length && typeof VIEW!=="undefined" && VIEW==="cli" && document.getElementById("termOut")){
  tprint(`<span class="tnote"># [가상 서버] 재부팅이 끝나 ${f.map(j=>j.id).join(", ")} 작업이 Completed 되었습니다. racadm jobqueue view 로 확인해 보세요.</span>`); scrollEnd(); } }, 1000);
