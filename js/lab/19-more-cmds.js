/* ===================== 터미널 실습 7: racadm · omreport 명령 추가 ===================== */
/* 출력 형식은 Dell 공식 문서(iDRAC9 RACADM CLI Guide 4.00, OMSA CLI Guide 9.5)의 예시를 따른다.
   문서에 예시가 없는 메시지는 지어내지 않고 (연습) 표시를 붙인 한국어로 보여 준다. */
const RX = { led:()=>SIM.led||"Not-Blinking" };
const racTime = () => { const d=new Date(), D=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getDay()], M=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getMonth()], p=n=>String(n).padStart(2,"0");
  return {txt:`${D} ${M} ${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())} ${d.getFullYear()}`, d:`${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`}; };
const tsrv = k => (typeof TSR!=="undefined"&&TSR&&typeof sysv==="function") ? sysv(k) : null;
const IDRAC_FW = () => (SIM.fw&&SIM.fw.idrac) || tsrv("LifecycleControllerVersion") || (SRV&&SRV.gen>=17?"1.xx.xx.xx (연습 예시)":"7.xx.xx.xx (연습 예시)");
const BIOS_FW = () => (SIM.fw&&SIM.fw.bios) || tsrv("BIOSVersionString") || "x.x.x (연습 예시)";
const SESS = () => SIM.sess || (SIM.sess=[{id:"58999",type:"SSH",user:"root",ip:"192.168.0.10",at:Date.now()-20*60000,me:true},{id:"43584",type:"GUI",user:"root",ip:"192.168.0.10",at:Date.now()-65*60000}]);
const mdy = ms => { const d=new Date(ms), p=n=>String(n).padStart(2,"0"); return `${p(d.getMonth()+1)}/${p(d.getDate())}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; };

Object.assign(RAC, {
  getsvctag(){ pre([SVCTAG()]); note("서비스태그만 한 줄로 나옵니다. 스크립트에서 서버를 구분할 때 씁니다."); },
  getractime(a){ const t=racTime(); pre([a.includes("-d")?t.d:t.txt]); note("iDRAC 의 현재 시각입니다. SEL·LC 로그 시각이 이상하면 먼저 이것과 NTP 설정(racadm get iDRAC.NTPConfigGroup)을 확인합니다."); },
  getled(){ pre([`LED State : ${RX.led()}`]); },
  setled(a){ const i=a.indexOf("-l"), v=i>=0?a[i+1]:null;
    if (v!=="0" && v!=="1"){ tprint("ERROR: 사용법 racadm setled -l &lt;0|1&gt;   (0 = 깜빡임 끔, 1 = 깜빡임 켬)","terr"); return; }
    SIM.led = v==="1" ? "Blinking" : "Not-Blinking"; simSave(); lcAdd("-","Audit","Informational",`(연습) System ID LED ${v==="1"?"on":"off"}`);
    pre([v==="1"?"RAC0907: System ID LED blink on.":"RAC0908: System ID LED blink off."]);
    note(v==="1"?"서버 앞·뒤의 파란 ID 버튼이 깜빡입니다. 데이터센터에서 '이 서버가 맞는지' 현장 기사에게 알려 줄 때 씁니다. 끝나면 racadm setled -l 0":"ID LED 깜빡임을 껐습니다."); },
  getremoteservicesstatus(){ const on=SIM.power==="ON";
    pre([`Server Status        : ${on?"Out of POST":"Powered Off"}`,`LC Status            : Ready`,`Real-time Status     : Ready`,`Overall Status       : Ready`]);
    note("원격 작업(BIOS 설정 작업·펌웨어 업데이트)을 걸기 전에 Lifecycle Controller 가 Ready 인지 보는 명령입니다. In Use · Reloading data 면 잠시 기다립니다."); },
  getssninfo(a){ const S=SESS(), u=(()=>{ const i=a.indexOf("-u"); return i>=0?a[i+1]:null; })(), rows=S.filter(s=>!u||s.user===u);
    if (a.includes("-A")){ pre(rows.map(s=>`"${s.id}" "${s.type}" "${s.user}" "${s.ip}" "${mdy(s.at)}"`)); return; }
    pre(["SSNID        Type   User       IP Address        Login Date/Time"].concat(rows.map(s=>`${s.id.padEnd(12)} ${s.type.padEnd(6)} ${s.user.padEnd(10)} ${s.ip.padEnd(17)} ${mdy(s.at)}`)));
    note("지금 iDRAC 에 붙어 있는 사람 목록입니다. 세션이 꽉 차서 접속이 안 될 때 racadm closessn -i &lt;SSNID&gt; 로 끊습니다(지금 쓰는 세션은 못 끊음)."); },
  closessn(a){ const S=SESS(), i=a.indexOf("-i"), uidx=a.indexOf("-u");
    let gone=[]; if (a.includes("-a")) gone=S.filter(s=>!s.me); else if (i>=0) gone=S.filter(s=>s.id===a[i+1]); else if (uidx>=0) gone=S.filter(s=>s.user===a[uidx+1]&&!s.me);
    else { tprint("ERROR: 사용법 racadm closessn -i &lt;SSNID&gt; | -u &lt;사용자&gt; | -a","terr"); return; }
    if (i>=0 && !gone.length){ tprint(`ERROR: Invalid session ID: ${esc(a[i+1])}`,"terr"); return; }
    if (gone.some(s=>s.me)){ tprint("ERROR: 지금 이 명령을 실행 중인 세션은 닫을 수 없습니다.","terr"); return; }
    SIM.sess=S.filter(s=>!gone.includes(s)); simSave(); tprint(`(연습) 세션 ${gone.length}개를 닫았습니다: ${esc(gone.map(s=>s.id).join(", ")||"없음")}`); },
  swinventory(){ const B="-------------------------------------------------------------------";
    const C=[["Integrated Dell Remote Access Controller","iDRAC.Embedded.1-1",IDRAC_FW()],["BIOS","BIOS.Setup.1-1",BIOS_FW()],
      [(storageRows("controllers").rows[0]?omPd(storageRows("controllers").rows[0]).g("Name","ProductName"):"PERC H755 Front"),"RAID.Integrated.1-1",(SIM.fw&&SIM.fw.perc)||"x.x.x (연습 예시)"],["Broadcom Adv. Dual 25Gb Ethernet - 00:00:5E:00:53:10","NIC.Integrated.1-1-1",(SIM.fw&&SIM.fw.nic)||"x.x.x (연습 예시)"]];
    pre(["-------------------------SOFTWARE INVENTORY------------------------"].concat(C.flatMap(([n,f,v])=>["ComponentType = FIRMWARE",`ElementName = ${n}`,`FQDD = ${f}`,`InstallationDate = 2026-11-02T10:14:52Z`,`Current Version = ${v}`,"HashValue = NA",B])));
    note("설치된 펌웨어 버전 목록입니다. 업데이트 전후로 비교하고, Dell 지원 사이트의 최신 버전과 맞춰 봅니다. 예) racadm swinventory | grep -A3 BIOS"); },
  license(a){ if ((a[0]||"view").toLowerCase()!=="view"){ tprint("ERROR: (연습) license import·export·delete 는 라이선스 파일이 필요해 여기서는 view 만 됩니다.","terr"); return; }
    pre(["iDRAC.Embedded.1","Status = OK","Device = iDRAC.Embedded.1","Device Description = iDRAC",`Unique Identifier = ${SVCTAG()}`,"License #1","Status = OK","Transaction ID = 5",`License Description = ${SRV&&SRV.gen>=17?"iDRAC10":"iDRAC9"} Enterprise License (연습 예시)`,"License Type = PERPETUAL","Entitlement ID = (연습 예시)",`License Bound = ${SVCTAG()}`,"Expiration = Not Applicable"]);
    note("가상 콘솔·가상 미디어·전력 기록 같은 기능은 Enterprise/Datacenter 라이선스가 있어야 합니다. 기능이 회색으로 막혀 있으면 이것부터 봅니다."); },
  ifconfig(){ const ip=IDRAC_IP(), m=racGet("iDRAC.IPv4.Netmask")||"255.255.255.0", bc=ip.replace(/\.\d+$/,".255");
    pre(["eth0      Link encap:Ethernet  HWaddr 00:00:5E:00:53:20",`          inet addr:${ip}  Bcast:${bc}  Mask:${m}`,"          UP BROADCAST RUNNING MULTICAST  MTU:1500  Metric:1","          RX packets:2550665 errors:0 dropped:0 overruns:0 frame:0","          TX packets:1843120 errors:0 dropped:0 overruns:0 carrier:0","          collisions:0 txqueuelen:1000","          RX bytes:272532097 (259.9 MiB)  TX bytes:198034411 (188.8 MiB)"]);
    note("iDRAC 자체의 네트워크 카드입니다(서버 OS 의 NIC 과 별개). errors·dropped 가 늘면 케이블·스위치 포트를 의심합니다."); },
  arp(){ const gw=racGet("iDRAC.IPv4.Gateway")||"192.168.0.1"; pre(["Address          HW Type   HW Address           Mask   Device",`${gw.padEnd(16)} Ether     00:00:5e:00:53:01    C      eth0`]); note("iDRAC 이 최근에 통신한 장비(주로 게이트웨이)의 MAC 주소 표입니다."); },
  ping(a){ const h=a.find(x=>!/^-/.test(x)); if (!h){ tprint("ERROR: 사용법 racadm ping &lt;IP주소&gt;","terr"); return; }
    const ok=/^(192\.168\.0\.\d+|127\.0\.0\.1)$/.test(h) || h===(racGet("iDRAC.IPv4.Gateway")||"192.168.0.1");
    if (!ok){ pre([`PING ${h} (${h}): 56 data bytes`,"",`--- ${h} ping statistics ---`,"1 packets transmitted, 0 packets received, 100% packet loss"]); note("(연습) 같은 망(192.168.0.x)만 응답하게 해 두었습니다. iDRAC 쪽에서 게이트웨이·NTP·SMTP 서버까지 길이 뚫렸는지 볼 때 씁니다."); return; }
    pre([`PING ${h} (${h}): 56 data bytes`,`64 bytes from ${h}: seq=0 ttl=64 time=0.412 ms`,"",`--- ${h} ping statistics ---`,"1 packets transmitted, 1 packets received, 0% packet loss","round-trip min/avg/max = 0.412/0.412/0.412 ms"]);
    note("iDRAC 에서 보낸 ping 입니다(서버 OS 의 ping 과 출발지가 다름). 알림 메일·SNMP 가 안 갈 때 iDRAC → 대상 서버 길을 확인합니다."); },
  traceroute(a){ const h=a.find(x=>!/^-/.test(x)); if (!h){ tprint("ERROR: 사용법 racadm traceroute &lt;IPv4주소&gt;","terr"); return; } const gw=racGet("iDRAC.IPv4.Gateway")||"192.168.0.1";
    pre([`traceroute to ${h} (${h}), 30 hops max, 40 byte packets`,` 1  ${gw} (${gw})  0.801 ms  0.246 ms  0.253 ms`].concat(h===gw?[]:[` 2  ${h} (${h})  1.204 ms  1.117 ms  1.098 ms`])); },
  getraclog(a){ const ci=a.indexOf("-c"), n=ci>=0?Math.max(1,parseInt(a[ci+1])||5):10;
    const base=[{seq:"4101",id:"USR0032",sev:"Information",time:"2026-12-14 09:20:11",msg:"The session for root from 192.168.0.10 using SSH is logged off.",args:["root","192.168.0.10","SSH"]},{seq:"4100",id:"USR0030",sev:"Information",time:"2026-12-14 09:00:12",msg:"Successfully logged in using root, from 192.168.0.10 and SSH.",args:["root","192.168.0.10","SSH"]}];
    const extra=(SIM.lc||[]).filter(r=>r.cat==="Audit").map((r,i)=>({seq:String(4102+i),id:r.id&&r.id!=="-"?r.id:"-",sev:r.sev==="Informational"?"Information":r.sev,time:String(r.time).replace("T"," "),msg:r.msg,args:[]}));
    const rows=[...extra.reverse(), ...base].slice(0,n);
    pre(rows.flatMap(r=>[`SeqNumber = ${r.seq}`,`Message ID = ${r.id}`,"Category = Audit","AgentID = RACLOG",`Severity = ${r.sev}`,`Timestamp = ${r.time}`,`Message = ${r.msg}`].concat(r.args.map((x,i)=>`Message Arg ${i+1} = ${x}`),["FQDD = iDRAC.Embedded.1","-------------------------------------------------------------------------------"])));
    note("iDRAC 자체 기록(로그인·로그아웃·설정 변경 같은 감사 기록)입니다. 누가 언제 접속했는지 볼 때 씁니다."); },
  coredump(){ pre(["There is no coredump currently available."]); note("iDRAC 펌웨어가 비정상 종료한 기록입니다. 있으면 Dell 지원에 TSR 과 함께 보냅니다."); },
  frontpanelerror(a){ const s=(a[0]||"").toLowerCase(); if (!/^(show|hide)$/.test(s)){ tprint("ERROR: 사용법 racadm frontpanelerror show|hide","terr"); return; }
    pre([`Front Panel Error—${s==="show"?"Show":"Hide"} Enabled.`]); note(s==="hide"?"앞면 LCD 에 떠 있는 오류 표시를 '확인함'으로 숨깁니다. 오류 자체가 고쳐지는 것은 아닙니다.":"앞면 LCD 에 오류를 다시 보이게 합니다."); },
  systemperfstatistics(a){ const s=(a[0]||"view");
    if (s.toLowerCase()==="view"){ pre(["[key = iDRAC.Embedded.1#SystemBoardCPUUsageStat]","[key = iDRAC.Embedded.1#SystemBoardIOUsageStat]","[key = iDRAC.Embedded.1#SystemBoardMEMUsageStat]","[key = iDRAC.Embedded.1#SystemBoardSYSUsageStat]"]); note("성능 사용률 센서 목록입니다. 하나를 골라 racadm systemperfstatistics iDRAC.Embedded.1#SystemBoardCPUUsageStat"); return; }
    if (/^peakreset$/i.test(s)){ pre(["RAC1163: The peak utilization value of Out-Of-Band performance monitoring sensor CPU Usage","is successfully reset."]); return; }
    if (!/^iDRAC\.Embedded\.1#SystemBoard(CPU|IO|MEM|SYS)UsageStat$/i.test(s)){ tprint(`ERROR: Invalid FQDD: ${esc(s)}`,"terr"); return; }
    const busy=typeof loadOn==="function"&&loadOn(), cpu=/CPU/i.test(s), cur=busy&&cpu?97:cpu?6:/MEM/i.test(s)?14:3, t=new Date().toString().slice(0,24);
    pre(["Minimum Readings",`Last Hour = 1% [At ${t}]`,`Last Day  = 0% [At ${t}]`,`Last Week = 0% [At ${t}]`,"Maximum Readings",`Last Hour = ${Math.max(cur,8)}% [At ${t}]`,`Last Day  = ${Math.max(cur,21)}% [At ${t}]`,`Last Week = ${Math.max(cur,38)}% [At ${t}]`,"Average Readings",`Last Hour = ${cur}%`,`Last Day  = ${Math.max(2,cur-2)}%`,`Last Week = 5%`,"Peak Readings",`Last Week ${Math.max(cur,38)}% [At ${t}]`]);
    note("OS 에 들어가지 않고 iDRAC 에서 CPU·메모리·I/O 사용률을 봅니다."+(busy&&cpu?" 지금 stress-ng 부하가 걸려 있어 CPU 사용률이 높습니다.":"")); },
  nicstatistics(a){ if (!a[0]){ pre(["NIC.Integrated.1-1-1 : Broadcom Adv. Dual 25Gb Ethernet - 00:00:5E:00:53:10","NIC.Integrated.1-2-1 : Broadcom Adv. Dual 25Gb Ethernet - 00:00:5E:00:53:11"]); note("NIC 하나를 골라 racadm nicstatistics NIC.Integrated.1-1-1"); return; }
    if (!/^NIC\.Integrated\.1-[12]-1$/i.test(a[0])){ tprint(`ERROR: Invalid FQDD: ${esc(a[0])}`,"terr"); return; }
    const up=/1-1-1$/.test(a[0]); pre([`Total Bytes Received: ${up?"918273645512":"0"}`,`Total Bytes Transmitted: ${up?"402918374650":"0"}`,`Total Unicast Bytes Received: ${up?"917002345120":"0"}`,`Total Multicast Bytes Received: ${up?"1022394":"0"}`,`Total Broadcast Bytes Received: ${up?"248998":"0"}`,`Total Unicast Bytes Transmitted: ${up?"402900001234":"0"}`]);
    note(up?"서버 OS 쪽 NIC 의 누적 송수신량을 iDRAC 에서 봅니다.":"이 포트는 케이블이 연결돼 있지 않아 0 입니다(ip a 의 eno12409np1 DOWN 과 같은 포트)."); },
  sslcertview(a){ const i=a.indexOf("-t"); if (a[i+1]!=="1"){ tprint("ERROR: (연습) 서버 인증서(-t 1)만 볼 수 있습니다. 예) racadm sslcertview -t 1","terr"); return; }
    const L=["Serial Number                     01","","Subject Information:","Country Code (CC)                 US","State (S)                         Texas","Locality (L)                      Round Rock","Organization (O)                  Dell Inc.","Organizational Unit (OU)          Remote Access Group","Common Name (CN)                  iDRAC Default certificate","","Issuer Information:","Country Code (CC)                 US","State (S)                         Texas","Locality (L)                      Round Rock","Organization (O)                  Dell Inc.","Organizational Unit (OU)          Remote Access Group","Common Name (CN)                  iDRAC Default certificate","","Valid From                        Nov  2 10:14:52 2026 GMT","Valid To                          Nov  2 10:14:52 2036 GMT"];
    pre(a.includes("-A")?L.filter(x=>x&&!/:$/.test(x)).map(x=>x.replace(/^.{34}/,"")):L); note("공장 기본 인증서(iDRAC Default certificate)라서 브라우저가 '안전하지 않음' 경고를 띄웁니다. 회사 인증서로 바꾸려면 sslcsrgen → 서명 → sslcertupload 순서입니다."); },
  remoteimage(a){ const R=SIM.rimg||{on:false};
    if (a.includes("-s")){ pre(R.on?["Remote File Share is Enabled","UserName",`Password`,`ShareName ${R.path}`]:["Remote File Share is Disabled","UserName","Password","ShareName"]); return; }
    if (a.includes("-d")){ SIM.rimg={on:false}; simSave(); pre(["Disable Remote File Started. Please check status using -s option to know","Remote File Share is ENABLED or DISABLED."]); return; }
    if (a.includes("-c")){ const li=a.indexOf("-l"), p=li>=0?a[li+1]:null; if (!p){ tprint("ERROR: 사용법 racadm remoteimage -c -l &lt;이미지 경로&gt; [-u 사용자 -p 암호]","terr"); return; }
      SIM.rimg={on:true, path:p.replace(/^'|'$/g,"")}; simSave(); tprint("(연습) 원격 이미지를 연결했습니다. 상태는 racadm remoteimage -s"); note("네트워크 공유(CIFS·NFS·HTTP)에 있는 ISO 를 서버에 가상 CD 로 꽂는 기능입니다. OS 재설치 때 씁니다. 실제 암호는 입력하지 마세요."); return; }
    tprint("ERROR: 사용법 racadm remoteimage -s | -c -l &lt;경로&gt; | -d","terr"); },
  racresetcfg(a){ Object.keys(SIM.set).filter(k=>/^iDRAC\./.test(k)&&!(a.includes("-f")&&/^iDRAC\.(IPv4|IPv4Static|NIC|Users)\./.test(k))).forEach(k=>delete SIM.set[k]); simSave();
    pre(["The RAC configuration has initiated restoration to factory defaults.","Wait up to a minute for this process to complete before accessing the RAC again."]);
    note("iDRAC 설정을 공장 초기값으로 되돌립니다(BIOS·OS 데이터는 그대로). 실제 장비에서는 IP·계정까지 초기화돼 원격 접속이 끊길 수 있어 현장에서만 씁니다. -f 는 이 연습에서 네트워크·계정을 남기는 것으로 흉내 냈습니다."); },
  clearpending(a){ const f=a[0]; if (!f){ tprint("ERROR: 사용법 racadm clearpending &lt;FQDD&gt;  예) racadm clearpending BIOS.Setup.1-1","terr"); return; }
    if (!/^BIOS\.Setup\.1-1$/i.test(f)){ tprint(`ERROR: (연습) BIOS.Setup.1-1 만 지원합니다.`,"terr"); return; }
    if (SIM.jobs.some(j=>j.kind==="bios"&&j.status!=="Completed")){ tprint("ERROR: (연습) 이미 예약된 BIOS 작업이 있어 대기값을 지울 수 없습니다. 먼저 racadm jobqueue delete -i &lt;JID&gt;","terr"); return; }
    const n=Object.keys(SIM.pend).length; if (!n){ tprint("ERROR: (연습) 지울 대기(Pending) 값이 없습니다.","terr"); return; }
    SIM.pend={}; simSave(); tprint(`(연습) BIOS.Setup.1-1 의 대기 값 ${n}개를 지웠습니다.`); note("racadm set 으로 바꿨지만 아직 작업을 안 만든 BIOS 값을 취소합니다. 잘못 바꿨을 때 재부팅 전에 되돌리는 방법입니다."); },
  testemail(a){ const i=a.indexOf("-i"), n=a[i+1]||"1";
    const ok=racGet(`iDRAC.EmailAlert.${n}.Enable`)==="Enabled" && racGet(`iDRAC.EmailAlert.${n}.Address`) && racGet("iDRAC.RemoteHosts.SMTPServerIPAddress");
    if (!ok){ tprint("ERROR: Unable to send test e-mail","terr"); note(`메일 알림 ${esc(n)}번이 아직 설정되지 않았습니다. racadm set iDRAC.EmailAlert.${esc(n)}.Enable Enabled · iDRAC.EmailAlert.${esc(n)}.Address 받는주소 · iDRAC.RemoteHosts.SMTPServerIPAddress SMTP서버 를 먼저 넣으세요.`); return; }
    pre(["Test e-mail sent successfully"]); note("(연습) 실제 메일은 보내지 않습니다. 실제 장비에서는 받은편지함·스팸함을 확인합니다."); },
  testtrap(a){ const i=a.indexOf("-i"), n=a[i+1]||"1";
    if (racGet(`iDRAC.SNMPAlert.${n}.State`)!=="Enabled" || !racGet(`iDRAC.SNMPAlert.${n}.Destination`)){ tprint("ERROR: Trap at specified index is not currently enabled.","terr"); note(`racadm set iDRAC.SNMPAlert.${esc(n)}.Destination &lt;SNMP 수신 서버 IP&gt; · iDRAC.SNMPAlert.${esc(n)}.State Enabled 를 먼저 설정하세요.`); return; }
    pre(["Test trap sent successfully."]); note("(연습) 실제 trap 은 보내지 않습니다. 모니터링 서버(Zabbix·PRTG 등)에 테스트 이벤트가 들어왔는지 확인합니다."); },
});
RAC.testalert=RAC.testtrap;
Object.assign(RHELP, {
  getsvctag:["racadm getsvctag","서비스태그만 출력합니다.","racadm getsvctag"],
  getractime:["racadm getractime [-d]","iDRAC 현재 시각. -d 는 YYYYMMDDhhmmss 형식.","racadm getractime"],
  getled:["racadm getled","시스템 ID LED 가 깜빡이는지 봅니다.","racadm getled"],
  setled:["racadm setled -l <0|1>","시스템 ID LED 깜빡임을 켜고(1) 끕니다(0). 현장에서 서버 찾을 때.","racadm setled -l 1\nracadm setled -l 0"],
  getremoteservicesstatus:["racadm getremoteservicesstatus","서버·Lifecycle Controller 가 원격 작업을 받을 준비(Ready)가 됐는지 봅니다.","racadm getremoteservicesstatus"],
  getssninfo:["racadm getssninfo [-u <사용자>] [-A]","iDRAC 에 접속 중인 세션 목록.","racadm getssninfo"],
  closessn:["racadm closessn -i <SSNID> | -u <사용자> | -a","세션을 끊습니다(지금 세션 제외).","racadm closessn -i 43584"],
  swinventory:["racadm swinventory","펌웨어·소프트웨어 버전 목록.","racadm swinventory"],
  license:["racadm license view","iDRAC 라이선스(Enterprise 등) 확인.","racadm license view"],
  ifconfig:["racadm ifconfig","iDRAC 네트워크 카드 상태.","racadm ifconfig"],
  arp:["racadm arp","iDRAC 의 ARP 표.","racadm arp"],
  ping:["racadm ping <IP>","iDRAC 에서 ping (OS 와 출발지가 다름).","racadm ping 192.168.0.1"],
  traceroute:["racadm traceroute <IPv4>","iDRAC 에서 경로 추적.","racadm traceroute 192.168.0.1"],
  getraclog:["racadm getraclog [-c <개수>] [-s <시작>]","iDRAC 감사 로그(로그인 등).","racadm getraclog -c 2"],
  coredump:["racadm coredump","iDRAC 비정상 종료 기록.","racadm coredump"],
  frontpanelerror:["racadm frontpanelerror show|hide","앞면 LCD 오류 표시 보이기·숨기기.","racadm frontpanelerror hide"],
  systemperfstatistics:["racadm systemperfstatistics view | <센서FQDD> | PeakReset <센서FQDD>","iDRAC 에서 CPU·메모리·I/O 사용률.","racadm systemperfstatistics view\nracadm systemperfstatistics iDRAC.Embedded.1#SystemBoardCPUUsageStat"],
  nicstatistics:["racadm nicstatistics [<NIC FQDD>]","NIC 송수신 통계.","racadm nicstatistics NIC.Integrated.1-1-1"],
  sslcertview:["racadm sslcertview -t 1 [-A]","iDRAC 웹 인증서 정보.","racadm sslcertview -t 1"],
  remoteimage:["racadm remoteimage -s | -c -l <경로> [-u -p] | -d","네트워크 공유 ISO 를 가상 CD 로 연결.","racadm remoteimage -s"],
  racresetcfg:["racadm racresetcfg [-f] [-all] [-rc]","iDRAC 설정 공장 초기화(현장 전용).","racadm racresetcfg"],
  clearpending:["racadm clearpending <FQDD>","작업 안 만든 대기(Pending) 값 취소.","racadm clearpending BIOS.Setup.1-1"],
  testemail:["racadm testemail -i <번호>","메일 알림 테스트.","racadm testemail -i 1"],
  testtrap:["racadm testtrap -i <번호>","SNMP trap 테스트.","racadm testtrap -i 1"],
  getsensorinfo:["racadm getsensorinfo","온도·팬·전원·전압 센서 상태.","racadm getsensorinfo"],
  hwinventory:["racadm hwinventory","부품 목록(CPU·메모리·디스크·NIC·PSU).","racadm hwinventory"],
  diagnostics:["racadm diagnostics run -m <0|1|2> -r <pwrcycle|graceful|forced>\nracadm diagnostics export -f <파일>","ePSA 하드웨어 진단 실행·결과 내보내기.","racadm diagnostics run -m 0 -r pwrcycle"],
});

/* ---- omreport 추가 항목 ---- */
OMREPORT.licenses=function(){ printLines(omKV([["Device Index","0"],["Device Status","Ok"],["Device",omIdrac()],["Device Description","iDRAC"],["Device ID",SVCTAG()],["License Index","0"],["Description",`${omIdrac()} Enterprise License (연습 예시)`],["Status","OK"],["Recommended Action","N/A"],["License Type","Perpetual"],["EntitlementID","(연습 예시)"],["Expiry Date","N/A"]])); };
OMREPORT.chassis=(orig=>function(a){ const s=(a[0]||"").toLowerCase(), S=SENS();
  if (s==="intrusion"){ const open=S.st&&S.st.intrusion&&S.st.intrusion!=="Ok"; printLines(["Intrusion Information",""].concat(omKV([["Health",open?"Critical":"Ok"],["Index","0"],["Status",open?"Critical":"OK"],["Probe Name","Intrusion"],["State",open?"Chassis is open":"Chassis is closed"]]))); note("서버 덮개가 열렸는지 감지하는 스위치입니다. 정비 뒤 덮개를 제대로 안 닫으면 경고가 남습니다."); return; }
  if (s==="leds"){ printLines(["Main System Chassis",""].concat(omKV([["Flash chassis identify LED state",RX.led()==="Blinking"?"On":"Off"],["Flash chassis identify LED timeout value","300"]]))); return; }
  if (s==="hwperformance"){ printLines(["Hardware Performance",""].concat(omKV([["Index","0"],["Probe Name","System Board Power Optimized"],["Status","Normal"],["Cause","[N/A]"]]))); note("전원·온도 때문에 CPU 성능을 강제로 낮췄는지(Degraded) 봅니다. Normal 이면 정상입니다."); return; }
  if (s==="bios"){ printLines(["BIOS Information",""].concat(omKV([["Manufacturer","Dell Inc."],["Version",BIOS_FW()],["Release Date","(연습 예시)"]]))); return; }
  if (s==="firmware"){ printLines(["Firmware Information",""].concat(omKV([["Name",omIdrac()],["Version",IDRAC_FW()],["Name","Lifecycle Controller"],["Version",IDRAC_FW()]]))); return; }
  if (s==="batteries"){ printLines(["Batteries",""].concat(omKV([["Index","0"],["Status","Ok"],["Probe Name","System Board CMOS Battery"],["Reading","Good"]]))); note("메인보드 CMOS 배터리입니다. 실패하면 전원을 뽑았을 때 BIOS 시간·설정이 날아갑니다."); return; }
  if (s==="volts"){ const V=["CPU1 VCORE PG","System Board 3.3V PG","System Board 5V AUX PG","CPU1 M23 VDDQ PG","System Board 1.05V PG"]; printLines(["Voltage Probes Information","","Main System Chassis Voltages: Ok",""].concat(V.flatMap((n,i)=>omKV([["Index",String(i)],["Status","Ok"],["Probe Name",n],["Reading","Good"]],10).concat([""])))); return; }
  if (s==="slots"){ printLines(["Slots Information",""].concat([["1","PCIe Slot 1","Empty","Unknown"],["2","PCIe Slot 2","BCM57414 NetXtreme-E 10Gb/25Gb (연습 예시)","x8"],["3","PCIe Slot 3","Empty","Unknown"]].flatMap(([i,id,ad,w])=>omKV([["Index",i],["Slot ID",id],["Adapter",ad],["Data Bus Width",w]],14).concat([""])))); return; }
  if (s==="pwrmonitoring"){ const busy=typeof loadOn==="function"&&loadOn(), w=busy?612:248; printLines(["Power Consumption Information",""].concat(omKV([["Index","0"],["Status","Ok"],["Probe Name","System Board Pwr Consumption"],["Reading",`${w} W`],["Warning Threshold","1764 W"],["Failure Threshold","1876 W"]],18),["","Amperage",""],omKV([["Location","PS1 Current 1"],["Reading",`${(w/2/220).toFixed(1)} A`],["Location","PS2 Current 2"],["Reading",`${(w/2/220).toFixed(1)} A`]],18),["","Power Tracking Statistics",""],omKV([["Statistic","System Peak Power"],["Measurement Start Time","(연습 예시)"],["Peak Reading","688 W"]],22)));
    note("서버가 지금 쓰는 전력입니다(라이선스가 있어야 값이 나옴)."+(busy?" stress-ng 부하 중이라 평소보다 높습니다.":"")+" 랙 전원 용량 계산에 씁니다."); return; }
  if (s==="frontpanel"){ printLines(["Front Panel",""].concat(omKV([["Power Button","Enabled"],["NMI Button","Disabled"],["LCD Security Access","View"]]))); return; }
  return orig(a); })(OMREPORT.chassis);
OMREPORT.system=(orig=>function(a){ const s=(a[0]||"").toLowerCase();
  if (s==="thrmshutdown"){ printLines([`Thermal protect shutdown severity: ${SIM.thrm||"disabled"}`]); note("온도 경고·실패 때 OS 를 자동으로 끌지 정하는 값입니다. 바꾸기: omconfig system thrmshutdown severity=warning|failure|disabled"); return; }
  if (s==="operatingsystem"){ printLines(["Operating System Information",""].concat(omKV([["Operating System","Ubuntu 24.04.1 LTS"],["Operating System Version","Linux 6.8.0-49-generic"],["System Time",new Date().toString().slice(0,24)],["System Bootup Time",new Date(SIM.bootAt).toString().slice(0,24)]]))); return; }
  if (s==="recovery"){ printLines(["Recovery Information",""].concat(omKV([["Hung OS Recovery Action","None"],["Timeout Seconds","480"]]))); note("OS 가 멈췄을 때 자동 재부팅할지(워치독)입니다. 이 값은 OMSA 서비스가 살아 있어야 동작합니다."); return; }
  return orig(a); })(OMREPORT.system);
OMREPORT.storage=(orig=>function(a){ const s=(a[0]||"").toLowerCase();
  if (s && OM().inst && !APT().pk["srvadmin-storage-cli"]){ ERRF=true; tprint(`Error! Invalid command: ${esc(a[0])}`,"terr"); omHint("(연습) 스토리지 구성요소(srvadmin-storageservices)가 설치되지 않았습니다 → apt install -y srvadmin-storageservices"); return; }
  if (s==="enclosure"){ printLines(["List of Enclosures on Controller "+((storageRows("controllers").rows[0]&&omPd(storageRows("controllers").rows[0]).g("Name","ProductName"))||"PERC"),""].concat(omKV([["ID","0:1"],["Status","Ok"],["Name","Backplane"],["State","Ready"],["Connector","0"],["Slot Count","8"]],11))); return; }
  if (s==="globalinfo"){ printLines(["Global Information",""].concat(omKV([["Hot spare Protection Policy","Disabled"],["Smart Thermal Shutdown","Not Applicable"]],28))); return; }
  if (s==="connector"){ if (!a.some(x=>/^controller=0$/i.test(x))){ ERRF=true; tprint("Error! controller= 값이 필요합니다. 예) omreport storage connector controller=0","terr"); return; }
    printLines(["List of Connectors on Controller",""].concat(omKV([["ID","0"],["Status","Ok"],["Name","Connector 0"],["State","Ready"],["Connector Type","Not Applicable"],["Termination","Not Applicable"],["SCSI Rate","Not Applicable"]],14))); return; }
  return orig(a); })(OMREPORT.storage);
const OM_HELP2=["  omreport licenses","  omreport system [operatingsystem|thrmshutdown|recovery]","  omreport chassis [intrusion|leds|bios|firmware|batteries|volts|slots|pwrmonitoring|hwperformance|frontpanel]","  omreport storage [enclosure|globalinfo|connector controller=0]","","omconfig 예)","  omconfig chassis biossetup attribute=LogicalProc setting=Disabled","  omconfig chassis leds led=identify flash=on time-out=300","  omconfig storage pdisk action=blink controller=0 pdisk=0:1:2","  omconfig system esmlog action=clear","  omconfig system thrmshutdown severity=warning"];
OM_HELP.push(...OM_HELP2);

/* ---- omconfig 추가: 로그 지우기 · ID LED · 디스크 LED 깜빡이기 · 온도 종료 설정 ---- */
CMDS.omconfig=(orig=>function(a){
  const kv=Object.fromEntries(a.filter(x=>x.includes("=")).map(x=>{ const i=x.indexOf("="); return [x.slice(0,i).toLowerCase(), x.slice(i+1)]; }));
  const lv=(a[0]||"").toLowerCase(), ob=(a[1]||"").toLowerCase();
  const mine=(lv==="system"&&/^(esmlog|alertlog|cmdlog|thrmshutdown)$/.test(ob)) || (lv==="chassis"&&ob==="leds") || (lv==="storage"&&ob==="pdisk"&&/^(blink|unblink)$/i.test(kv.action||""));
  if (!a.length){ orig(a); if (OM().inst&&OM().path&&OM().svc) printLines(["","추가로 쓸 수 있는 omconfig:"].concat(OM_HELP2.slice(6))); return; }
  if (!mine) return orig(a);
  if (!omReady("omconfig")) return;
  if (lv==="system" && /^(esmlog|alertlog|cmdlog)$/.test(ob)){ if (kv.action!=="clear"){ ERRF=true; tprint(`Error! 사용법: omconfig system ${ob} action=clear`,"terr"); return; }
    if (ob==="esmlog") omCapture(()=>RAC.clrsel([]));
    tprint(`(연습) ${ob} 를 지웠습니다.`); note(ob==="esmlog"?"ESM 로그 = iDRAC SEL 이라 racadm clrsel 과 같은 효과입니다. 장애 원인을 다 보고 TSR 을 받아 둔 뒤에만 지우세요.":"OMSA 자체 기록을 지웠습니다."); return; }
  if (lv==="system" && ob==="thrmshutdown"){ const v=(kv.severity||"").toLowerCase(); if (!/^(disabled|warning|failure)$/.test(v)){ ERRF=true; tprint("Error! severity=disabled|warning|failure","terr"); return; }
    SIM.thrm=v; simSave(); tprint(`(연습) 온도 보호 종료를 ${v} 로 설정했습니다.`); return; }
  if (lv==="chassis" && ob==="leds"){ if ((kv.led||"").toLowerCase()!=="identify" || !/^(on|off)$/i.test(kv.flash||"")){ ERRF=true; tprint("Error! 사용법: omconfig chassis leds led=identify flash=on|off [time-out=&lt;초&gt;]","terr"); return; }
    const on=/^on$/i.test(kv.flash); SIM.led=on?"Blinking":"Not-Blinking"; simSave(); tprint(`(연습) 시스템 ID LED 깜빡임을 ${on?"켰":"껐"}습니다.`); note("racadm setled -l 1/0 과 같은 동작을 OS 안에서 합니다."); return; }
  if (lv==="storage" && ob==="pdisk" && /^(blink|unblink)$/i.test(kv.action||"")){
    if (kv.controller!=="0" || !/^0:1:\d+$/.test(kv.pdisk||"")){ ERRF=true; tprint("Error! 사용법: omconfig storage pdisk action=blink controller=0 pdisk=0:1:&lt;슬롯&gt;   (ID 는 omreport storage pdisk controller=0 의 ID 줄)","terr"); return; }
    const bay=kv.pdisk.split(":")[2], exists=storageRows("pdisks").rows.some((x,i)=>((x.fqdd.match(/Disk\.Bay\.(\d+)/)||[])[1]||String(i))===bay);
    if (!exists){ ERRF=true; tprint(`Error! Invalid pdisk value: ${esc(kv.pdisk)}`,"terr"); return; }
    tprint(`(연습) 물리 디스크 ${esc(kv.pdisk)} 의 LED 깜빡임을 ${/^blink$/i.test(kv.action)?"켰":"껐"}습니다.`); note("디스크 교체 전에 어떤 칸의 디스크인지 현장에서 눈으로 찾게 해 줍니다. 교체가 끝나면 action=unblink 로 끕니다. iDRAC 웹에서도 같은 기능(Blink)이 있습니다."); return; }
  return orig(a);
})(CMDS.omconfig);

/* ---- 레슨 18: 현장에서 자주 쓰는 racadm·omreport 명령 ---- */
LESSONS.push(
 {t:"현장 명령 더 보기 — 서버 찾기 · 세션 · 펌웨어 · 사용률", intro:"데이터센터 현장과 원격 점검에서 자주 쓰는 racadm 하위 명령입니다. 출력 형식은 Dell RACADM 안내서 예시를 따릅니다.", s:[
  {g:"서비스태그만 뽑아 보세요", c:"racadm getsvctag", ok:x=>rac(x,"getsvctag"), tip:"스크립트로 여러 서버를 돌 때 서버 구분용으로 씁니다."},
  {g:"현장 기사가 서버를 찾도록 ID LED 를 깜빡이세요", c:"racadm setled -l 1", ok:x=>rac(x,"setled")&&SIM.led==="Blinking", tip:"서버 앞·뒤 파란 ID 등이 깜빡입니다. 랙에 같은 모델이 줄지어 있을 때 필수입니다."},
  {g:"LED 상태를 확인하세요", c:"racadm getled", ok:x=>rac(x,"getled"), tip:"LED State : Blinking 이면 켜진 것입니다."},
  {g:"지금 iDRAC 에 붙어 있는 세션을 보세요", c:"racadm getssninfo", ok:x=>rac(x,"getssninfo"), tip:"세션이 꽉 차 접속이 안 되면 racadm closessn -i &lt;SSNID&gt; 로 끊습니다."},
  {g:"설치된 펌웨어 버전을 보세요", c:"racadm swinventory", ok:x=>rac(x,"swinventory"), tip:"업데이트 전후 비교, Dell 최신 버전과 대조할 때 씁니다."},
  {g:"OS 에 들어가지 않고 CPU 사용률을 보세요", c:"racadm systemperfstatistics iDRAC.Embedded.1#SystemBoardCPUUsageStat", ok:x=>rac(x,"systemperfstatistics")&&x.ok&&/CPU/i.test(x.raw), tip:"최근 1시간·1일·1주 최소·최대·평균이 나옵니다."},
  {g:"iDRAC 에서 게이트웨이까지 길이 뚫렸는지 보세요", c:"racadm ping 192.168.0.1", ok:x=>rac(x,"ping"), tip:"알림 메일·SNMP 가 안 갈 때 iDRAC 쪽 네트워크부터 확인합니다."},
  {g:"누가 언제 iDRAC 에 접속했는지 최근 2개만 보세요", c:"racadm getraclog -c 2", ok:x=>rac(x,"getraclog"), tip:"로그인·로그아웃 같은 감사 기록입니다."},
  {g:"ID LED 를 다시 끄세요", c:"racadm setled -l 0", ok:x=>rac(x,"setled")&&SIM.led!=="Blinking", tip:"수료! 작업이 끝나면 LED 를 꺼 두어야 다음 사람이 헷갈리지 않습니다."},
 ]});
