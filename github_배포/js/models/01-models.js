/* ===================== 세대(14G~17G)·모델별 지원 (XE·XR·C·MX 포함) =====================
 모델 목록 출처: Dell KB 000137343 "PowerEdge: Servers by generation" (컴퓨트 노드만)
*/
const MODEL_LIST = {
 14:{Intel:"C4140 C6420 FC640 M640 MX740c MX840c R240 R440 R540 R640 R740 R740xd R740xd2 R840 R940 R940xa T140 T340 T440 T640 XE2420 XE7420 XE7440 XR2",AMD:"R6415 R7415 R7425"},
 15:{Intel:"C6520 MX750c R250 R350 R450 R550 R650 R650xs R750 R750xa R750xs T150 T350 T550 XR11 XR12 XR4510c XR4520c",AMD:"C6525 R6515 R6525 R7515 R7525 XE8545"},
 16:{Intel:"C6620 HS5610 HS5620 MX760c R260 R360 R660 R660xs R760 R760xa R760xd2 R760xs R860 R960 T160 T360 T560 XE8640 XE9640 XE9680 XE9680L XR5610 XR7620 XR8610t XR8620t",AMD:"C6615 R6615 R6625 R7615 R7625 XE9685L"},
 17:{Intel:"R470 R570 R670 R770 R770AP XE7740 XE9780 XR8720t",AMD:"M7725 R6715 R6725 R7715 R7725 R7725xd XE7745 XE9785 XE9785L",NVIDIA:"XE8712"}
};
const MODELS = {};
Object.entries(MODEL_LIST).forEach(([g,byCpu])=>Object.entries(byCpu).forEach(([cpu,list])=>list.split(" ").forEach(m=>{
  const fam = /^XE/.test(m)?"XE":/^XR/.test(m)?"XR":/^(MX|M\d|FC)/.test(m)?"MX":/^C\d/.test(m)?"C":/^HS/.test(m)?"HS":/^T/.test(m)?"T":"R";
  MODELS[m.toUpperCase()] = {m, gen:+g, cpu, fam, idrac:+g>=17?10:9};
})));
const GEN_INFO = {
 14:{cpu:"Intel Xeon Scalable 1·2세대 / AMD EPYC 7001",mem:"DDR4",pcie:"Gen3",perc:"PERC 9·10 (H330·H730P·H740P·H840 등)",boss:"BOSS-S1",boot:"UEFI / BIOS(Legacy)"},
 15:{cpu:"Intel Xeon Scalable 3세대 / AMD EPYC 7002·7003",mem:"DDR4",pcie:"Gen4",perc:"PERC 10·11 (H345·H745·H755·H755N 등)",boss:"BOSS-S1·S2",boot:"UEFI / BIOS(Legacy)"},
 16:{cpu:"Intel Xeon Scalable 4·5세대 / AMD EPYC 9004·8004",mem:"DDR5",pcie:"Gen5",perc:"PERC 11·12 (H355·H755·H965i·H965e 등)",boss:"BOSS-N1",boot:"UEFI / BIOS(Legacy)"},
 17:{cpu:"Intel Xeon 6 / AMD EPYC 9005",mem:"DDR5",pcie:"Gen5",perc:"PERC 12·13 (H365i·H965i·H975i)",boss:"BOSS-N1 DC-MHS",boot:"UEFI 전용"}
};
const FAM_INFO = {
 R:"랙 서버 (일반 데이터센터용)", T:"타워 서버 (사무실·지점용)", C:"고밀도 멀티노드 (섀시 하나에 노드 여러 대)", MX:"모듈형 블레이드 (MX7000 섀시 + OpenManage Enterprise-Modular)",
 XE:"가속기(GPU) 서버", XR:"엣지·견고형 서버 (공장·통신 현장용)", HS:"클라우드 사업자용 랙 서버"
};
var SRV = null;          // {m, gen, cpu, fam, idrac, src}
function srvLookup(name){
  if (!name) return null;
  const k = String(name).replace(/^\s*(Dell\s+)?PowerEdge\s+/i,"").trim().split(/\s+/)[0].toUpperCase();
  return MODELS[k] || null;
}
function setSrv(m, src){
  const x = typeof m==="string" ? srvLookup(m) : m;
  SRV = x ? {...x, src:src||"select"} : null;
  try{ if (src!=="tsr" && src!=="scp") localStorage.setItem("dellSrv", SRV?SRV.m:""); }catch(e){}
  ROOTS.web.t = !SRV ? "iDRAC 웹 화면 (iDRAC9·10)" : SRV.idrac===10 ? "iDRAC10 웹 화면" : "iDRAC9 웹 화면";
  srvShow();
  refreshAll();
}
function refreshAll(){
  if (typeof VIEW==="undefined") return;
  if (VIEW==="screen") renderScreen();
  renderTopic();
  if (VIEW==="tsr" && typeof renderTsr==="function") renderTsr();
  buildNav();
}
function srvLabel(s){ return `PowerEdge ${s.m} · ${s.gen}G · ${s.cpu} · ${s.idrac?"iDRAC"+s.idrac:""}`; }
