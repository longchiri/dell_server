/* ---- 항목별 '이 서버에서는' 안내 (Dell 문서·실제 TSR로 확인된 것만) ---- */
const NA = (why)=>({na:true, why});
const GEN_NOTE = {
 "Sub NUMA Cluster": s=>s.cpu==="AMD"?NA("AMD 서버에는 없는 항목입니다. AMD는 NUMA Nodes Per Socket(NPS)으로 같은 역할을 합니다."):null,
 "Intel TXT": s=>s.cpu==="AMD"?NA("Intel 전용 기능이라 AMD 서버에는 없습니다."):null,
 "Memory Mapped I/O above 4GB": s=>s.cpu==="AMD"?NA("Dell 문서상 Intel 서버에만 있는 항목입니다. AMD는 MMIO Limit 등 별도 항목을 씁니다."):s.fam==="XE"?"GPU 서버는 반드시 Enabled (Dell 16G AI 워크로드 권장값).":null,
 "NUMA Nodes Per Socket (AMD)": s=>s.cpu!=="AMD"?NA("AMD 전용 항목입니다. Intel은 Sub NUMA Cluster를 씁니다."):null,
 "Determinism Slider (AMD)": s=>s.cpu!=="AMD"?NA("AMD 전용 항목입니다."):null,
 "Boot Mode": s=>s.gen>=17?"17G는 UEFI 전용입니다. BIOS(Legacy) 선택지가 없습니다.":"14G~16G는 UEFI와 BIOS(Legacy) 중 고를 수 있습니다. 신규 설치는 UEFI.",
 "System Profile": s=>s.gen>=17&&s.cpu==="AMD"?"17G AMD는 Performance Per Watt (OS)·Performance·Custom만 있고, 기본값은 Performance Per Watt (OS)입니다.":null,
 "PSU Redundancy Policy": s=>/^XE978[05]/.test(s.m)?"XE9780·XE9785: 3200W PSU 12개 · 6+6 완전 이중화 또는 A/B Grid Redundant 선택. PSU Redundant 상태에서 고장 PSU가 이중화 한도를 넘으면 GPU Power Brake가 걸려 GPU 클럭이 1/4로, 성능이 약 1/5로 떨어집니다 (Dell XE9780 매뉴얼·XE9785 Technical Guide).":/^XE774[05]/.test(s.m)?"XE7740·XE7745: PSU 8개를 CPU 구역(PSU 1~2, 1+1)과 GPU 구역(PSU 3~8, 3+3)으로 나눠 씁니다. 각 구역에 최소 1개가 있어야 대기 전원이 들어오고, 최대 성능·완전 이중화는 8개 모두 필요합니다. PSU Redundant만 GPU Power Brake를 지원하고, Not Redundant는 전력이 모자라면 서버가 꺼집니다 (Dell 설치·서비스 매뉴얼).":/^XE9680/.test(s.m)?"XE9680 계열: 2800W PSU 6개 · Not Redundant(5+1, 최대 성능) 또는 PSU Redundant(3+3, PSU 2개 이상 고장 시 성능 제한). A/B Grid Redundant는 iDRAC 전원 설정 화면에서 지원하지 않습니다 (Dell XE9680 Technical Guide).":s.fam==="C"?"C 시리즈는 섀시(C6400·C6600)의 전원을 여러 노드가 함께 씁니다. 섀시 기준으로 확인하세요.":s.fam==="MX"?"MX 블레이드는 전원을 MX7000 섀시(OME-Modular)에서 관리합니다.":null,
 "Power Cap": s=>/^XE9785/.test(s.m)?"XE9785는 사용자 Power Cap을 지원하지 않습니다 (Dell XE9785 Technical Guide).":/^XE9680/.test(s.m)?"Dell은 XE9680에서 iDRAC Power Cap 기능을 켜지 말 것을 권장합니다 (Dell XE9680 Technical Guide).":null,
 "Virtualization Technology": s=>s.fam==="XE"?"끄면 ACS(PCIe 접근 제어)도 같이 꺼집니다. 64코어 이상 CPU 2개 구성이나 Xeon Platinum 8592+ 등은 끌 수 없습니다 (XE9680 매뉴얼). GPU 서버는 Enabled 유지.":null,
 "x2APIC Mode": s=>s.fam==="XE"?"GPUDirect RDMA 최대 성능: BIOS에서 x2APIC를 켜고, OS에서 ACS를 끄라고 Dell XE9680 매뉴얼에 안내돼 있습니다.":null,
 "TLS Protocol": s=>s.idrac===10?"iDRAC10은 TLS 1.1을 지원하지 않습니다.":null,
 "Logical Processor": s=>s.fam==="XE"?"Dell 16G AI 워크로드 권장값: Enabled.":null
};
function genNote(n){ if (!SRV || !n) return null; const f = GEN_NOTE[n]; return f ? f(SRV) : null; }
function genNoteHtml(n){
  const x = genNote(n); if (!x) return "";
  const t = typeof x==="string" ? x : x.why;
  return `<div class="gennote${x.na?" na":""}"><b>${he(SRV.m)} (${SRV.gen}G ${SRV.cpu}) 기준</b> ${x.na?"<span class=\"chip c-b\">이 서버엔 없음</span> ":""}${t}</div>`;
}
