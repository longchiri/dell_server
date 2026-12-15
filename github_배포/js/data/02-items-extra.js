/* ===== 보강 항목 (SCP에 자주 나오는 속성) ===== */
function findItem(n){ for(const s of SECTIONS) for(const it of (s.items||[])) if(it.n===n) return it; return null; }
function patchItem(n,f){ const it=findItem(n); if(it) f(it); }
function addItems(id,arr){ SECTIONS.find(s=>s.id===id).items.push(...arr); }
const ED=(gE,gD,dE,dD)=>[["Enabled",dE||"사용","Enabled",gE],["Disabled",dD||"사용 안 함","Disabled",gD]];
const INFO=d=>[["설정값",d||"환경에 맞는 값인지 확인","*"]];

patchItem("User Privilege",it=>{ it.k="Users.1#Privilege,Privilege"; it.o=[
  ["Administrator (511 / 0x1ff)","모든 권한","511,0x1ff,0x000001ff,administrator"],
  ["Operator (499 / 0x1f3)","운영 작업 권한","499,0x1f3,0x000001f3,operator"],
  ["Read Only (1 / 0x1)","조회만","1,0x1,0x00000001,readonly,read only","g"],
  ["No Access (0)","로그인 불가","0,0x0,0x00000000"],
  ["사용자 정의 값","권한 조합(비트 합)","*"]];
  it.e+=" 설정 파일에서는 숫자로 나옵니다. 511=Administrator, 499=Operator, 1=Read Only 입니다."; });
patchItem("Hot Spare",it=>{ it.k+=",RAIDHotSpareStatus"; it.o[2][2]="No,None"; });
patchItem("Patrol Read",it=>{ it.k+=",RAIDprMode"; it.o[0][2]="Auto,Automatic"; });
patchItem("Rebuild Rate",it=>{ it.k+=",RAIDrebuildRate"; });
patchItem("Read Policy",it=>{ it.k+=",RAIDdefaultReadPolicy"; it.o.push(["Adaptive Read Ahead","순차 읽기가 감지될 때만 미리 읽기","AdaptiveReadAhead"]); });
patchItem("Write Policy",it=>{ it.k+=",RAIDdefaultWritePolicy"; it.o[2][2]+=",WriteBackForce"; });
patchItem("Stripe Element Size",it=>{ it.o=[
  ["64KB","작은 단위 I/O에 유리 (SCP 값 128)","64KB,128"],["128KB","(SCP 값 256)","128KB,256"],
  ["256KB","범용 (SCP 값 512)","256KB,512"],["512KB","큰 순차 I/O (SCP 값 1024)","512KB,1024"],["1MB","큰 순차 I/O (SCP 값 2048)","1MB,2048"]];
  it.e+=" 설정 파일(SCP)에서는 512바이트 섹터 개수로 표시됩니다. 예: 128 = 64KB, 512 = 256KB."; });
patchItem("Foreign Configuration",it=>{ it.k="RAIDforeignConfig"; it.o=[["Ignore","외부 설정 무시 (아무것도 안 함)","Ignore","g"],["Import","다른 서버의 RAID 설정 가져오기","Import","a"],["Clear","외부 설정 삭제","Clear","r"]]; });
patchItem("PSU Redundancy Policy",it=>{ it.k="ServerPwr.1#PSRedPolicy,PSRedPolicy,RedundancyPolicy"; });
patchItem("Hot Spare PSU",it=>{ it.k="ServerPwr.1#PSRapidOn,HotSpare.1#Enable"; });
patchItem("Thermal Profile",it=>{ it.k="ThermalSettings.1#ThermalProfile,ThermalProfile"; it.o[0][2]+=",Default Thermal Profile Settings"; });
patchItem("Fan Speed Offset",it=>{ it.k="ThermalSettings.1#FanSpeedOffset,FanSpeedOffset"; it.o[1][2]+=",Low Fan Speed,Medium Fan Speed,High Fan Speed,Max Fan Speed"; });
patchItem("Alert (Email / SNMP Trap / Syslog)",it=>{ it.k="IPMILan.1#AlertEnable,EmailAlert.1#Enable,SNMPAlert.1#State,AlertEnable"; });
patchItem("SNMP Agent",it=>{ it.k="SNMP.1#AgentEnable,AgentEnable"; });

