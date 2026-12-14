/* ===================== 상세 해설 (칸별 뜻 · 적용 방식 · 명령 · 신입 안내 · 보고서) ===================== */
/* 1) 칸별 뜻: "그룹#속성" 문자열에 대해 위에서부터 처음 맞는 것 사용 */
const FIELD = [
/* --- 네트워크 부팅 (PXE·HTTP·iSCSI·NVMe-oF) 공통 칸 --- */
[/#(PxeDev|HttpDev|IscsiDev|NvmeofSubsys)\d+EnDis$/,"이 번호 칸을 쓸지 정합니다. Enabled인 칸만 부팅 목록에 나타납니다."],
[/#IscsiDev\d+Con\d+EnDis$/,"이 iSCSI 장치의 연결(Connection) 칸을 쓸지 정합니다. 연결은 대상 스토리지까지의 경로 하나입니다."],
[/#IscsiDev\d+ConOrder$/,"연결 1과 연결 2 중 어느 쪽을 먼저 시도할지입니다."],
[/(Interface|ConInterface)$/,"이 칸이 사용할 네트워크 포트입니다. 예: NIC.Slot.1-1-1 = 1번 슬롯 카드의 1번 포트, NIC.Integrated = 메인보드 내장 포트.",1],
[/#(PxeDev\d+|HttpDev\d+|IscsiDev\d+Con\d+|NvmeofSubsys\d+Con)Protocol$/,"IPv4로 부팅할지 IPv6로 부팅할지 정합니다. 부팅 서버(DHCP·PXE 서버)가 쓰는 방식과 같아야 합니다."],
[/VlanEnDis$/,"이 부팅 트래픽에 VLAN 태그를 붙일지입니다. 스위치 포트가 access(태그 없음)면 Disabled, trunk면 Enabled + VLAN ID가 필요합니다.",1],
[/VlanId$/,"VLAN을 켰을 때 쓸 VLAN 번호(1~4094)입니다. VLAN이 Disabled면 무시됩니다.",1],
[/VlanPriority$/,"VLAN 우선순위(0~7, 802.1p)입니다. 보통 0을 그대로 둡니다.",1],
[/(Dev\d+DhcpEnDis|Con\d+DhcpEnDis|HostDhcp)$/,"이 서버(부팅하는 쪽) IP를 DHCP로 자동으로 받을지입니다. Disabled면 아래 IP·마스크·게이트웨이를 직접 넣어야 합니다.",1],
[/DnsDhcpEnDis$/,"DNS 서버 주소를 DHCP로 받을지입니다. URL에 이름(도메인)을 쓰면 DNS가 필요합니다.",1],
[/(TgtDhcpEnDis|InfoDhcp)$/,"부팅할 대상(스토리지) 정보를 DHCP 옵션으로 받을지입니다. Disabled면 대상 주소·이름을 직접 넣습니다.",1],
[/#(HttpDev\d+Ip|IscsiDev\d+Con\d+Ip|NvmeofSubsys\d+HostIP)$/,"DHCP를 끈 경우 이 서버가 부팅할 때 쓸 IP 주소입니다."],
[/(Mask|HostMask)$/,"DHCP를 끈 경우 쓸 서브넷 마스크입니다(예: 255.255.255.0).",1],
[/(Gateway|HostGateway)$/,"DHCP를 끈 경우 쓸 기본 게이트웨이입니다. 부팅 서버가 다른 대역에 있으면 꼭 필요합니다.",1],
[/#HttpDev\d+Dns\d$/,"DNS를 DHCP로 받지 않을 때 쓸 DNS 서버 주소입니다."],
[/#HttpDev\d+Uri$/,"부팅 이미지(EFI 파일·ISO)를 받을 주소입니다. 예: http://10.0.0.5/boot/bootx64.efi. 비워 두면 DHCP 서버가 알려 주는 주소를 씁니다."],
[/TlsMode$/,"HTTPS 부팅 때 서버 인증서를 확인할지입니다. None = 확인 안 함(HTTP 또는 검증 생략), OneWay = 부팅 서버의 인증서를 확인(인증서를 BIOS에 등록해야 함).",1],
[/#IscsiDev\d+Con\d+TargetName$/,"접속할 iSCSI 대상(스토리지 볼륨)의 이름(IQN)입니다. 예: iqn.2001-05.com.equallogic:xxx"],
[/#IscsiDev\d+Con\d+TargetIp$/,"iSCSI 스토리지의 IP 주소입니다."],
[/#IscsiDev\d+Con\d+Port$/,"iSCSI 스토리지 포트 번호입니다. 표준은 3260입니다."],
[/#IscsiDev\d+Con\d+Lun$/,"부팅 디스크로 쓸 LUN(스토리지 안의 디스크 번호)입니다. 보통 0입니다."],
[/#IscsiDev\d+Con\d+IsId$/,"이 연결의 세션 식별자(ISID)입니다. 보통 비워 두거나 기본값을 씁니다."],
[/(Con\d+Auth|NvmeofSubsys\d+Auth)$/,"스토리지 접속 인증 방식입니다. None = 인증 없음, Chap = 아이디·비밀(Secret)로 인증.",1],
[/ChapType$/,"OneWay = 스토리지가 서버를 확인, Mutual = 서버도 스토리지를 확인(양방향, Reverse CHAP 값 필요).",1],
[/(RevChapName|RevChapSecret)$/,"양방향(Mutual) CHAP에서 서버가 스토리지를 확인할 때 쓰는 이름·비밀입니다.",1],
[/(ChapName|ChapSecret)$/,"CHAP 인증에 쓰는 이름과 비밀(Secret)입니다. 스토리지에 등록된 값과 같아야 합니다. 비밀은 TSR에 남지 않습니다.",1],
[/(Retry|NvmeofSubsys\d+Retry)$/,"접속에 실패했을 때 다시 시도할 횟수입니다.",1],
[/Timeout$/,"응답을 기다리는 최대 시간입니다. 너무 짧으면 느린 네트워크에서 부팅이 실패할 수 있습니다.",1],
[/#IscsiInitiatorName$/,"이 서버의 iSCSI 이름(IQN)입니다. 스토리지에서 '이 서버만 접속 허용'을 걸 때 이 이름을 등록합니다."],
[/#NvmeofSubsys\d+Address$/,"NVMe-oF 스토리지(서브시스템)의 IP 주소입니다."],
[/#NvmeofSubsys\d+Port$/,"NVMe-oF 스토리지 포트입니다. NVMe/TCP 표준은 4420입니다."],
[/#NvmeofSubsys\d+Nqn$/,"접속할 NVMe-oF 스토리지의 이름(NQN)입니다."],
[/#NvmeofSubsys\d+(NameSpaceId)$/,"부팅 디스크로 쓸 네임스페이스 번호(NID)입니다."],
[/#NvmeofSubsys\d+ControllerId$/,"접속할 스토리지 컨트롤러 번호입니다. 보통 기본값을 씁니다."],
[/#NvmeofSubsys\d+TransType$/,"NVMe-oF 전송 방식입니다(예: TCP)."],
[/#NvmeofSubsys\d+Security$|SecurityKeyPath$|#NvmeofHostSecurityPath$/,"NVMe-oF 보안(인증 키) 사용 여부와 키 파일 위치입니다."],
[/#NvmeofHostDellNqn$|#HostNqnMode$/,"이 서버의 NVMe-oF 이름(Host NQN)과 그 이름을 만드는 방식(Dell 형식 / UUID / 직접 입력)입니다. 스토리지에 이 이름을 등록해야 접속됩니다."],
[/#NvmeofHostId$/,"이 서버의 NVMe-oF 식별 번호(Host ID)입니다."],
/* --- 계정 (Users.N) --- */
[/^Users#UserName$/,"로그인 아이디입니다. 비어 있으면 사용하지 않는 계정 칸입니다."],
[/^Users#Enable$/,"이 계정으로 로그인할 수 있는지입니다. 아이디가 있어도 Disabled면 로그인되지 않습니다."],
[/^Users#Role$/,"계정 권한입니다. Administrator = 모든 권한, Operator = 설정·전원 조작 가능하나 계정 관리 불가, ReadOnly = 보기만, None = 권한 없음."],
[/^Users#Privilege$/,"권한을 숫자로 합친 값입니다. 511 = 전체(Administrator), 499 = Operator, 1 = 로그인만(ReadOnly)."],
[/^Users#IpmiLanPrivilege$/,"IPMI over LAN(ipmitool 등)으로 접속했을 때 이 계정의 권한입니다. IPMI를 쓰지 않으면 No Access가 안전합니다."],
[/^Users#IpmiSerialPrivilege$/,"IPMI 시리얼(케이블) 접속 시 이 계정의 권한입니다."],
[/^Users#SolEnable$/,"이 계정이 Serial over LAN(텍스트 원격 콘솔)을 쓸 수 있는지입니다."],
[/^Users#ProtocolEnable$/,"이 계정을 SNMP v3 모니터링 계정으로도 쓸지입니다."],
[/^Users#AuthenticationProtocol$/,"SNMP v3 인증 방식입니다(SHA-384/SHA-512). None이면 인증 없이 통신합니다."],
[/^Users#PrivacyProtocol$/,"SNMP v3 암호화 방식입니다(AES-256). None이면 내용이 암호화되지 않습니다."],
[/^Users#EnableSNMPv3Passphrase$/,"SNMP v3에 로그인 비밀번호 대신 별도 암호문(Passphrase)을 쓸지입니다."],
[/^Users#SNMPv3(Authentication|Privacy)Passphrase$/,"SNMP v3 전용 인증·암호화 암호문입니다. TSR에는 실제 값이 남지 않습니다."],
[/^Users#SourceIPTimeout$/,"출발지 주소 타임아웃(시간 단위)입니다. 기본값 0을 유지합니다."],
/* --- iSM --- */
[/^ServiceModule#ServiceModuleEnable$/,"iDRAC가 OS의 iSM 프로그램과 연동하는 기능 전체의 스위치입니다."],
[/^ServiceModule#ServiceModuleState$/,"OS에 설치된 iSM이 지금 동작 중인지입니다. Not Running = OS에 iSM이 없거나 꺼져 있음."],
[/^ServiceModule#ServiceModuleVersion$/,"OS에 설치된 iSM 버전입니다. NA = 설치되지 않음."],
[/^ServiceModule#OSInfo$/,"OS 이름·호스트명·IP 같은 OS 정보를 iDRAC 화면에 보여 줄지입니다."],
[/^ServiceModule#LCLReplication$/,"iDRAC의 Lifecycle 로그를 OS 이벤트 로그(Windows 이벤트 뷰어, Linux syslog)에도 복사할지입니다. OS 쪽 모니터링으로 하드웨어 경고를 받고 싶을 때 켭니다."],
[/^ServiceModule#WatchdogState$/,"OS가 멈췄는지 iSM이 감시(워치독)할지입니다."],
[/^ServiceModule#WatchdogRecoveryAction$/,"워치독이 OS 멈춤을 감지했을 때 할 일입니다. None = 기록만, Reboot = 재시작, Poweroff = 끄기, Powercycle = 껐다 켜기."],
[/^ServiceModule#WatchdogResetTime$/,"OS가 응답하지 않을 때 복구 동작까지 기다리는 시간(초)입니다."],
[/^ServiceModule#iDRACHardReset$/,"iDRAC가 응답하지 않을 때 OS에서 iSM으로 iDRAC를 강제 재시작할 수 있게 할지입니다."],
[/^ServiceModule#WMIInfo$/,"Windows WMI로 iDRAC 정보를 조회할 수 있게 할지입니다(Windows 전용)."],
[/^ServiceModule#HostSNMPAlert$/,"iDRAC 경고를 OS의 SNMP 서비스를 통해 보낼지입니다."],
[/^ServiceModule#HostSNMPGet$/,"OS의 SNMP로 iDRAC 정보를 조회할 수 있게 할지입니다(관리망이 분리돼 iDRAC에 직접 못 갈 때 유용)."],
[/^ServiceModule#HostSNMPOMSAAlert$/,"예전 OMSA 형식의 SNMP 경고로 바꿔 보낼지입니다(예전 모니터링 시스템 호환용)."],
[/^ServiceModule#ChipsetSATASupported$/,"메인보드 칩셋에 직접 연결된 SATA 디스크의 SMART(고장 예측)를 감시할지입니다."],
[/^ServiceModule#SSEventCorrelation$/,"Windows 저장소 공간(Storage Spaces Direct) 이벤트와 연동할지입니다."],
[/^ServiceModule#iDRACSSOLauncher$/,"OS에서 아이디·비밀번호 없이 iDRAC 웹을 바로 여는 기능(SSO)을 허용할지입니다."],
[/^ServiceModule#OMSAPresence$/,"예전 관리 프로그램 OMSA가 OS에 설치되어 있는지입니다."],
[/^ServiceModule#SoftwareRAIDSupported$/,"소프트웨어 RAID(S-RAID) 정보 수집 지원 여부입니다."],
[/^ServiceModule#EnableOSMetricInjection$/,"OS의 CPU·메모리 사용률 등을 iDRAC 텔레메트리에 넣을지입니다."],
/* --- SupportAssist --- */
[/^SupportAssist#SupportAssistEnableState$/,"SupportAssist가 등록·활성화되었는지입니다. Disabled면 Dell 자동 장애 접수가 동작하지 않습니다."],
[/^SupportAssist#EventBasedAutoCollection$/,"장애가 나면 로그(TSR)를 자동으로 수집해 Dell에 보낼지입니다."],
[/^SupportAssist#RequestTechnicianForPartsDispatch$/,"부품 교체가 필요할 때 Dell 기사 방문도 함께 요청할지입니다."],
[/^SupportAssist#(EmailOptIn|PreferredLanguage)$/,"Dell의 안내 메일 수신 여부와 언어입니다."],
[/^SupportAssist#Default(Protocol|ProtocolPort|IPAddress|ShareName|UserName|WorkgroupName|Password)$/,"수집한 TSR 파일을 저장할 네트워크 공유 폴더(주소·이름·계정·방식)입니다. 비어 있으면 지정하지 않은 상태입니다."],
[/^SupportAssist#HostOSProxy/,"Dell로 보낼 때 OS 쪽 프록시를 거칠지와 그 정보입니다."],
[/^SupportAssist#(RegistrationID|iDRACFirstPowerUpDateTime|FilterAutoCollections|NativeOSLogsCollectionSupported|ProSupportPlusRecommendationsReport)$/,"SupportAssist 등록 번호·수집 범위·보고서 옵션 같은 등록 정보입니다."],
/* --- AD / LDAP --- */
[/^(ActiveDirectory|LDAP)#Enable$/,"이 방식(AD/LDAP) 로그인을 쓸지입니다."],
[/^(ActiveDirectory|LDAP)#Connection$/,"디렉터리 서버와 암호화 연결 방식입니다. LDAPS = 처음부터 암호화(포트 636), StartTLS = 일반 포트로 연결 후 암호화로 전환."],
[/^(ActiveDirectory|LDAP)#CertValidationEnable$/,"디렉터리 서버의 인증서를 검증할지입니다. 끄면 가짜 서버에 비밀번호를 보낼 위험이 있습니다. 켜려면 회사 CA 인증서를 iDRAC에 올려야 합니다."],
[/^ActiveDirectory#DomainController\d$/,"로그인 확인을 요청할 도메인 컨트롤러 주소입니다."],
[/^ActiveDirectory#GlobalCatalog\d$/,"그룹 정보를 조회할 글로벌 카탈로그 서버 주소입니다."],
[/^ActiveDirectory#(DCLookupEnable|DCLookupByUserDomain|DCLookupDomainName|GCLookupEnable|GCRootDomain)$/,"서버 주소를 직접 적는 대신 DNS로 도메인 컨트롤러·글로벌 카탈로그를 자동으로 찾을지와 그 도메인입니다."],
[/^ActiveDirectory#AuthTimeout$/,"AD 로그인 응답을 기다리는 시간(초)입니다."],
[/^ADGroup#(Name|Domain)$/,"권한을 줄 AD 그룹 이름과 그 도메인입니다."],
[/^(ADGroup|LDAPRoleGroup)#Role$/,"이 그룹에 속한 사람이 iDRAC에서 받을 권한입니다."],
[/^LDAPRoleGroup#DN$/,"권한을 줄 LDAP 그룹의 전체 이름(DN)입니다."],
[/^LDAP#(Server|Port)$/,"LDAP 서버 주소와 포트(LDAPS 636, StartTLS 389)입니다."],
[/^LDAP#(BaseDN|SearchFilter|UserAttribute|GroupAttribute|GroupAttributeIsDN|UUIDLDAPAttr)$/,"사용자를 어디서(Base DN), 어떤 조건·속성(uid 등)으로 찾을지 정하는 검색 조건입니다."],
[/^LDAP#(BindDN|BindPassword)$/,"사용자를 검색할 때 iDRAC가 쓰는 조회용 계정입니다. 비우면 익명 검색입니다."],
/* --- 알림·로그 --- */
[/^SNMPAlert#Destination$|^SNMPTrapIPv[46]#DestIPv[46]Addr$/,"SNMP Trap을 받을 모니터링 서버 주소입니다. 0.0.0.0·빈 값은 비어 있는 칸입니다."],
[/^SNMPAlert#State$|^SNMPTrapIPv[46]#State$/,"이 Trap 수신 칸을 쓸지입니다."],
[/^SNMPAlert#SNMPv3(UserID|Username)$/,"SNMP v3 Trap을 보낼 때 쓸 iDRAC 계정입니다."],
[/^SNMPTrapIPv[46]#DestinationNum$/,"수신처 칸 번호입니다."],
[/^EmailAlert#Address$/,"알림 메일을 받을 주소입니다."],
[/^EmailAlert#Enable$/,"이 메일 칸으로 알림을 보낼지입니다."],
[/^EmailAlert#CustomMsg$/,"알림 메일에 덧붙일 문구입니다(예: 서버 위치·담당자)."],
[/^SysLog#Server\d$/,"로그를 보낼 Syslog 서버 주소입니다."],
[/^SysLog#SysLogEnable$/,"Lifecycle 로그·SEL을 원격 Syslog 서버로 보낼지입니다."],
[/^SysLog#secureserver\d$/,"암호화(TLS) Syslog 서버 주소입니다."],
[/^SysLog#secureport$/,"암호화 Syslog 포트입니다(보통 6514)."],
[/^SysLog#secureclientauth$/,"암호화 Syslog에서 iDRAC가 자신을 증명하는 방식입니다. Anonymous = 인증서 없이, Certificate = 클라이언트 인증서 사용."],
/* --- 시간 --- */
[/^NTPConfigGroup#NTP\d$/,"시간을 맞출 NTP 서버 주소입니다."],
[/^NTPConfigGroup#NTPEnable$/,"NTP로 iDRAC 시계를 자동으로 맞출지입니다."],
[/^NTPConfigGroup#NTPMaxDist$/,"신뢰할 NTP 서버의 최대 거리(시간 오차 한계)입니다. 보통 기본값을 씁니다."],
[/^NTPConfigGroup#NTP\dSecurity(Type|Key|KeyNumber)$/,"NTP 서버 응답이 위조되지 않았는지 확인하는 인증 키 설정입니다. NTP 서버가 키 인증을 쓰지 않으면 Disabled입니다."],
/* --- 원격 파일 공유 --- */
[/^RFS#Image$/,"연결할 ISO 파일의 네트워크 경로입니다(예: //10.0.0.5/iso/os.iso)."],
[/^RFS#(User|Password)$/,"공유 폴더 접속 계정입니다."],
[/^RFS#AttachMode$/,"Attached = 항상 연결, Detached = 연결 안 함, Auto Attach = 필요할 때 자동 연결."],
[/^RFS#(MediaAttachState|Status)$/,"지금 실제로 연결되어 있는지와 마지막 작업 결과입니다."],
[/^RFS#WriteProtected$/,"연결한 이미지를 읽기 전용으로 할지입니다."],
[/^RFS#IgnoreCertWarning$/,"HTTPS 공유의 인증서 경고를 무시할지입니다."],
/* --- 시리얼 --- */
[/BaudRate$/,"통신 속도입니다. 접속하는 프로그램(터미널) 쪽 속도와 반드시 같아야 글자가 깨지지 않습니다. 보통 115200."],
[/^(Serial|IPMISerial)#FlowControl$/,"흐름 제어 방식입니다. None 또는 RTS/CTS. 상대편과 맞춥니다."],
[/^IPMISerial#(ConnectionMode)$/,"Terminal = 사람이 입력하는 텍스트 모드, Basic = 프로그램용 모드."],
[/^IPMISerial#(DeleteControl|EchoControl|HandshakeControl|InputNewLineSeq|LineEdit|NewLineSeq)$/,"터미널 모드에서 지우기·화면 표시·줄바꿈 문자를 어떻게 처리할지입니다. 접속 프로그램과 맞춥니다."],
[/(ChanPrivLimit|MinPrivilege|PrivLimit)$/,"이 경로로 접속했을 때 허용할 권한 수준입니다."],
[/^IPMISOL#(AccumulateInterval|SendThreshold)$/,"SOL이 글자를 모아서 보내는 간격과 크기입니다. 보통 기본값."],
[/^Serial#(HistorySize|IdleTimeout|Command)$/,"시리얼 콘솔 기록 크기, 무동작 시 자동 종료 시간, 접속하면 자동 실행할 명령입니다."],
/* --- 가상 콘솔 --- */
[/^VirtualConsole#Enable$/,"원격 화면(가상 콘솔) 기능을 쓸지입니다."],
[/^VirtualConsole#EncryptEnable$/,"원격 화면 데이터를 암호화할지입니다."],
[/^VirtualConsole#AttachState$/,"가상 콘솔 연결 상태 설정입니다."],
/* --- IPv6 --- */
[/^IPv6#Address\d+$/,"iDRAC에 붙은 IPv6 주소입니다. ::는 비어 있음입니다."],
[/^IPv6#(Gateway|PrefixLength)$/,"IPv6 게이트웨이와 접두사 길이(보통 64)입니다."],
[/^IPv6#Enable$/,"iDRAC가 IPv6를 쓸지입니다."],
[/^IPv6#(AutoConfig|AddressGenerationMode)$/,"IPv6 주소를 자동(SLAAC·DHCPv6)으로 만들지, 어떤 방식으로 만들지입니다."],
[/^IPv6#(DNS\d|DNSFromDHCP6)$/,"IPv6 DNS 서버와, 그것을 DHCPv6로 받을지입니다."],
[/^IPv6#(LinkLocalAddress|AddressState)$/,"같은 링크 안에서만 쓰는 주소(fe80::)와 주소 상태입니다."],
/* --- 부팅 순서 원격 지정 --- */
[/#SetBootOrderEn\d*$/,"부팅 목록에서 켜져 있는 장치들(FQDD)입니다."],
[/#SetBootOrderDis\d*$/,"부팅 목록에 있지만 꺼져 있는 장치들입니다."],
[/#SetBootOrderFqdd\d+$/,"이 순번에 올 부팅 장치입니다. 1번이 가장 먼저 시도됩니다."],
/* --- 메모리 슬롯 --- */
[/#DimmSlot(\d+)$/,"이 번호 메모리 슬롯을 쓸지입니다. 번호는 0부터 시작하는 내부 순번이라 메인보드 표기(A1, A2…)와 다를 수 있으니 하드웨어 화면의 위치로 대조하세요."],
/* --- 범용 마지막 --- */
[/(Password|Secret|Passphrase)$/,"비밀 값입니다. 보안상 TSR에는 실제 값이 남지 않고 ******로 표시됩니다.",2]
];
function fieldOf(a){
  if (!a) return null;
  const tail=a.key.split("#").pop(), s=(a.base||a.gid||"")+"#"+tail;
  const boot=/^(PxeDev|HttpDev|IscsiDev|Nvmeof|Network)/.test(a.base||"") && /^DCIM_BIOS/.test(a.cls||"");
  const secret=/Password/.test(a.cls||"")||a.v==="******";
  const f=FIELD.find(x=>(!x[2]||(x[2]===1&&boot)||(x[2]===2&&secret)) && x[0].test(s)); return f?f[1]:null;
}
const firstSent = t => String(t||"").replace(/<[^>]+>/g,"").split(/(?<=[.!?])\s+/)[0];

/* 2) 신입용 현장 예시 (해설 사전 이름 기준) */
const EX = {
 "PXE 장치 설정":"OS를 USB 없이 네트워크로 설치할 때 씁니다. 예) 서버 수십 대를 한 번에 설치할 때 PXE 서버를 준비하고, 각 서버의 PXE Device1을 설치망 포트로 지정합니다.",
 "HTTP 부팅 장치 설정":"PXE의 최신판이라고 생각하면 됩니다. TFTP 대신 웹 서버에서 부팅 파일을 받아 더 빠르고, HTTPS로 안전하게 받을 수도 있습니다.",
 "iSCSI 부팅 설정":"서버에 디스크가 없고 OS가 네트워크 스토리지에 있는 구성에서 씁니다. 일반 서버라면 전부 Disabled가 정상입니다.",
 "Power Profile Select (AMD)":"자동차의 '스포츠 모드 / 에코 모드'와 같습니다. 대부분의 업무 서버는 High Performance로 둡니다.",
 "DF C-State":"CPU 안 도로(연결망)가 한가할 때 가로등을 끄는 것과 같습니다. 절전은 되지만 다시 켜질 때 잠깐 늦습니다.",
 "APB Disable (ApbDis)":"CPU 안 도로의 제한 속도를 고정하는 것입니다. 증권·실시간 처리처럼 '항상 같은 속도'가 중요한 서버에서 씁니다.",
 "IOMMU Support":"장치마다 출입증을 발급해, 허락된 메모리 구역에만 들어가게 하는 경비원 역할입니다. GPU를 VM에 직접 넘길 때 필요합니다.",
 "Secure Memory Encryption":"메모리 안 내용을 자물쇠로 잠가 두는 것입니다. 메모리를 뽑아 가도 내용을 읽을 수 없습니다.",
 "Memory Training":"부팅할 때 CPU와 메모리가 서로 신호를 맞추는 연습 과정입니다. 메모리를 교체했는데 인식이 이상하면 'Retrain at Next Boot' 후 재부팅해 봅니다.",
 "Memory Map Out":"고장 난 것 같은 메모리 칸을 테이프로 막아 두는 것입니다. 교체 부품이 올 때까지 임시로 씁니다.",
 "Slot Disablement":"PCIe 슬롯의 전원 스위치입니다. 이유 없이 Disabled인 슬롯이 있으면 카드가 OS에서 사라지므로 꼭 확인하세요.",
 "TPM Hierarchy":"TPM은 서버의 금고입니다. Clear는 금고를 비우는 것이라 BitLocker 같은 잠금이 풀리지 않을 수 있습니다.",
 "iDRAC Service Module (iSM)":"OS 안에 두는 iDRAC의 '연락 담당자'입니다. 설치해 두면 OS 정보가 iDRAC에 보이고, OS가 멈췄을 때 자동 복구도 할 수 있습니다.",
 "SupportAssist":"고장이 나면 서버가 스스로 Dell에 'A/S 접수'를 하는 기능입니다. 등록해 두면 부품 교체가 빨라집니다.",
 "Active Directory 세부":"회사 윈도우 로그인 계정으로 iDRAC에 들어가게 하는 설정입니다. 퇴사자 계정이 자동으로 막히는 장점이 있습니다.",
 "LDAP 세부":"리눅스 계열 회사 계정 서버(OpenLDAP 등)로 iDRAC에 로그인하게 하는 설정입니다.",
 "계정별 SNMPv3 설정":"모니터링 시스템이 이 계정으로 '건강 상태 조회'를 하게 하는 설정입니다. v3는 아이디·암호화가 있어 v1/v2c보다 안전합니다.",
 "SNMP Trap 수신처 세부":"고장 났을 때 '알람 문자'를 받을 모니터링 서버 주소록입니다. 비어 있으면 아무도 알람을 못 받습니다.",
 "NTP 세부":"서버들의 시계를 같은 시보에 맞추는 것입니다. 시계가 틀리면 장애 시각을 맞춰 볼 수 없습니다.",
 "Remote File Share":"내 PC 대신 회사 파일 서버에 있는 ISO를 서버에 꽂아 주는 '원격 USB'입니다.",
 "IPMI 시리얼 / SOL 세부":"화면 대신 글자만 주고받는 원격 콘솔 설정입니다. 리눅스 서버 관리에 씁니다.",
 "흡기·배기 온도":"사람으로 치면 체온입니다. 흡기 온도가 높으면 전산실 냉방 문제, 배기만 높으면 서버 내부 문제일 가능성이 큽니다.",
 "전력 사용 기록":"전기 계량기 기록입니다. 최대 전력(Peak)은 랙 전원 용량을 계획할 때 씁니다.",
 "자산 관리 정보":"서버 이름표 뒷면에 적는 메모장입니다. 비어 있어도 동작에는 아무 문제 없습니다.",
 "NIC iSCSI 부팅 세부":"이 포트로 스토리지에 붙어 부팅할 때의 주소록입니다. 일반 서버는 0.0.0.0(비어 있음)이 정상입니다."
};

/* 3) 적용 방식·명령 예시 */
function kindOf(a){ const c=a.cls||""; return /^DCIM_BIOS/.test(c)?"bios":/^DCIM_NIC/.test(c)?"nic":/^DCIM_RAID/.test(c)?"raid":/^DCIM_FC/.test(c)?"fc":/^DCIM_iDRAC/.test(c)?"idrac":/^DCIM_LC/.test(c)?"lc":/^DCIM_System/.test(c)?"sys":"etc"; }
const NET_GROUPS=/^(NIC|NICStatic|IPv4|IPv4Static|IPv6|IPv6Static|Network|DNS)$/;
const SEC_GROUPS=/^(Users|Security|IPBlocking|WebServer|SSH|LDAP|ActiveDirectory|ADGroup|LDAPRoleGroup|LocalSecurity|SecureDefaultPassword|DefaultCredentialMitigationConfigGroup|Lockdown|SysSecurity|TpmAdvancedSettings|8021XSecurity|DelegatedAuth|OpenIDConnectServer|SEKM|KMS)$/;
function catOf(a){
  const k=kindOf(a), b=a.base||a.gid||"";
  if (k==="raid") return "raid";
  if (NET_GROUPS.test(b) && k==="idrac") return "net";
  if (SEC_GROUPS.test(b)) return "sec";
  if (/^(BootSettings|OneTimeBoot|BiosBootSettings|NetworkSettings|PxeDev\d+Settings|HttpDev\d+Settings|IscsiDev|Nvmeof)/.test(b)) return "boot";
  if (/^(ProcSettings|SysProfileSettings|MemSettings|DellControlledTurbo)$/.test(b)) return "perf";
  if (/^(ServerPwr|Thermal)/.test(b)) return "power";
  return k;
}
function applyText(a){
  if (a.ro) return "읽기 전용 값이라 직접 바꿀 수 없습니다. 상태 확인용입니다.";
  const k=kindOf(a), b=a.base||"";
  if (k==="bios") return "바꿔도 바로 적용되지 않습니다. 값 변경(예약) → BIOS 작업(Job) 생성 → <b>서버 재부팅</b> 순서로 적용됩니다. 재부팅 전까지는 '변경 예약'으로 표시됩니다.";
  if (k==="nic"||k==="fc") return "장치(카드) 설정이라 변경 후 작업(Job)을 만들고 <b>서버를 재부팅</b>해야 적용됩니다.";
  if (k==="raid") return "RAID 컨트롤러 설정은 대부분 작업 생성 후 <b>재부팅</b>해야 적용됩니다(일부 항목은 재부팅 없이 바로 적용될 수 있음).";
  let t="저장하면 <b>바로 적용</b>됩니다. 서버 재부팅은 필요 없고 OS 운영에도 영향이 없습니다.";
  if (NET_GROUPS.test(b)) t+=" 단, iDRAC 네트워크 설정이라 <b>원격 접속 중 바꾸면 연결이 끊길 수 있습니다</b>.";
  if (/^(WebServer|SSH)$/.test(b)) t+=" 웹·SSH 설정은 해당 서비스가 다시 시작되어 잠깐 접속이 끊길 수 있습니다.";
  return t;
}
function multiBase(base){ if(!TSR._multi){ const m={}; TSR.attrs.forEach(x=>{ if(x.gid&&x.gid.includes(".")) (m[x.base]=m[x.base]||new Set()).add(x.gid); }); TSR._multi=new Set(Object.keys(m).filter(k=>m[k].size>1)); } return TSR._multi.has(base); }
function cmdHtml(a){
  if (a.ro) return "";
  const k=kindOf(a), tail=a.key.split("#").pop();
  const val = a.poss&&a.poss.length&&a.poss.length<=6 ? `<${a.poss.join(" | ")}>` : "<값>";
  const lines=[];
  let ns=null;
  if (k==="bios") ns=`BIOS.${a.gid}.${a.name}`;
  else if (k==="idrac"||k==="sys"||k==="lc"){
    const pre={idrac:"iDRAC",sys:"System",lc:"LifecycleController"}[k];
    const idx=(a.gid.split(".")[1]||"1");
    ns=`${pre}.${a.base}.${multiBase(a.base)?idx+".":""}${tail}`;
  }
  if (ns){
    lines.push(`<div class="cmd"><span class="lbl">racadm 조회</span><code>racadm get ${he(ns)}</code></div>`);
    lines.push(`<div class="cmd"><span class="lbl">racadm 변경</span><code>racadm set ${he(ns)} ${he(val)}</code></div>`);
    if (k==="bios") lines.push(`<div class="cmd"><span class="lbl">적용(재부팅)</span><code>racadm jobqueue create BIOS.Setup.1-1 -r pwrcycle -s TIME_NOW</code></div>`);
  }
  const scpName = k==="bios"||k==="nic"||k==="raid"||k==="fc" ? a.name : a.key;
  lines.push(`<div class="cmd"><span class="lbl">SCP(XML)</span><code>&lt;Component FQDD="${he(a.ctx)}"&gt;&lt;Attribute Name="${he(scpName)}"&gt;${he(a.v)}&lt;/Attribute&gt;&lt;/Component&gt;</code></div>`);
  if (k==="bios") lines.push(`<div class="cmd"><span class="lbl">Redfish</span><code>PATCH /redfish/v1/Systems/System.Embedded.1/Bios/Settings {"Attributes":{"${he(a.name)}":"${he(val)}"}}</code></div>`);
  else if (k==="idrac"||k==="sys"||k==="lc") lines.push(`<div class="cmd"><span class="lbl">Redfish</span><code>PATCH /redfish/v1/Managers/${he(a.ctx)}/Attributes {"Attributes":{"${he(a.key.replace("#","."))}":"${he(val)}"}}</code></div>`);
  if (k==="nic"||k==="raid") lines.push(`<div class="muted" style="font-size:12px">장치(NIC·RAID) 설정은 racadm 형식이 장치마다 달라, iDRAC 웹 또는 SCP 파일로 바꾸는 것을 권장합니다.</div>`);
  return `<details class="cmds"><summary>명령으로 확인·변경하기 (racadm · SCP · Redfish)</summary>${lines.join("")}<div class="muted" style="font-size:12px">&lt;값&gt; 자리에 원하는 값을 넣습니다. 변경 전 반드시 현재 설정을 백업(SCP Export)하세요.</div></details>`;
}

/* 4) 신입 안내 */
const BEFORE = {
 bios:["바꾸면 재부팅이 필요합니다. 서비스 담당자와 중단 시간을 먼저 정하세요.","현재 설정을 백업합니다(iDRAC → Configuration → Server Configuration Profile → Export).","값 변경 → 작업 생성 → 재부팅 → 재부팅 후 값이 바뀌었는지 이 화면(TSR 재수집)이나 F2로 확인합니다."],
 perf:["성능·전력 설정은 서버 전체 동작을 바꿉니다. 혼자 판단하지 말고 운영 기준표(회사 표준 설정)와 비교하세요.","재부팅이 필요합니다. 중단 시간을 먼저 정하세요.","가능하면 System Profile 프리셋(Performance 등)으로 바꾸고, 세부 항목은 Custom일 때만 손댑니다."],
 boot:["부팅 설정을 잘못 바꾸면 OS가 안 올라올 수 있습니다. 원래 값을 꼭 메모해 두세요.","재부팅이 필요합니다.","변경 후 첫 부팅은 가상 콘솔로 지켜보면서 정상 부팅을 확인합니다."],
 net:["원격으로 iDRAC 네트워크를 바꾸면 접속이 끊길 수 있습니다. 서버 앞(현장) 접근이나 다른 접속 경로를 먼저 확보하세요.","새 IP·VLAN이 스위치·방화벽에 허용되어 있는지 네트워크 담당자와 확인합니다.","변경 직후 새 주소로 접속되는지 바로 확인합니다."],
 sec:["계정·보안 설정을 잘못 바꾸면 모두가 로그인 못 하는 상황이 생길 수 있습니다. 다른 관리자 계정으로 로그인되는지 먼저 확인하세요.","변경 내용을 작업 기록에 남깁니다.","변경 후 새 창(시크릿 모드)으로 로그인 테스트를 합니다."],
 raid:["RAID 설정은 데이터와 직결됩니다. 반드시 선배와 함께 작업하세요.","작업 전 데이터 백업 여부를 확인합니다.","가상 디스크 삭제·초기화(Initialize)·Foreign Clear는 데이터를 지웁니다. 화면 문구를 두 번 읽으세요."],
 power:["전원 정책은 정전·PSU 고장 때 동작을 바꿉니다. 전산실 전원(A/B 계통) 구성을 먼저 확인하세요.","바로 적용되며 재부팅은 필요 없습니다.","변경 후 iDRAC → System → Power에서 상태가 정상인지 확인합니다."],
 idrac:["iDRAC 설정은 저장 즉시 적용됩니다(서버 재부팅 없음).","원래 값을 메모해 두고 바꿉니다.","변경 후 기능이 기대대로 동작하는지 바로 확인합니다(예: 알림은 Test 버튼)."],
 sys:["시스템 설정은 저장 즉시 적용됩니다.","원래 값을 메모해 두고 바꿉니다.","변경 후 iDRAC 대시보드에서 경고가 새로 생기지 않았는지 확인합니다."],
 lc:["Lifecycle Controller 설정은 저장 즉시 적용됩니다.","특히 '초기화'·'공장 기본값' 관련 값은 바꾸지 마세요.","변경 후 LC 로그에 오류가 없는지 확인합니다."],
 nic:["NIC 카드 설정은 재부팅해야 적용됩니다.","서비스 중인 포트라면 네트워크 담당자와 먼저 협의합니다.","재부팅 후 OS에서 링크·속도가 정상인지 확인합니다."]
};
const MISTAKE = {
 bios:"값만 바꾸고 작업(Job)을 만들지 않거나 재부팅을 안 해서 '바꿨는데 안 바뀐' 상태로 두는 경우가 많습니다.",
 perf:"C-State·Turbo를 하나씩 바꿨는데 System Profile이 Custom이 아니라서 적용이 안 되는 경우가 흔합니다.",
 boot:"Boot Mode(UEFI/BIOS)를 바꾸면 기존 OS가 부팅되지 않습니다. 설치 후에는 바꾸지 않습니다.",
 net:"원격에서 IP·VLAN을 바꿨다가 접속이 끊겨 전산실에 직접 가야 하는 경우가 가장 흔한 실수입니다.",
 sec:"모든 관리자 계정을 바꾸다 자기 계정까지 잠그는 경우, 인증서 검증을 켰는데 CA 인증서를 안 올려 로그인이 막히는 경우가 흔합니다.",
 raid:"Foreign Configuration을 Import 대신 Clear 해서 데이터를 날리는 경우가 가장 위험한 실수입니다.",
 power:"PSU 두 개를 같은 전원 계통에 꽂아 두고 이중화된 줄 아는 경우가 흔합니다.",
 idrac:"설정을 바꾸고 기록을 남기지 않아, 나중에 누가 왜 바꿨는지 모르는 경우가 많습니다.",
 sys:"자산 정보만 있는 칸을 장애 원인으로 오해하는 경우가 있습니다. 동작과 무관한 칸인지 먼저 확인하세요.",
 lc:"LC 초기화 계열 값을 건드려 설정이 지워지는 경우가 있습니다.",
 nic:"NIC 부팅 프로토콜을 바꿨는데 BIOS 부팅 순서는 그대로라 PXE가 안 되는 경우가 흔합니다."
};
function newbieGuide(a){
  const st = a.ro ? "🔒 보기 전용 정보입니다. 바꾸는 값이 아니라 상태를 알려 주는 값입니다."
    : a.diff ? `<b>기본값(${he((a.def||[]).join(", "))})과 다릅니다.</b> 누군가 일부러 바꾼 값입니다. 작업 기록이나 '로그 풀이'에서 설정 변경 기록(메시지 ID가 SYS·JCP·BIOS로 시작)을 찾아 이유를 확인해 두세요.`
    : (a.def&&a.def.length) ? "출고 기본값 그대로입니다. 특별한 이유가 없으면 그대로 둬도 됩니다." : "기본값 정보가 없는 칸입니다.";
  const ex = a.desc&&EX[a.desc.n] ? `<div class="row"><span class="lbl">현장 예시</span> ${EX[a.desc.n]}</div>` : "";
  if (a.ro) return `<div class="nbguide"><div class="t">신입 안내</div><div class="row">${st}</div>${ex}</div>`;
  const c=catOf(a), b=BEFORE[c]||BEFORE[kindOf(a)]||BEFORE.idrac, m=MISTAKE[c]||MISTAKE[kindOf(a)]||"";
  return `<div class="nbguide"><div class="t">신입 안내</div><div class="row"><span class="lbl">지금 상태</span> ${st}</div>${ex}
    <div class="row"><span class="lbl">바꾸기 전에</span><ol>${b.map(x=>`<li>${x}</li>`).join("")}</ol></div>
    ${m?`<div class="row"><span class="lbl">흔한 실수</span> ${m}</div>`:""}</div>`;
}

/* 5) 한 줄 해설·도움말 재정의 */
function tsrLine(a,nb){
  if (a.hit && a.hit.note) return `<div class="sd">${a.hit.note}</div>`;
  if (a.hit) return `<div class="sd">${oneLine(a.hit.it,nb)}</div>`;
  const f=fieldOf(a);
  if (a.desc && f) return `<div class="sd">${firstSent(f)} <span class="grp">· ${he(a.desc.n)}</span></div>`;
  if (a.desc) return `<div class="sd">${oneLine(a.desc,nb)}</div>`;
  if (f) return `<div class="sd">${firstSent(f)}</div>`;
  const st = a.ro ? "보기 전용 정보" : a.diff ? `기본값과 다름 (기본: ${he(a.def.join(", "))}) — 바꾼 이유 확인` : (a.def&&a.def.length ? "기본값 그대로" : "");
  return `<div class="sd none">해설 없음${st?" · "+st:""}</div>`;
}
function valuesHtml(a){
  if (!a.poss || !a.poss.length) return "";
  const it=a.hit&&a.hit.it;
  const li=a.poss.map((p,i)=>{
    const d=a.possD&&a.possD[i]&&a.possD[i]!==p?a.possD[i]:"";
    const o=it&&it.o?valueMatch(it,p):null; const mean=o&&o[2]!=="*"?o[1]:"";
    const cur=a.cur.includes(p), def=a.def&&a.def.includes(p);
    return `<li class="${cur?"cur":""}"><code>${he(p)}</code>${d?` <span class="muted">(${he(d)})</span>`:""}${mean?` — ${mean}`:""}${cur?' <b class="tag">● 현재</b>':""}${def?' <span class="tag def">◆ 기본값</span>':""}</li>`;
  }).join("");
  return `<div class="row"><span class="lbl">선택 가능한 값</span><ul class="vals">${li}</ul></div>`;
}
function tsrHelp(nb){
  if (TSEL==null) return `<div class="help-h">도움말</div><div class="muted">항목을 누르면 설명이 나옵니다.</div>`;
  const a = TSR.attrs[TSEL]; const it = a.hit && a.hit.it; const d=a.desc; const f=fieldOf(a);
  let h = `<div class="help-h">도움말 — ${he(a.disp||a.name)}</div><div class="key">${he(a.ctx)} · ${he(a.key)}</div>
    <div class="row"><span class="lbl">이 서버 값</span> <code>${he(a.v)||"(빈 값)"}</code>${a.def&&a.def.length?` <span class="muted">기본값: ${he(a.def.join(", "))}</span>`:""}${a.pend.length?` <span class="chip c-a">다음 재부팅 때 → ${he(a.pend.join(", "))}</span>`:""}${a.ro?' <span class="muted">🔒 읽기 전용</span>':""}</div>`;
  if (a.hit && a.hit.note) h += `<div class="warnbox" style="margin-top:6px">${a.hit.note}</div>`;
  if (f) h += `<div class="fieldbox"><b>이 칸의 뜻</b> ${f}</div>`;
  if (it){
    const others = screenOf(it.n);
    h += nb ? itemCard(it).replace(/^<div class="card">/,'<div class="card flat">') : `<p style="margin:6px 0">${it.m}. <b>권장:</b> ${it.r}</p>${it.e?`<p class="muted" style="margin:4px 0">${it.e}</p>`:""}${it.w?`<div class="warnbox">${it.w}</div>`:""}`;
    if (others.length) h += `<div class="row muted">일반 화면 위치: ${others.map(x=>`<a class="golink" data-go="${x.id}" data-sel="${he(it.n)}">${pathText(x)}</a>`).join(" / ")}</div>`;
  } else if (d){
    h += `<div class="card flat"><h3 style="margin:0 0 6px">${f?"이 묶음: ":""}${he(d.n)}</h3><p style="margin:4px 0"><b>무엇인가:</b> ${d.m}</p>${d.e?`<p style="margin:4px 0">${nb?"<b>쉽게 말하면:</b> ":""}${d.e}</p>`:""}${d.r?`<p style="margin:4px 0"><b>권장:</b> ${d.r}</p>`:""}${d.w?`<div class="warnbox">${d.w}</div>`:""}</div>`;
  } else if (!f) {
    h += `<div class="row"><span class="muted">이 항목은 아직 이 문서에 해설이 없습니다.</span></div>`;
  }
  h += valuesHtml(a);
  const scr=TSR.screens.find(s=>s.id===a.scr);
  h += `<div class="row"><span class="lbl">바꾸면 어떻게 되나</span> ${applyText(a)}</div>`;
  if (scr) h += `<div class="row"><span class="lbl">TSR 화면 위치</span> ${he(scr.path.join(" › "))}</div>`;
  if (nb) h += newbieGuide(a);
  h += cmdHtml(a);
  return h;
}

/* 6) 점검 보고서: 우선순위·조치 방법·확인 방법 */
function fixHtml(x, nb){
  const a=x._a; const rec = x.it.r || (a&&a.desc&&a.desc.r) || "";
  const scr = a && TSR.screens.find(s=>s.id===a.scr);
  const k = a ? kindOf(a) : "";
  const how = k==="bios" ? "값 변경 후 작업 생성 → 재부팅" : k==="nic"||k==="raid" ? "변경 후 재부팅" : "저장 즉시 적용(재부팅 없음)";
  return `${rec?`<div><b>권장:</b> ${rec}</div>`:""}${scr?`<div class="muted">위치: ${he(scr.path.join(" › "))}</div>`:""}<div class="muted">적용: ${how}</div>${nb?`<div class="muted">조치 후: TSR을 다시 수집해 이 표에서 판정이 사라졌는지 확인합니다.</div>`:""}`;
}
document.addEventListener("click", e=>{
  if (e.target.closest("[data-print-report]")){ document.body.classList.add("print-report"); setTimeout(()=>{ window.print(); },50); }
});
window.addEventListener("afterprint", ()=>document.body.classList.remove("print-report"));
