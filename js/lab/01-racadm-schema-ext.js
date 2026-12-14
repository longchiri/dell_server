/* ===================== 터미널 실습: 가상 iDRAC racadm · 리눅스 필터 명령 · 단계별 미션 ===================== */

/* ---- 1. racadm 속성 스키마 보강: 예시 TSR(17G AMD)에 없는 14~16G·Intel·LC 속성 ---- */
(function(){
  const optsOf=(grp,a)=>{ const full=grp.includes(".")?grp+"#"+a:null;
    const it=ITEMS.find(x=>(x.k||"").split(",").some(k=>k===a||k===full)); if(!it) return [];
    const s=new Set(); (it.o||[]).forEach(o=>String(o[2]||"").split(/\s*[\/|,]\s*/).forEach(v=>{ v=v.trim(); if(v && /^[A-Za-z0-9 .\-]+$/.test(v)) s.add(v); })); return [...s]; };
  const add=(fq,grp,attrs,type)=>{ const g=(RACSCHEMA[fq]=RACSCHEMA[fq]||{}); const arr=(g[grp]=g[grp]||[]);
    attrs.forEach(a=>{ if(arr.some(r=>r[0]===a)) return; if(type==="S"){ arr.push([a,"S",0]); return; } const o=optsOf(grp,a); arr.push(o.length?[a,"E",0,o,null]:[a,"S",0]); }); };
  add("BIOS","ProcSettings",["ProcConfigTdp","ProcHwPrefetcher","ProcAdjCacheLine","DcuStreamerPrefetcher","DcuIpPrefetcher","ProcExecuteDisable"]);
  add("BIOS","SysProfileSettings",["CpuInterconnectBusLinkPower"]);
  add("BIOS","SysSecurity",["IntelTxt"]);
  add("BIOS","SataSettings",["EmbSata"]);
  add("BIOS","IntegratedDevices",["IntegratedRaid","MmioAbove4Gb"]);
  add("BIOS","SerialCommSettings",["RedirAfterBoot"]);
  add("iDRAC","IPv4Static.1",["Address","Netmask","Gateway","DNS1","DNS2"],"S");
  add("iDRAC","NIC.1",["DNSRacName"],"S"); add("iDRAC","NIC.1",["Failover"]);
  add("iDRAC","VirtualConsole.1",["PluginType"]);
  add("LifecycleController","LCAttributes.1",["LifecycleControllerState","AutoUpdate","PartFirmwareUpdate","PartConfigurationUpdate"]);
  add("System","ThermalSettings.1",["ThirdPartyPCIFanResponse"]);
  add("System","ServerPwr.1",["PSU3GridMapping","PSU4GridMapping"]);
})();
const FQDD={BIOS:"BIOS.Setup.1-1", iDRAC:"iDRAC.Embedded.1", System:"System.Embedded.1", LifecycleController:"LifecycleController.Embedded.1"};
var RIDX=null;
function racIndex(){
  if (RIDX) return RIDX;
  const groups={};
  Object.entries(RACSCHEMA).forEach(([fq,gs])=>Object.entries(gs).forEach(([gid,recs])=>{
    const m=gid.match(/^(.*?)(?:\.(\d+))?$/), base=m[1], idx=m[2]||"";
    const key=(fq+"."+base).toLowerCase(); const g=groups[key]||(groups[key]={fq, base, insts:{}}); g.insts[idx]=recs; }));
  Object.values(groups).forEach(g=>{ g.idxs=Object.keys(g.insts).sort((a,b)=>a-b); g.multi=g.idxs.length>1; });
  return RIDX={groups};
}
function gObj(g, idx){ return g.fq+"."+g.base+(g.multi?"."+idx:""); }
function keyLine(g, idx){ return `[Key=${FQDD[g.fq]}#${g.base}${idx?"."+idx:""}]`; }
function racParse(obj){
  const t=String(obj||"").split(".").filter(x=>x!==""); const I=racIndex();
  const fq=Object.keys(RACSCHEMA).find(f=>f.toLowerCase()===(t[0]||"").toLowerCase()); if(!fq) return {err:"fq"};
  if (t.length===1) return {fq};
  const g=I.groups[(fq+"."+t[1]).toLowerCase()]; if(!g) return {err:"grp", fq};
  let i=2, idx=g.idxs[0];
  if (t[2]!==undefined && /^\d+$/.test(t[2])){ if(!g.insts[t[2]]) return {err:"idx", fq, g}; idx=t[2]; i=3; }
  else if (g.multi){ if (t.length===2) return {fq, g, list:true}; return {err:"needidx", fq, g}; }
  const recs=g.insts[idx];
  if (t.length===i) return {fq, g, idx, recs};
  const an=t.slice(i).join("."), rec=recs.find(r=>r[0].toLowerCase()===an.toLowerCase());
  if (!rec) return {err:"attr", fq, g, idx};
  return {fq, g, idx, recs, rec};
}
function simKey(P, attr){ return `${P.fq}.${P.g.base}${P.idx?"."+P.idx:""}.${attr||P.rec[0]}`; }
function objName(P, attr){ return gObj(P.g,P.idx)+"."+(attr||P.rec[0]); }
