/* ===================== 17G / iDRAC10 대응 보강 ===================== */
patchItem("NIC Selection",it=>{ it.k+=",NIC.1#SelectionByFQDD"; it.o.push(["NIC.Slot / NIC.Embedded (Shared)","서비스 NIC 포트를 iDRAC와 공유","*","a"]); });
patchItem("Failover Network",it=>{ it.k+=",NIC.1#FailoverByFQDD"; it.o.push(["특정 포트(FQDD)","지정 포트로 대체","*"]); });
patchItem("User Privilege",it=>{ it.k+=",Users.1#Role"; it.o.splice(4,0,["None","권한 없음","None"]); });
patchItem("C States",it=>{ it.o.push(["Autonomous","CPU가 스스로 절전 판단","Autonomous","a"]); });
patchItem("Power Cap",it=>{ it.k+=",ServerPwr.1#PowerCapSetting"; });
patchItem("Stripe Element Size",it=>{ it.k+=",RAIDStripeSize"; });
patchItem("Virtual Media Attach Mode",it=>{ it.k+=",VirtualConsole.1#AttachState"; });
patchItem("Alert (Email / SNMP Trap / Syslog)",it=>{ it.k="IPMILan.1#AlertEnable,AlertEnable"; });
patchItem("Hot Spare",it=>{ it.o[2][3]=""; });
patchItem("Link Speed",it=>{ it.o.push(["NA","이 포트는 속도 설정 대상이 아님","NA,N/A,NotApplicable"]); });
addItems("s-idrac-sec",[
 {n:"알림 수신처 (Email / SNMP Trap)",k:"EmailAlert.1#Enable,SNMPAlert.1#State",o:[["Enabled","이 칸으로 알림 발송","Enabled","g"],["Disabled","비어 있는 칸","Disabled"]],m:"알림을 받을 메일·SNMP 수신처 칸",r:"최소 1곳 Enabled",e:"iDRAC 알림을 실제로 받을 곳입니다. 메일 주소 칸과 SNMP Trap 칸이 여러 개 있고, 쓰는 칸만 Enabled로 둡니다.",p:"메일 또는 모니터링 시스템 중 최소 한 곳은 켜고 Test로 도착을 확인합니다."}
]);
addItems("s-power",[
 {n:"PSU Grid Mapping",k:"ServerPwr.1#PSU1GridMapping,ServerPwr.1#PSU2GridMapping,ServerPwr.1#PSU3GridMapping,ServerPwr.1#PSU4GridMapping",o:[["GRIDA","A 계통에 연결","GRIDA,Grid A"],["GRIDB","B 계통에 연결","GRIDB,Grid B"]],
  m:"PSU가 어느 전원 계통(A/B)에 꽂혔는지 기록",r:"PSU1·PSU2가 서로 다른 계통",e:"iDRAC에 'PSU 1번은 A 전원, 2번은 B 전원에 꽂혀 있다'고 알려 주는 값입니다. A/B Grid Redundant 정책을 쓰려면 두 PSU가 서로 다른 계통이어야 합니다.",p:"실제 케이블 연결과 같게 맞춥니다. 두 PSU가 같은 계통으로 돼 있으면 케이블 연결부터 확인합니다."},
 {n:"Cold Redundancy",k:"ServerPwr.1#ColdRedundancy",o:[["False","PSU 모두 부하 분담","False"],["True","저부하 시 PSU 일부 대기","True"]],m:"PSU 대기(콜드) 이중화",r:"기본값",e:"부하가 적을 때 PSU 하나를 대기시켜 효율을 높이는 기능입니다(이전 세대의 Hot Spare와 비슷).",p:"특별한 이유가 없으면 기본값."}
]);
addItems("s-idrac-net",[
 {n:"HTTPS Redirection / Block HTTP",k:"WebServer.1#HttpsRedirection,WebServer.1#BlockHTTPPort",o:ED("g","",'사용','사용 안 함'),m:"HTTP 접속을 HTTPS로 넘기거나 차단",r:"HTTPS Redirection Enabled",e:"암호화 안 된 HTTP(80)로 들어온 접속을 HTTPS로 넘기거나(Redirection) 아예 막습니다(Block).",p:"Redirection은 Enabled. Block은 보안 정책이 요구할 때 Enabled."}
]);
addItems("s-idrac-sec",[
 {n:"Default Credential Mitigation",k:"DefaultCredentialMitigation",o:ED("g","a","기본 비밀번호 사용 시 경고","경고 안 함"),m:"기본 비밀번호 사용 경고",r:"Enabled",e:"iDRAC가 출고 기본 비밀번호를 쓰고 있으면 로그인 화면에 경고를 띄우는 기능입니다.",p:"Enabled. 경고가 뜨면 비밀번호를 바꿉니다."}
]);
SCREENS.find(s=>s.id==="f2-idrac-power").items.push("PSU Grid Mapping","Cold Redundancy");
SCREENS.find(s=>s.id==="web-cf-power").items.push("PSU Grid Mapping","Cold Redundancy");
SCREENS.find(s=>s.id==="web-id-svc").items.push("HTTPS Redirection / Block HTTP");
SCREENS.find(s=>s.id==="web-id-users").items.push("Default Credential Mitigation");
SCREENS.find(s=>s.id==="web-cf-alert").items.splice(1,0,"알림 수신처 (Email / SNMP Trap)");
ITEMS.length=0; SECTIONS.forEach(s=>(s.items||[]).forEach(it=>{ if(it.k) ITEMS.push(it); SEC_OF[it.n]=s.t; }));
