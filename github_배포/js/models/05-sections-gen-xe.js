/* ---- 새 장: 세대·모델별 차이 / XE GPU 서버 ---- */
const modelCell = (g,cpu)=> (MODEL_LIST[g][cpu]||"").split(" ").filter(Boolean).join(", ");
SECTIONS.splice(SECTIONS.findIndex(s=>s.id==="s-check")+1, 0, {
 id:"s-gen", grp:"시작하기", t:"세대(14G~17G)·모델별 차이", lead:"세대·CPU·제품군에 따라 달라지는 것.",
 intro:"같은 Dell 서버라도 <b>세대(14G~17G)</b>, <b>CPU 제조사(Intel·AMD)</b>, <b>제품군(R·T·C·MX·XE·XR)</b>에 따라 메뉴에 나오는 항목과 선택지가 다릅니다. 오른쪽 위 <b>「서버 모델」</b>에서 모델을 고르거나 TSR을 넣으면, 그 서버에 없는 항목은 흐리게 표시되고 모델별 주의점이 도움말에 나옵니다.",
 tables:[
  {t:"세대별 한눈에 보기", h:["구분","14G","15G","16G","17G"], rows:[
   ["CPU",GEN_INFO[14].cpu,GEN_INFO[15].cpu,GEN_INFO[16].cpu,GEN_INFO[17].cpu],
   ["메모리 / PCIe","DDR4 / Gen3","DDR4 / Gen4","DDR5 / Gen5","DDR5 / Gen5"],
   ["관리 컨트롤러","iDRAC9","iDRAC9","iDRAC9","<b>iDRAC10</b>"],
   ["RAID 카드(주력)",GEN_INFO[14].perc,GEN_INFO[15].perc,GEN_INFO[16].perc,GEN_INFO[17].perc],
   ["부팅용 M.2 (BOSS)","BOSS-S1","BOSS-S1·S2","BOSS-N1","BOSS-N1 DC-MHS"],
   ["부팅 방식","UEFI / BIOS","UEFI / BIOS","UEFI / BIOS","<b>UEFI 전용</b>"],
   ["모델명 규칙","R7<b>4</b>0 · AMD R7<b>4</b>15","R7<b>5</b>0 · AMD R7<b>5</b>15","R7<b>6</b>0 · AMD R7<b>6</b>15","R7<b>7</b>0 · AMD R7<b>7</b>15"]]},
  {t:"세대별 모델 목록 (Dell KB 000137343 기준, 컴퓨트 노드)", h:["세대","Intel","AMD / 기타"], rows:[
   ["17G (iDRAC10)",modelCell(17,"Intel"),modelCell(17,"AMD")+" / NVIDIA Grace: "+modelCell(17,"NVIDIA")],
   ["16G (iDRAC9)",modelCell(16,"Intel"),modelCell(16,"AMD")],
   ["15G (iDRAC9)",modelCell(15,"Intel"),modelCell(15,"AMD")],
   ["14G (iDRAC9)",modelCell(14,"Intel"),modelCell(14,"AMD")]]},
  {t:"Intel과 AMD에서 다른 항목", h:["역할","Intel 서버","AMD 서버"], rows:[
   ["CPU를 NUMA 여러 개로 나누기","Sub NUMA Cluster","NUMA Nodes Per Socket (NPS)"],
   ["성능 일관성","(해당 없음)","Determinism Slider"],
   ["대용량 PCIe 주소 공간","Memory Mapped I/O above 4GB · MMIO Base","MMIO Limit 등"],
   ["신뢰 실행 기술","Intel TXT","(해당 없음)"],
   ["System Profile 선택지","DAPC 포함 (모델에 따라 다름)","17G: Performance Per Watt (OS)·Performance·Custom"]]},
  {t:"제품군별 차이", h:["제품군","특징","설정할 때 다른 점"], rows:[
   ["R (랙)","일반 데이터센터 서버","이 문서 기본 기준"],
   ["T (타워)","사무실·지점용","항목 대부분 R과 같음. 저가 모델(T1x0 등)은 PERC·이중 전원이 없는 구성이 많음"],
   ["C (멀티노드)","C6400·C6600 섀시에 노드 여러 대","전원·팬을 섀시가 공유 → 전원 이중화는 섀시 기준으로 확인"],
   ["MX (블레이드)","MX7000 섀시","전원·냉각·네트워크 스위치를 OME-Modular에서 관리"],
   ["XE (가속기)","GPU 4~8개 탑재 AI·HPC 서버","전원(PSU 수·이중화 방식), MMIO, x2APIC·ACS, Power Cap 등이 다름 → 「XE 가속기(GPU) 서버」 장 참고"],
   ["XR (엣지)","공장·통신 현장용 견고형","좁은 공간·높은 온도 대응 모델, 일부는 iDRAC 대신 OS 에이전트로 관리 (XR4000w)"]]},
  {t:"iDRAC10(17G)에서 달라진 점", h:["항목","iDRAC9 (14G~16G)","iDRAC10 (17G)"], rows:[
   ["웹 메뉴 위치","위쪽 가로 메뉴","왼쪽 세로 메뉴 (경로 이름은 대부분 같음)"],
   ["고급 네트워크 설정","iDRAC Settings › Network","iDRAC Settings › Connectivity"],
   ["표 상세 보기","행 앞 + 버튼","오른쪽 옆 패널"],
   ["없어진 기능","—","Group Manager, WS-Man, TLS 1.1, vFlash"],
   ["BIOS 값 적용","Apply And Reboot / At Next Reboot → Job","같음 (Job Queue에서 진행 확인)"]]}],
 newbieExtra:`<div class="card"><h3>내 서버가 몇 세대인지 바로 아는 법</h3><ul>
  <li>모델명의 <b>두 번째 숫자</b>가 세대입니다. R6<b>5</b>0=15G, R7<b>6</b>0=16G, R6<b>7</b>0=17G.</li>
  <li>숫자가 4자리이고 끝이 5면 AMD입니다. R6<b>7</b>1<b>5</b> = 17G AMD CPU 1개, R7<b>6</b>2<b>5</b> = 16G AMD CPU 2개.</li>
  <li><b>XE·XR은 이 규칙이 맞지 않습니다.</b> XE9680은 16G, XE8545는 15G, XE9780은 17G입니다. 위 모델 목록에서 확인하세요.</li>
  <li>가장 확실한 방법: iDRAC 첫 화면(Dashboard) 또는 TSR의 <code>SystemGeneration</code> 값 (예: "17G Monolithic").</li></ul></div>`
});
SECTIONS.splice(SECTIONS.findIndex(s=>s.id==="s-power")+1, 0, {
 id:"s-xe", grp:"하드웨어", t:"XE 가속기(GPU) 서버 (XE9680 등)", lead:"GPU 서버에서 일반 서버와 다르게 봐야 할 설정.",
 intro:"XE 시리즈는 GPU를 4~8개 넣는 AI·HPC용 서버입니다. 전기를 일반 서버의 몇 배로 쓰고, GPU가 큰 메모리 주소 공간을 쓰기 때문에 <b>전원 이중화 방식</b>, <b>PCIe 주소 공간(MMIO)</b>, <b>GPU 간 직접 통신(GPUDirect)</b> 관련 설정이 일반 서버와 다릅니다. 아래 값은 Dell 공식 문서(XE9680 설치·서비스 매뉴얼·Technical Guide, 16G BIOS 튜닝 가이드)를 기준으로 했습니다.",
 tables:[
  {t:"XE 모델 (Dell KB 000137343)", h:["세대","모델","CPU","관리"], rows:[
   ["14G","XE2420, XE7420, XE7440","Intel","iDRAC9"],
   ["15G","XE8545","AMD","iDRAC9"],
   ["16G","XE8640, XE9640, XE9680, XE9680L","Intel","iDRAC9"],
   ["16G","XE9685L","AMD","iDRAC9"],
   ["17G","XE7740, XE9780","Intel","iDRAC10"],
   ["17G","XE7745, XE9785, XE9785L","AMD","iDRAC10"],
   ["17G","XE8712","NVIDIA Grace","iDRAC10"]]},
  {t:"XE9680 전원·냉각 (Dell XE9680 Technical Guide·매뉴얼)", h:["항목","내용","점검 포인트"], rows:[
   ["PSU","2800W Titanium 6개 (지역에 따라 3200W, Gaudi3 구성은 3000W)","제조사가 다른 PSU 섞어 쓰기 금지"],
   ["PSU 이중화","<b>Not Redundant (5+1)</b>: 최대 성능 / <b>PSU Redundant (3+3)</b>: PSU 2개 이상 고장 시 성능 제한","A/B Grid Redundant는 iDRAC 전원 설정 화면에서 지원 안 함"],
   ["전원 케이블","2800W PSU는 C22 입구 → <b>C21-C20 점퍼 케이블</b> 필요","일반 C19/C20 케이블은 꽂히지 않음"],
   ["Power Cap","Dell은 XE9680에서 iDRAC Power Cap을 켜지 말 것을 권장","Power Cap이 Enabled면 끄기 검토"],
   ["팬","N+1 이중화 (팬 1개 고장에도 동작)","팬 경고는 즉시 교체"],
   ["메모리","MI300X GPU 구성은 메모리 2TB 이상 필요 (1TB 미지원)","GPU 종류별 메모리 최소 용량 확인"]]},
  {t:"17G GPU 서버 전원 (Dell 설치·서비스 매뉴얼·Technical Guide)", h:["모델","PSU 구성","이중화","점검 포인트"], rows:[
   ["XE9780 (Intel)","3200W 12개 (AC 또는 240V DC), C19 케이블","6+6 완전 이중화 / A/B Grid Redundant","PSU Redundant에서 고장 PSU가 한도를 넘으면 GPU Power Brake: GPU 클럭 1/4, 성능 약 1/5"],
   ["XE9785 (AMD)","3200W Titanium 12개 (AC)","6+6 완전 이중화 / A/B Grid Redundant","사용자 Power Cap 미지원. GPU Power Brake 동작은 XE9780과 같음"],
   ["XE7740 (Intel) · XE7745 (AMD)","8개: CPU 구역(PSU 1~2) + GPU 구역(PSU 3~8). 3200W·2400W(C19), 3200W 277V AC·HVDC","CPU 구역 1+1, GPU 구역 3+3","구역마다 최소 1개 있어야 대기 전원 들어옴. GPU 구역에 PSU가 없으면 켜지지 않고 대기. 켜진 상태에서 CPU 구역 PSU를 모두 빼면 즉시 꺼짐"],
   ["XE7740·XE7745 이중화 정책","—","Not Redundant / PSU Redundant","Not Redundant: GPU Power Brake 없음, 전력 부족 시 서버 꺼짐. PSU Redundant: iDRAC가 필요 전력을 계산해 Power Brake 적용"],
   ["공통","—","—","제조사가 다른 PSU 섞어 쓰기 금지. GPU 수·종류별 지원 PSU 조합은 매뉴얼의 PSU-GPU Configuration Matrix 확인"],
   ["XE9785L · XE8712","—","—","이 문서에서는 Dell 자료를 아직 확인하지 못했습니다. 해당 모델 매뉴얼을 확인하세요"]]},
  {t:"GPU 서버 BIOS 점검표", h:["설정","Dell 문서 값","이유·주의"], rows:[
   ["Memory Mapped I/O above 4GB (Intel)","Enabled","GPU의 큰 메모리를 주소에 올리기 위해 필수"],
   ["MMIO Base (Intel)","기본값(56TB) 유지","Dell: 알려진 문제 해결 목적이 아니면 바꾸지 말 것"],
   ["Virtualization Technology","Enabled","끄면 ACS도 꺼짐. 일부 CPU(64코어 이상 2개, 8592+)는 끌 수 없음"],
   ["x2APIC Mode","GPUDirect RDMA를 쓰면 Enabled","XE9680 매뉴얼: x2APIC 켜고 OS에서 ACS 끄기. (16G 튜닝 가이드 AI 표는 Disabled로 적혀 있어, GPUDirect RDMA 사용 여부로 판단)"],
   ["Sub NUMA Cluster (Intel)","Disabled","기본값이자 AI 권장값"],
   ["Logical Processor","Enabled","기본값이자 AI 권장값"],
   ["Kernel DMA Protection","Disabled","기본값이자 AI 권장값"],
   ["IOMMU Support (AMD)","Enabled","AMD 튜닝 표 기본값"],
   ["Workload Profile","필요 시 사용","한 번 적용하는 방식. Not Configured로 되돌려도 원래 값으로 돌아가지 않음 → Reset to Defaults 사용"]]}],
 newbieExtra:`<div class="card"><h3>신입 엔지니어님께 — GPU 서버에서 특히 조심할 것</h3><ul>
  <li><b>전원 케이블부터 확인</b>: XE9680의 2800W PSU는 일반 서버 케이블(C19/C20)이 맞지 않습니다. 설치 전에 C21-C20 케이블이 준비됐는지 봅니다.</li>
  <li><b>PSU 이중화 이름이 다릅니다</b>: 일반 서버의 "Grid Redundant"가 아니라 5+1 또는 3+3입니다. 3+3은 PSU 2개 이상 고장 나면 GPU 성능이 떨어집니다.</li>
  <li><b>Power Cap(전력 제한)은 켜지 않습니다</b>: Dell이 XE9680에서 쓰지 말라고 안내하고, XE9785는 아예 지원하지 않습니다.</li>\n  <li><b>17G GPU 서버는 PSU가 12개(XE9780·XE9785) 또는 구역별 8개(XE7740·XE7745)입니다</b>: 이중화 한도를 넘게 PSU가 고장 나면 GPU 성능이 크게 떨어지는 Power Brake가 걸립니다. PSU 경고는 바로 처리하세요.</li>
  <li><b>GPU가 OS에서 안 보이면</b>: BIOS의 Memory Mapped I/O above 4GB가 Enabled인지 먼저 확인합니다.</li></ul></div>`
});