addItems("s-profile",[
 {n:"Configurable TDP",k:"ProcConfigTdp",o:[["Nominal","CPU 기본 전력 한도","Nominal","g"],["Level 1 / Level 2","낮은 전력 한도","Level1,Level2","a"]],
  m:"CPU 설계 전력(TDP) 단계",r:"Nominal",e:"CPU가 쓸 수 있는 최대 전력 단계입니다. 낮추면 열과 전기는 줄지만 성능도 같이 줄어요.",p:"특별한 전력 제한이 없으면 Nominal."},
 {n:"CPU Interconnect Bus Link Power",k:"CpuInterconnectBusLinkPower",o:ED("a","g","한가할 때 CPU 간 링크 절전","항상 최대 상태 유지"),
  m:"CPU 간 연결(UPI) 링크 절전",r:"성능 서버: Disabled",e:"CPU 2개가 서로 데이터를 주고받는 길(UPI)을 한가할 때 절전시키는 기능입니다.",p:"성능이 우선이면 Disabled, 그 외는 기본값."},
 {n:"Memory Patrol Scrub",k:"MemPatrolScrub",o:[["Standard","일반 주기로 메모리 순찰","Standard","g"],["Extended","더 자주 순찰","Extended"],["Disabled","순찰 안 함","Disabled","a"]],
  m:"메모리 오류 주기 점검·정정",r:"Standard",e:"메모리를 주기적으로 훑어서 작은 오류를 커지기 전에 고쳐 두는 기능입니다.",a:"건물 경비원의 정기 순찰과 같습니다.",p:"Standard. 끄면 작은 오류가 쌓여 큰 오류로 번질 수 있습니다."},
 {n:"Memory Refresh Rate",k:"MemRefreshRate",o:[["1x","기본 주기","1x","g"],["2x","두 배 자주 새로 고침","2x"]],
  m:"메모리 새로 고침 주기",r:"1x (고온 환경이면 2x)",e:"메모리는 전기 신호를 주기적으로 다시 채워야 내용이 유지됩니다. 2x는 더 자주 채워 안정성을 높이지만 약간 느려집니다.",p:"보통 1x."},
 {n:"Determinism Slider (AMD)",k:"DeterminismSlider",o:[["Power Determinism","전력 여유만큼 최대 성능","PowerDeterminism","g"],["Performance Determinism","모든 CPU가 같은 성능을 내도록","PerfDeterminism,PerformanceDeterminism"]],
  m:"AMD EPYC 성능 일관성 방식",r:"보통 Power Determinism",e:"AMD 서버에만 있는 항목입니다. CPU마다 조금씩 다른 성능을 '최대한 끌어낼지'(Power), '모두 똑같이 맞출지'(Performance) 정합니다.",p:"클러스터 노드 간 성능 편차가 문제일 때만 Performance Determinism."}
]);
addItems("s-proc",[
 {n:"메모리 프리페처 (Hardware / Adjacent / DCU)",k:"ProcHwPrefetcher,ProcAdjCacheLine,DcuStreamerPrefetcher,DcuIpPrefetcher",o:ED("g","a","미리 읽기 켬","미리 읽기 끔"),
  m:"CPU가 다음 데이터를 메모리에서 미리 가져옴",r:"Enabled (기본값)",e:"CPU가 '곧 이 데이터가 필요하겠다'고 예측해 미리 가져오는 기능 4종입니다. 대부분의 프로그램을 빠르게 해 줍니다.",p:"기본값(Enabled) 유지. 특정 HPC 튜닝 지시가 있을 때만 끕니다."},
 {n:"Execute Disable",k:"ProcExecuteDisable",o:ED("g","a","데이터 영역 코드 실행 차단","차단 안 함"),
  m:"NX(No-Execute) 보안 기능",r:"Enabled",e:"메모리의 '데이터 칸'에 숨어든 악성 코드가 실행되지 못하게 막는 CPU 보안 기능입니다. 요즘 OS·하이퍼바이저는 켜져 있어야 설치되는 경우가 많습니다.",p:"Enabled."},
 {n:"Intel TXT",k:"IntelTxt",o:[["On","신뢰 실행 기술 사용","On"],["Off","사용 안 함","Off"]],
  m:"Intel Trusted Execution Technology",r:"보안 요구 시 On (TPM 필요)",e:"부팅 과정이 변조되지 않았는지 하드웨어로 검증하는 기능입니다. TPM과 가상화 기능이 켜져 있어야 쓸 수 있습니다.",p:"보안 정책이 요구할 때만 On."},
 {n:"NUMA Nodes Per Socket (AMD)",k:"NumaNodesPerSocket",o:[["1 (NPS1)","CPU 하나 = NUMA 1개","1,NPS1","g"],["2 / 4 (NPS2·NPS4)","CPU 하나를 여러 NUMA로","2,4,NPS2,NPS4"],["0 (NPS0)","소켓 2개를 NUMA 1개로","0,NPS0","a"]],
  m:"AMD CPU의 NUMA 분할 수",r:"NPS1 (기본)",e:"AMD 서버에서 Intel의 Sub NUMA Cluster와 같은 역할을 합니다.",p:"모르면 1. HPC에서 NUMA 최적화를 할 때만 2·4."}
]);
addItems("s-boot",[
 {n:"Boot Sequence Retry",k:"BootSeqRetry",o:ED("g","a","부팅 실패 시 순서 처음부터 재시도","한 번 실패하면 멈춤"),m:"부팅 실패 시 재시도",r:"Enabled",e:"부팅할 디스크를 못 찾으면 잠시 뒤 부팅 순서를 처음부터 다시 시도합니다.",p:"Enabled. 디스크가 늦게 준비되는 경우에도 자동으로 부팅됩니다."},
 {n:"Generic USB Boot",k:"GenericUsbBoot",o:ED("a","g","아무 USB로 부팅 허용","허용 안 함"),m:"USB 장치 부팅 허용",r:"Disabled (보안)",e:"서버에 USB를 꽂아 그걸로 부팅할 수 있게 합니다. 누군가 USB로 다른 OS를 띄울 수 있게 되는 셈입니다.",p:"평소 Disabled, OS 설치 때만 잠깐 켭니다."},
 {n:"F1/F2 Prompt on Error",k:"ErrPrompt",o:[["Enabled","오류 시 F1/F2 입력 대기","Enabled"],["Disabled","오류가 있어도 계속 부팅","Disabled"]],m:"부팅 중 오류 시 멈춤 여부",r:"원격 운영 서버는 Disabled 검토",e:"부팅 중 하드웨어 경고가 있으면 'F1을 눌러 계속' 화면에서 멈출지 정합니다. 데이터센터에서는 아무도 F1을 누를 사람이 없어 서버가 계속 멈춰 있을 수 있습니다.",p:"원격 서버는 Disabled로 두고, 오류는 iDRAC 알림으로 받습니다."},
 {n:"Embedded SATA",k:"EmbSata",o:[["AHCI Mode","일반 SATA로 사용","AhciMode","g"],["RAID Mode","메인보드 소프트웨어 RAID(S140 등)","RaidMode"],["Off","사용 안 함","Off"]],m:"메인보드 내장 SATA 포트 동작",r:"보통 AHCI",e:"메인보드에 바로 연결된 SATA 포트(광학 드라이브·일부 디스크)의 동작 방식입니다. PERC 카드와는 별개입니다.",p:"PERC를 쓰면 AHCI 또는 Off."},
 {n:"Internal USB Port",k:"InternalUsb",o:[["On","내부 USB 포트 사용","On,AllOn"],["Off","사용 안 함","Off"]],m:"서버 내부 USB 포트",r:"사용 안 하면 Off",e:"서버 덮개 안쪽에 있는 USB 포트입니다. 예전에는 하이퍼바이저를 USB 메모리에 설치할 때 썼습니다.",p:"쓰지 않으면 Off."},
 {n:"Integrated RAID Controller",k:"IntegratedRaid",o:ED("g","r","PERC 사용","PERC 비활성"),m:"내장 RAID 컨트롤러 슬롯 사용",r:"Enabled",e:"PERC 카드가 꽂힌 전용 슬롯을 켤지 정합니다.",p:"Enabled.",w:"Disabled면 RAID 디스크가 전부 사라진 것처럼 보이고 OS가 부팅되지 않습니다."},
 {n:"Memory Mapped I/O above 4GB",k:"MmioAbove4Gb",o:ED("g","a","4GB 이상 주소 공간 사용","4GB 이하만 사용"),m:"PCIe 장치용 주소 공간 확장",r:"Enabled (GPU·대용량 카드 필수)",e:"GPU처럼 큰 메모리를 가진 카드가 쓸 주소 공간을 넉넉히 주는 기능입니다.",p:"Enabled. GPU 서버에서 꺼져 있으면 카드가 인식되지 않을 수 있습니다."},
 {n:"OS Watchdog Timer",k:"OsWatchdogTimer",o:ED("","g","OS 멈추면 자동 재부팅","사용 안 함"),m:"OS 멈춤 감지 후 자동 재부팅",r:"보통 Disabled",e:"OS가 일정 시간 '살아있다'는 신호를 안 보내면 서버를 자동으로 재부팅합니다. OS에 신호 보내는 프로그램이 있어야 합니다.",p:"모니터링 체계가 이를 전제로 하지 않으면 Disabled. 잘못 켜면 정상 서버가 이유 없이 재부팅됩니다."},
 {n:"Power Button",k:"PwrButton",o:ED("g","","전면 전원 버튼 사용","버튼 무시"),m:"전면 전원 버튼 동작",r:"Enabled (실수 방지 필요 시 Disabled)",e:"서버 앞 전원 버튼을 눌렀을 때 반응할지 정합니다. 전산실에서 실수로 눌러 끄는 사고를 막으려고 끄기도 합니다.",p:"회사 정책을 따릅니다. 꺼도 iDRAC로는 전원 제어가 됩니다."},
 {n:"AC Power Recovery User Delay",k:"AcPwrRcvryUserDelay",o:INFO("초 단위 지연 시간"),m:"User Defined일 때 켜지기까지 지연(초)",r:"서버마다 다르게",e:"AC Power Recovery Delay를 User Defined로 정했을 때, 전기가 돌아온 뒤 몇 초 후에 켜질지입니다.",p:"같은 랙 서버끼리 수십 초씩 차이를 둡니다."},
 {n:"Secure Boot Policy",k:"SecureBootPolicy",o:[["Standard","Dell 기본 인증서 사용","Standard","g"],["Custom","인증서 직접 관리","Custom"]],m:"Secure Boot 인증서 정책",r:"Standard",e:"Secure Boot가 '믿을 수 있는 서명'으로 무엇을 인정할지 정합니다.",p:"직접 서명한 커널 등 특별한 경우가 아니면 Standard."},
 {n:"Secure Boot Mode",k:"SecureBootMode",o:[["Deployed Mode","운영 모드 (가장 엄격)","DeployedMode","g"],["User Mode","일반 모드","UserMode","g"],["Audit Mode","검사만 하고 막지 않음","AuditMode","a"],["Setup Mode","키 등록 대기","SetupMode","a"]],m:"Secure Boot 동작 단계",r:"Deployed 또는 User",e:"Secure Boot가 실제로 막는지, 검사만 하는지를 정합니다.",p:"운영은 User 또는 Deployed. Audit은 테스트용."},
 {n:"UEFI Variable Access",k:"UefiVariableAccess",o:[["Standard","OS에서 UEFI 변수 변경 허용","Standard"],["Controlled","OS에서 변경 제한","Controlled","g"]],m:"OS의 UEFI 변수 접근 범위",r:"보안 강화 시 Controlled",e:"OS가 부팅 설정(UEFI 변수)을 바꿀 수 있는 범위입니다. 제한하면 악성코드가 부팅 설정을 바꾸기 어려워집니다.",p:"보안 정책에 따릅니다."},
 {n:"Password Status",k:"PasswordStatus",o:[["Unlocked","비밀번호 변경 가능","Unlocked"],["Locked","비밀번호 변경 잠금","Locked","g"]],m:"BIOS 비밀번호 변경 잠금",r:"Setup Password 설정 후 Locked",e:"BIOS 비밀번호를 바꾸지 못하게 잠급니다.",p:"Setup Password를 정한 뒤 Locked."},
 {n:"Redirection After Boot",k:"RedirAfterBoot",o:ED("","","OS 부팅 후에도 시리얼로 화면 전달","부팅 후 중단"),m:"OS 부팅 후 콘솔 리디렉션 유지",r:"시리얼 콘솔 사용 방식에 따름",e:"시리얼 콘솔 화면 전달을 OS가 뜬 뒤에도 계속할지 정합니다.",p:"OS 쪽에서 시리얼 콘솔을 따로 설정했다면 Disabled."}
]);
addItems("s-idrac-net",[
 {n:"iDRAC 네트워크 사용",k:"NIC.1#Enable",o:ED("g","r","iDRAC 네트워크 켜짐","iDRAC 네트워크 꺼짐"),m:"iDRAC 랜 사용",r:"Enabled",e:"iDRAC가 네트워크에 연결될지 자체를 정합니다.",p:"Enabled.",w:"Disabled면 원격으로 서버를 관리할 방법이 사라집니다."},
 {n:"iDRAC IP 주소 정보",k:"IPv4.1#Address,IPv4.1#Netmask,IPv4.1#Gateway,IPv4.1#DNS1,IPv4.1#DNS2,IPv4Static.1#Address,IPv4Static.1#Netmask,IPv4Static.1#Gateway,IPv4Static.1#DNS1,IPv4Static.1#DNS2",o:INFO("IP·서브넷·게이트웨이·DNS"),m:"iDRAC 주소 정보",r:"관리 대장과 일치",e:"iDRAC의 IP 주소, 서브넷 마스크, 게이트웨이, DNS 서버 주소입니다.",p:"서버 관리 대장(IP 관리표)과 맞는지 확인합니다."},
 {n:"iDRAC 호스트명 (DNS RAC Name)",k:"NIC.1#DNSRacName,DNSRacName",o:INFO("이름"),m:"iDRAC 이름",r:"서버명 규칙과 통일",e:"iDRAC의 이름입니다. 웹 화면 제목과 로그에 표시됩니다.",p:"예: 서버명-idrac 처럼 회사 규칙대로."},
 {n:"Failover Network",k:"NIC.1#Failover",o:[["None","장애 대체 없음","None","g"],["LOM1~4 / All LOMs","공유 포트 장애 시 다른 포트로","LOM1,LOM2,LOM3,LOM4,All LOMs,AllLOMs"]],m:"Shared 모드일 때 대체 포트",r:"Dedicated면 None",e:"iDRAC를 서비스 포트와 공유(Shared)할 때, 그 포트가 끊기면 다른 포트로 넘어갈지 정합니다.",p:"Dedicated를 쓰면 의미가 없으므로 None."},
 {n:"Auto Negotiation (iDRAC)",k:"NIC.1#Autoneg",o:ED("g","a","속도 자동 협상","속도 고정"),m:"iDRAC 포트 속도 자동 협상",r:"Enabled",e:"iDRAC 포트와 스위치가 속도를 자동으로 맞추게 합니다.",p:"Enabled."},
 {n:"IPv6",k:"IPv6.1#Enable",o:ED("","","IPv6 사용","IPv6 사용 안 함"),m:"iDRAC IPv6",r:"사용하지 않으면 Disabled",e:"새 방식의 IP 주소 체계입니다. 쓰지 않는데 켜 두면 관리되지 않는 접속 경로가 하나 생기는 셈입니다.",p:"회사 망이 IPv6를 쓰지 않으면 Disabled."},
 {n:"Web Server",k:"WebServer.1#Enable",o:ED("g","a","웹 화면 사용","웹 화면 끔"),m:"iDRAC 웹 화면",r:"Enabled",e:"브라우저로 iDRAC에 접속하는 기능 자체를 켜고 끕니다.",p:"Enabled."},
 {n:"HTTP / HTTPS 포트",k:"WebServer.1#HttpPort,WebServer.1#HttpsPort",o:INFO("포트 번호 (기본 80 / 443)"),m:"웹 접속 포트",r:"기본값 (80 / 443)",e:"웹 화면에 접속하는 포트 번호입니다. HTTP(80)로 들어오면 HTTPS(443)로 넘겨줍니다.",p:"방화벽 정책상 바꿀 필요가 없으면 기본값."},
 {n:"TLS Protocol",k:"WebServer.1#TLSProtocol",o:[["TLS 1.2 이상 / 1.3 전용","안전한 암호화만 허용","TLS 1.2 and Higher,TLS 1.2 Only,TLS 1.3 Only,TLS 1.3 only","g"],["TLS 1.1 이상","구형 암호화 일부 허용","TLS 1.1 and Higher","a"],["TLS 1.0 이상","오래된 암호화까지 허용","TLS 1.0 and Higher","r"]],m:"웹 접속 암호화 버전",r:"TLS 1.2 이상",e:"웹 화면 통신을 어떤 수준의 암호화로 할지 정합니다. TLS 1.0·1.1은 오래되어 약점이 알려져 있습니다.",p:"TLS 1.2 이상."},
 {n:"SSL Encryption Bit Length",k:"WebServer.1#SSLEncryptionBitLength",o:[["256-Bit or higher","강한 암호만","256-Bit or higher","g"],["128-Bit or higher","128비트 이상","128-Bit or higher","g"],["168-Bit or higher","168비트 이상","168-Bit or higher"],["Auto-Negotiate","브라우저와 자동 협상","Auto-Negotiate","a"]],m:"웹 암호화 강도",r:"128-Bit 이상",e:"웹 통신 암호의 최소 길이입니다. 길수록 풀기 어렵습니다.",p:"128-Bit 이상으로 지정."},
 {n:"Host Header Check",k:"WebServer.1#HostHeaderCheck",o:ED("g","a","잘못된 주소 요청 차단","검사 안 함"),m:"HTTP Host 헤더 검사",r:"Enabled",e:"iDRAC 주소가 아닌 이름으로 들어온 요청을 막아 특정 웹 공격을 방지합니다. 일부 프록시 환경에서는 접속이 막힐 수 있습니다.",p:"Enabled. 프록시 경유 접속이 안 되면 그때 검토."},
 {n:"SSH 포트·타임아웃",k:"SSH.1#Port,SSH.1#Timeout",o:INFO("포트(기본 22) / 초"),m:"SSH 포트와 자동 종료 시간",r:"기본 포트, 타임아웃 짧게",e:"SSH 접속 포트와, 아무 입력이 없을 때 자동으로 끊는 시간입니다.",p:"타임아웃은 1800초 이하."},
 {n:"VNC Server",k:"VNCServer.1#Enable",o:ED("a","g","VNC로 화면 접속 허용","차단"),m:"VNC 원격 화면",r:"Disabled",e:"일반 VNC 프로그램으로 서버 화면에 접속하게 하는 기능입니다. 가상 콘솔이 있으면 보통 필요 없습니다.",p:"Disabled."},
 {n:"Remote RACADM",k:"Racadm.1#Enable",o:ED("","","원격 racadm 허용","차단"),m:"원격 racadm 명령 허용",r:"자동화 쓰면 Enabled",e:"다른 PC에서 racadm -r 옵션으로 명령을 보내는 것을 허용합니다.",p:"관리 스크립트를 쓰면 Enabled."},
 {n:"Serial Over LAN",k:"IPMISOL.1#Enable",o:ED("","","SOL 사용","사용 안 함"),m:"네트워크로 시리얼 콘솔 보기",r:"필요 시 Enabled",e:"시리얼 콘솔 글자 화면을 네트워크로 보는 기능입니다. 리눅스 커널 로그를 볼 때 유용합니다.",p:"시리얼 콘솔을 쓰면 Enabled."},
 {n:"Virtual Console Plug-in Type",k:"VirtualConsole.1#PluginType",o:[["HTML5 / eHTML5","브라우저만으로 사용","HTML5,eHTML5","g"],["Java / ActiveX","별도 플러그인 필요","Java,ActiveX","a"]],m:"원격 화면 방식",r:"HTML5",e:"원격 화면을 어떤 기술로 띄울지입니다. Java·ActiveX는 오래되어 최신 브라우저에서 잘 안 됩니다.",p:"HTML5."},
 {n:"Virtual Console Encryption",k:"VirtualConsole.1#EncryptEnable",o:ED("g","r","원격 화면 암호화","암호화 안 함"),m:"원격 화면 데이터 암호화",r:"Enabled",e:"원격 화면으로 오가는 키보드 입력과 화면을 암호화합니다.",p:"Enabled.",w:"끄면 콘솔에 입력하는 OS 비밀번호가 네트워크에서 노출될 수 있습니다."},
 {n:"Virtual Media Attach Mode",k:"VirtualMedia.1#Attached",o:[["Auto-Attach","콘솔 연결 시 자동 연결","AutoAttach,Auto-Attach","g"],["Attached","항상 연결","Attached"],["Detached","연결 안 함","Detached"]],m:"가상 미디어(원격 ISO) 연결 방식",r:"Auto-Attach",e:"내 PC의 ISO 파일을 서버의 USB·CD처럼 꽂아주는 기능의 연결 방식입니다.",p:"Auto-Attach."}
]);
addItems("s-idrac-sec",[
 {n:"iDRAC 사용자 이름",k:"Users.1#UserName",o:INFO("계정 이름"),m:"계정 슬롯별 사용자 이름",r:"개인별 계정, 공용 계정 최소화",e:"iDRAC는 계정 칸(슬롯) 16개를 가지고 있고, 각 칸에 사용자 이름이 들어갑니다. 2번 칸이 보통 root입니다.",p:"사용하지 않는 계정은 비활성화하고, 퇴사자 계정이 남아 있지 않은지 확인합니다."},
 {n:"iDRAC 계정 사용 여부",k:"Users.1#Enable",o:ED("","","계정 사용","계정 꺼짐"),m:"계정 활성 여부",r:"쓰는 계정만 Enabled",e:"해당 계정 칸이 로그인 가능한 상태인지입니다.",p:"실제 쓰는 계정만 켜 둡니다."},
 {n:"IPMI LAN 권한",k:"Users.1#IpmiLanPrivilege",o:[["Administrator","IPMI 전체 권한","Administrator,4"],["Operator","IPMI 운영 권한","Operator,3"],["User","IPMI 조회","User,2"],["No Access","IPMI 사용 불가","No Access,15","g"]],m:"계정별 IPMI 권한",r:"IPMI 미사용 시 No Access",e:"IPMI 방식으로 접속할 때 이 계정이 가지는 권한입니다.",p:"IPMI를 안 쓰면 No Access."},
 {n:"IP Blocking",k:"IPBlocking.1#BlockEnable",o:ED("g","a","로그인 반복 실패 IP 차단","차단 안 함"),m:"로그인 실패 IP 자동 차단",r:"Enabled",e:"같은 IP에서 로그인을 여러 번 틀리면 일정 시간 그 IP를 막습니다. 비밀번호 무작위 대입 공격을 막아 줍니다.",p:"Enabled."},
 {n:"IP 차단 기준값",k:"IPBlocking.1#FailCount,IPBlocking.1#FailWindow,IPBlocking.1#PenaltyTime",o:INFO("실패 횟수 / 감시 시간(초) / 차단 시간(초)"),m:"몇 번, 몇 초 안에 틀리면, 몇 초 차단할지",r:"기본값 또는 보안 정책값",e:"예: 60초 안에 3번 틀리면 600초 차단.",p:"보안 정책에 맞춥니다."},
 {n:"IP Range Filter",k:"IPBlocking.1#RangeEnable",o:ED("g","","허용 대역만 접속","모든 IP 접속 허용"),m:"접속 허용 IP 대역 제한",r:"관리 PC 대역만 허용",e:"지정한 IP 대역(예: 관리팀 PC 대역)에서만 iDRAC에 접속할 수 있게 합니다.",p:"가능하면 Enabled. 잘못 설정하면 본인도 접속이 막히니 콘솔 접근 수단을 확보한 뒤 적용합니다."},
 {n:"LDAP",k:"LDAP.1#Enable",o:ED("g","","LDAP 계정 연동","사용 안 함"),m:"LDAP 계정 연동",r:"사내 LDAP 있으면 권장",e:"AD 대신 일반 LDAP 서버 계정으로 로그인하게 합니다.",p:"회사 계정 체계에 맞춥니다."},
 {n:"SNMP Community",k:"SNMP.1#AgentCommunity",o:[["public / private","널리 알려진 기본값","public,private","r"],["사용자 지정 값","추측 어려운 값","*","g"]],m:"SNMP v1/v2c 접속 암호",r:"기본값(public) 사용 금지",e:"SNMP v2c에서 쓰는 공용 암호 같은 값입니다. public은 누구나 아는 값입니다.",p:"추측하기 어려운 값으로 바꾸거나 SNMP v3를 씁니다.",w:"public 그대로면 관리망의 누구나 서버 정보를 읽어갈 수 있습니다."},
 {n:"SNMP Protocol",k:"SNMP.1#SNMPProtocol",o:[["SNMPv3","v3만 허용","SNMPv3","g"],["All","v1·v2c·v3 모두 허용","All","a"]],m:"허용 SNMP 버전",r:"SNMPv3",e:"모니터링 도구가 어떤 SNMP 버전으로 접속할 수 있는지 정합니다.",p:"모니터링 도구가 v3를 지원하면 SNMPv3."},
 {n:"SNMP Trap Format",k:"SNMP.1#TrapFormat",o:[["SNMPv3","암호화된 알림","SNMPv3","g"],["SNMPv1 / v2","구형 알림","SNMPv1,SNMPv2","a"]],m:"장애 알림(Trap) 형식",r:"수신 시스템이 지원하면 v3",e:"iDRAC가 장애를 모니터링 시스템에 보낼 때의 형식입니다.",p:"수신하는 쪽과 맞춥니다."},
 {n:"Remote Syslog",k:"SysLog.1#SysLogEnable",o:ED("g","a","로그를 중앙 서버로 전송","전송 안 함"),m:"원격 syslog 전송",r:"Enabled",e:"iDRAC 로그를 회사 로그 서버로 보내 한곳에서 보관·검색합니다. iDRAC 로그는 개수 제한이 있어 오래된 것이 지워집니다.",p:"Enabled + 로그 서버 주소 지정."},
 {n:"Syslog / SMTP 서버 주소",k:"SysLog.1#Server1,SysLog.1#Server2,SysLog.1#Server3,RemoteHosts.1#SMTPServerIPAddress,EmailAlert.1#Address",o:INFO("서버 주소 / 메일 주소"),m:"로그·메일 알림 목적지",r:"운영 중인 주소인지 확인",e:"로그를 받을 서버, 메일을 보낼 서버, 알림 받을 메일 주소입니다.",p:"주소가 실제로 살아 있는지, 테스트 알림이 도착하는지 확인합니다."},
 {n:"NTP 서버·시간대",k:"NTPConfigGroup.1#NTP1,NTPConfigGroup.1#NTP2,NTPConfigGroup.1#NTP3,Time.1#Timezone",o:INFO("NTP 서버 주소 / 시간대"),m:"시간 서버와 시간대",r:"사내 NTP, Asia/Seoul",e:"시간을 맞출 서버 주소와 시간대입니다.",p:"시간대는 Asia/Seoul (회사 기준이 UTC면 UTC)."},
 {n:"Lifecycle Controller State",k:"LifecycleControllerState",o:[["Enabled","LC 사용","Enabled","g"],["Disabled","LC 끔","Disabled","a"],["Recovery","복구 모드","Recovery","r"]],m:"Lifecycle Controller 사용",r:"Enabled",e:"펌웨어 업데이트·OS 설치 도우미인 LC를 켤지 정합니다. 꺼져 있으면 iDRAC로 BIOS 설정 변경 작업이 되지 않습니다.",p:"Enabled."},
 {n:"Auto Update",k:"AutoUpdate",o:ED("a","g","정해진 저장소에서 펌웨어 자동 업데이트","수동 업데이트"),m:"펌웨어 자동 업데이트",r:"운영 서버는 Disabled",e:"정해 둔 시간에 펌웨어를 자동으로 업데이트합니다. 업데이트에는 재부팅이 따릅니다.",p:"운영 서버는 Disabled로 두고 계획된 작업으로 업데이트."},
 {n:"Part Firmware Update",k:"PartFirmwareUpdate",o:[["Match firmware of replaced part","교체 부품을 기존 펌웨어로 맞춤","Match firmware of replaced part,MatchFirmwareOfReplacedPart","g"],["Allow version upgrade only","교체 부품 펌웨어가 낮을 때만 올림","Allow version upgrade only,AllowVersionUpgradeOnly"],["Disabled","손대지 않음","Disabled"]],m:"부품 교체 시 펌웨어 자동 맞춤",r:"Match firmware of replaced part",e:"고장 난 부품을 새것으로 바꾸면 새 부품의 펌웨어를 이전 부품과 같게 자동으로 맞춰 줍니다.",p:"Match firmware of replaced part."},
 {n:"Part Configuration Update",k:"PartConfigurationUpdate",o:[["Apply always","교체 부품에 기존 설정 적용","Apply always,ApplyAlways","g"],["Apply only if firmware match","펌웨어가 같을 때만 적용","Apply only if firmware match,ApplyOnlyIfFirmwareMatch"],["Disabled","적용 안 함","Disabled"]],m:"부품 교체 시 설정 자동 복원",r:"Apply always",e:"PERC·NIC를 교체했을 때 이전 카드의 설정을 새 카드에 자동으로 넣어 줍니다.",p:"Apply always."}
]);
addItems("s-raid",[
 {n:"백그라운드 작업 속도 (BGI / CC / Reconstruct)",k:"RAIDbgiRate,RAIDccRate,RAIDreconstructRate,BgiRate,CheckConsistencyRate,ReconstructRate",o:INFO("0~100%"),m:"초기화·정합성 검사·재구성 작업에 쓰는 자원 비율",r:"기본값 (보통 30%)",e:"RAID 컨트롤러가 뒤에서 하는 작업(초기화, 검사, 용량 확장)에 힘을 얼마나 쓸지입니다. 높을수록 빨리 끝나지만 서비스가 느려집니다.",p:"기본값."},
 {n:"Check Consistency Mode",k:"RAIDccMode",o:[["Normal","오류가 있어도 끝까지 검사","Normal","g"],["Stop on Error","오류 발견 시 중단","StopOnError,Stop on Error"]],m:"정합성 검사 중 오류 처리",r:"Normal",e:"정합성 검사 중 문제를 찾았을 때 계속할지 멈출지입니다.",p:"Normal."},
 {n:"Copyback Mode",k:"RAIDcopybackMode",o:[["On","교체 후 원래 슬롯으로 데이터 복귀","On","g"],["On with SMART","고장 예측 시 미리 복사","On with SMART,OnWithSMART","g"],["Off","복귀 안 함","Off"]],m:"핫스페어 데이터를 원래 슬롯으로 되돌림",r:"On",e:"디스크가 고장 나서 핫스페어가 대신 일하다가, 새 디스크를 원래 자리에 꽂으면 데이터를 원래 자리로 옮겨 주고 핫스페어는 다시 대기합니다.",a:"교체 선수가 뛰다가 주전이 회복하면 다시 벤치로 돌아가는 것과 같습니다.",p:"On. 디스크 슬롯 배치가 처음 설계대로 유지됩니다."},
 {n:"Auto Import Foreign Config",k:"RAIDEnhancedAutoImportForeignConfig",o:ED("","g","외부 설정 자동 가져오기","자동 가져오기 안 함"),m:"외부 설정 자동 가져오기",r:"보통 Disabled",e:"다른 서버에서 온 디스크를 꽂으면 그 RAID 설정을 자동으로 가져올지입니다. 의도하지 않은 디스크가 볼륨으로 잡힐 수 있습니다.",p:"Disabled로 두고 사람이 확인 후 Import."},
 {n:"Controller Boot Mode",k:"RAIDControllerBootMode",o:[["Continue Boot On Error","오류가 있어도 부팅 계속","Continue Boot On Error,ContinueBootOnError","g"],["Pause on Errors","오류 시 멈춤","Pause on Errors,PauseOnErrors"],["Headless Mode / Safe Mode","화면 없는 환경용 동작","*"]],m:"PERC 오류 시 부팅 동작",r:"원격 서버는 Continue",e:"PERC가 부팅 중 문제를 발견했을 때 화면에 멈춰서 기다릴지, 계속 부팅할지 정합니다.",p:"원격 운영 서버는 계속 부팅, 대신 알림으로 확인합니다."},
 {n:"Persistent Hot Spare",k:"RAIDpersistentHotspare",o:ED("g","","핫스페어 슬롯 고정","고정 안 함"),m:"핫스페어 슬롯 위치 고정",r:"Enabled",e:"핫스페어로 지정한 슬롯을 기억해서, 그 슬롯에 새 디스크를 꽂으면 자동으로 핫스페어가 됩니다.",p:"Enabled."},
 {n:"Load Balanced Mode",k:"RAIDloadBalancedMode",o:[["Automatic","경로 자동 분산","Automatic","g"],["Disabled","분산 안 함","Disabled"]],m:"디스크 경로 부하 분산",r:"Automatic",e:"디스크로 가는 통로가 두 개일 때 일을 나눠 보냅니다.",p:"Automatic."},
 {n:"Reset Configuration",k:"RAIDresetConfig",o:[["False","기존 RAID 유지","False","g"],["True","기존 RAID 구성 삭제","True","r"]],m:"SCP 적용 시 RAID 초기화",r:"False",e:"설정 파일(SCP)을 서버에 적용할 때 기존 RAID 구성을 지우고 새로 만들지 정하는 값입니다.",p:"False.",w:"True인 설정 파일을 운영 서버에 적용하면 가상 디스크가 삭제되어 데이터가 사라집니다."},
 {n:"물리 디스크 상태",k:"RAIDPDState,PDState",o:[["Online / Ready","정상","Online,Ready","g"],["Non-RAID","RAID 미사용 디스크","Non-RAID,NonRAID"],["Foreign","다른 서버 설정이 있는 디스크","Foreign","a"],["Blocked / Rebuilding","사용 불가 / 재구축 중","Blocked,Rebuilding","a"],["Failed / Offline","고장","Failed,Offline","r"]],m:"디스크 하나하나의 상태",r:"Online 또는 Ready",e:"Online은 RAID에 들어가 일하는 중, Ready는 비어 있어 쓸 수 있는 상태입니다.",p:"Failed가 보이면 슬롯 번호를 적고 교체 접수."},
 {n:"Span Depth / Length",k:"SpanDepth,SpanLength",o:INFO("숫자"),m:"RAID 10·50·60의 묶음 구성",r:"설계값과 일치",e:"RAID 10·50·60은 작은 RAID 묶음(스팬) 여러 개를 다시 묶습니다. Depth는 묶음 개수, Length는 묶음당 디스크 수입니다.",a:"RAID 60에서 Depth 2, Length 6이면 6개짜리 RAID 6 두 묶음입니다.",p:"설계 문서와 같은지만 확인합니다."},
 {n:"가상 디스크 이름·용량",k:"Name,Size",o:INFO("이름 / 바이트"),m:"가상 디스크 이름과 크기",r:"용도가 드러나는 이름",e:"RAID로 만든 가상 디스크의 이름과 크기입니다. SCP에서는 크기가 바이트 단위입니다.",p:"OS, DATA처럼 용도가 보이게 이름을 붙입니다."}
]);
addItems("s-nic",[
 {n:"VLAN (PXE)",k:"VLanMode,VLanId",o:INFO("사용 여부 / VLAN 번호"),m:"PXE 부팅용 VLAN",r:"PXE를 VLAN에서 할 때만",e:"네트워크 부팅을 특정 VLAN에서 하도록 지정합니다.",p:"PXE를 안 쓰면 Disabled."},
 {n:"Flow Control",k:"FlowControlSetting",o:INFO("Auto / TX / RX / TX RX / None"),m:"흐름 제어",r:"Auto (스위치와 일치)",e:"받는 쪽이 바쁠 때 '잠깐 멈춰' 신호를 주고받는 기능입니다.",p:"스토리지망 지침이 없으면 Auto."},
 {n:"Number of VFs Advertised",k:"NumberVFAdvertised",o:INFO("가상 기능(VF) 수"),m:"SR-IOV 가상 NIC 개수",r:"필요한 VM 수만큼",e:"SR-IOV로 만들 가상 NIC 개수입니다.",p:"SR-IOV를 쓸 때만 의미가 있습니다."},
 {n:"iSCSI / FCoE Offload",k:"iScsiOffloadMode,FCoEOffloadMode",o:ED("","g","카드가 스토리지 처리","사용 안 함"),m:"스토리지 프로토콜 하드웨어 처리",r:"사용할 때만 Enabled",e:"iSCSI·FCoE 스토리지 통신을 NIC 칩이 직접 처리하게 합니다.",p:"해당 스토리지를 안 쓰면 Disabled."}
]);
addItems("s-power",[
 {n:"Minimum Fan Speed",k:"ThermalSettings.1#MinimumFanSpeed",o:INFO("% 값"),m:"팬 최저 속도",r:"기본값",e:"팬이 아무리 한가해도 이 속도 밑으로는 내려가지 않게 합니다.",p:"기본값."},
 {n:"Third-Party PCIe Card Fan Response",k:"ThermalSettings.1#ThirdPartyPCIFanResponse",o:ED("g","a","타사 카드 감지 시 팬 상향","상향 안 함"),m:"비Dell 카드 장착 시 팬 자동 상향",r:"Enabled",e:"Dell 정품이 아닌 카드는 온도를 알 수 없어서, 안전을 위해 팬을 더 돌립니다. 소음이 커지는 원인이 되기도 합니다.",p:"Enabled. 끄려면 해당 카드 온도를 따로 확인할 수 있어야 합니다."}
]);
