/* ===================== 터미널 실습 12: 장애 대응 훈련 (랜덤 시나리오 · 실제형 로그 · 현장 조치 hw · 채점) ===================== */
/* 형식 근거: bnxt_en "NIC Link is Up, 25000 Mbps full duplex, Flow control: none" · "NIC Link is Down" (Oracle KB 2752165.1, Proxmox·Dell 커뮤니티 로그)
   megaraid_sas "State change on PD 03(e0x40/s3) from ONLINE(18) to FAILED(11)" (리눅스 megaraid_sas.h 상태 코드, FreeBSD mrsas 로그)
   ethtool -m "Receiver signal average optical power" · "Laser rx power low warning" (ethtool sfpdiag.c, NVIDIA Cumulus 문서)
   iDRAC SEL "The power input for power supply 2 is lost."(PSU0003) · "Power supply redundancy is lost."(RDU0012) (Dell KB 000176856)
   그 밖의 문구(EDAC·OOM·journald·chronyd·kvm·sshd 등)는 리눅스에서 흔히 보는 모양을 따른 연습용이며 수치는 모두 예시. */

/* ---------- 1. 로그 엔진: 실제 서버처럼 태그·레벨·파일별로 ---------- */
const DR_HOST="dell-server";
const drRH=()=>typeof ISRH==="function"&&ISRH();
const KVER=()=>drRH()&&typeof RH_K!=="undefined"?RH_K:"6.8.0-49-generic";
function drTrim(){ if (SIM.msgs.length>800) SIM.msgs.splice(0, SIM.msgs.length-800); }
function osLog(tag, msg, o){ o=o||{}; SIM.msgs=SIM.msgs||[]; SIM.msgs.push({t:o.t||Date.now(), s:`${tag}: ${msg}`, k:tag==="kernel", lv:o.lv==null?6:o.lv, f:o.f||"sys", dr:SIM.dr?1:0}); if (o.t) SIM.msgs.sort((a,b)=>a.t-b.t); drTrim(); }
const kLog=(msg, lv, t)=>osLog("kernel", msg, {lv:lv==null?6:lv, t});
sysLog=function(t){ SIM.msgs=SIM.msgs||[]; SIM.msgs.push({t:Date.now(), s:t, k:/^kernel:/.test(t), lv:/error|fail|critical/i.test(t)?3:6, f:"sys", dr:SIM.dr?1:0}); drTrim(); };
function isoTs(ms){ const d=new Date(ms), p=(n,w)=>String(n).padStart(w||2,"0"), o=-d.getTimezoneOffset();
  return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(),3)}${p(Math.floor(ms/7)%1000,3)}${o>=0?"+":"-"}${p(Math.abs(o)/60|0)}:${p(Math.abs(o)%60)}`; }
function bootMsgs(b){ if (!b) return []; const rh=drRH(), L=[], amd=ISAMD();
  const a=(dt,tag,msg,lv,f)=>L.push({t:b+dt, s:`${tag}: ${msg}`, k:tag==="kernel", lv:lv==null?6:lv, f:f||"sys"});
  a(0,"kernel",`Linux version ${KVER()} (${rh?"mockbuild@x86-64-01.build.eng.rdu2.redhat.com":"buildd@lcy02-amd64-001"}) (연습)`,5);
  a(1,"kernel",`DMI: Dell Inc. PowerEdge ${MODEL()}/(연습), BIOS (연습)`);
  a(1800,"kernel",amd?"EDAC MC0: Giving out device to module amd64_edac controller F19h: DEV 0000:00:18.3 (INTERRUPT)":"EDAC MC0: Giving out device to module skx_edac controller Skylake Socket#0 IMC#0: DEV 0000:7e:0c.0 (INTERRUPT)");
  a(3100,"kernel","megaraid_sas 0000:4b:00.0: FW now in Ready state");
  a(3400,"kernel","bnxt_en 0000:31:00.0 eth0: Broadcom BCM57414 NetXtreme-E 10Gb/25Gb RDMA Ethernet Controller found at mem 9c010000, node addr 00:00:5e:00:53:10");
  a(3500,"kernel","bnxt_en 0000:31:00.0 eno12399np0: renamed from eth0");
  a(5200,"systemd[1]",rh?"Started sshd.service - OpenSSH server daemon.":"Started ssh.service - OpenSSH server daemon.");
  a(5400,"chronyd[845]","chronyd version 4.5 starting (+CMDMON +NTP +REFCLOCK +RTC +PRIVDROP +SCFILTER +SIGND +ASYNCDNS +NTS +SECHASH +IPV6 +DEBUG)");
  a(5900,"NetworkManager[901]",`<info>  [${((b+5900)/1000).toFixed(4)}] device (eno12399np0): carrier: link connected`);
  a(6000,"kernel","bnxt_en 0000:31:00.0 eno12399np0: NIC Link is Up, 25000 Mbps full duplex, Flow control: none");
  a(6001,"kernel","bnxt_en 0000:31:00.0 eno12399np0: EEE is not active");
  a(6002,"kernel","bnxt_en 0000:31:00.0 eno12399np0: FEC autoneg off encoding: Clause 108 RS(528,514)");
  a(6400,"NetworkManager[901]",`<info>  [${((b+6400)/1000).toFixed(4)}] device (eno12399np0): Activation: successful, device activated.`);
  a(9000,"chronyd[845]","Selected source 203.0.113.10 (pool.ntp.org)");
  a(9500,"systemd[1]","Reached target multi-user.target - Multi-User System.");
  a(300000,"sshd[2201]","Accepted password for engineer from 192.168.0.10 port 52114 ssh2",6,"auth");
  a(300100,"systemd-logind[880]","New session 1 of user engineer.");
  return L; }
function noiseMsgs(b){ const L=[], now=Date.now(), rh=drRH(); let t=Math.max(b+600000, now-10*3600000); t=t-t%3600000+17*60000;
  for (; t<now; t+=3600000){ const pid=3000+((t/3600000|0)%5000);
    L.push(rh?{t, s:`CROND[${pid}]: (root) CMD (run-parts /etc/cron.hourly)`, lv:6, f:"cron"}:{t, s:`CRON[${pid}]: (root) CMD (   cd / && run-parts --report /etc/cron.hourly)`, lv:6, f:"sys"});
    if (rh && (t/3600000|0)%3===0) L.push({t:t+40000, s:"systemd[1]: Starting dnf-makecache.service - dnf makecache...", lv:6, f:"sys"},{t:t+52000, s:`dnf[${pid+7}]: Metadata cache created.`, lv:6, f:"sys"},{t:t+52100, s:"systemd[1]: Finished dnf-makecache.service - dnf makecache.", lv:6, f:"sys"}); }
  return L; }
function allMsgs(){ SIM.msgs=SIM.msgs||[];
  const own=SIM.msgs.filter(m=>!/\(재부팅\)$/.test(m.s)).map(m=>({...m, k:m.k||/^kernel:/.test(m.s), f:m.f||"sys", lv:m.lv==null?6:m.lv}));
  return bootMsgs(SIM.prevBootAt).concat(bootMsgs(SIM.bootAt), noiseMsgs(SIM.bootAt), own).sort((a,b)=>a.t-b.t); }
const fmtC=m=>`${tstamp(m.t)} ${DR_HOST} ${m.s}`, fmtI=m=>`${isoTs(m.t)} ${DR_HOST} ${m.s}`;
function logFile(kind){ const g=(DF().rsys)||null; let L=allMsgs().filter(m=>!g||m.t<g.from||(g.to&&m.t>=g.to));
  if (kind==="kern") L=L.filter(m=>m.k); else if (kind==="secure"||kind==="auth") L=L.filter(m=>m.f==="auth"); else if (kind==="cron") L=L.filter(m=>m.f==="cron"); else L=L.filter(m=>m.f==="sys");
  return L.map(/^(messages|secure|cron)$/.test(kind)?fmtC:fmtI); }
logLines=function(){ return logFile(drRH()?"messages":"syslog"); };
addSysFS=(orig=>function(root){ orig(root); const lg=walkAbs("/var/log", root); if (!lg||lg.file) return;
  lg.kids=lg.kids.filter(k=>!/^(messages|syslog|kern\.log|auth\.log|secure|cron|dmesg)$/.test(k.name));
  const f=(n,fn)=>mkTxt(lg,n,fn);
  if (drRH()){ f("messages",()=>logFile("messages").join("\n")); f("secure",()=>logFile("secure").join("\n")); f("cron",()=>logFile("cron").join("\n")); }
  else { f("syslog",()=>logFile("syslog").join("\n")); f("kern.log",()=>logFile("kern").join("\n")); f("auth.log",()=>logFile("auth").join("\n")); }
  f("dmesg",()=>DMESG().join("\n")); })(addSysFS);
const dTs=ms=>{ const d=new Date(ms), p=n=>String(n).padStart(2,"0"); return `${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getDay()]} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getMonth()]} ${String(d.getDate()).padStart(2," ")} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())} ${d.getFullYear()}`; };
DMESG=function(o){ o=o||{}; const b=SIM.bootAt;
  return allMsgs().filter(m=>m.k&&m.t>=b&&(!o.lv||o.lv(m.lv))).map(m=>{ const s=m.s.replace(/^kernel:\s*/,""); return o.T?`[${dTs(m.t)}] ${s}`:`[${((m.t-b)/1000).toFixed(6).padStart(12)}] ${s}`; }); };
const LVN={emerg:0,alert:1,crit:2,err:3,warning:4,warn:4,notice:5,info:6,debug:7};
CMDS.dmesg=function(a){ const T=a.some(x=>/^-[a-zA-Z]*T$|^--ctime$/.test(x)); const li=a.findIndex(x=>/^(-l|--level)$/.test(x)); const lvs=li>=0?a[li+1]:((a.find(x=>/^--level=/.test(x))||"").split("=")[1]);
  let lv=null; if (lvs){ const want=String(lvs).split(",").map(s=>LVN[s.trim()]).filter(x=>x!=null); lv=v=>want.includes(v); }
  printLines(DMESG({T, lv}));
  if (!SIM.drNoteDm){ SIM.drNoteDm=1; note("dmesg = 커널 메시지(부팅 후 몇 초인지 [초]). -T 사람이 읽는 시각 · -l err,warn 오류·경고만 · | grep -i 단어. 재부팅하면 지워지므로 이전 부팅은 journalctl -k -b -1 로 봅니다."); } };
CMDS.journalctl=function(a){ const has=x=>a.includes(x), val=x=>{ const i=a.indexOf(x); return i>=0?a[i+1]:null; };
  let L=allMsgs(); const b=SIM.bootAt, pb=SIM.prevBootAt||0, bi=a.indexOf("-b");
  if (bi>=0){ if (/^-1$/.test(a[bi+1]||"")){ if (!pb){ ERRF=true; tprint("Data from the specified boot (-1) is not available: No such boot ID in journal","terr"); return; } L=L.filter(m=>m.t<b&&m.t>=pb); } else L=L.filter(m=>m.t>=b); }
  if (has("-k")||has("--dmesg")){ L=L.filter(m=>m.k&&(bi>=0||m.t>=b)); }
  const p=val("-p")||((a.find(x=>/^--priority=/.test(x))||"").split("=")[1]); if (p){ const mx=/^\d$/.test(p)?+p:LVN[p]; if (mx!=null) L=L.filter(m=>m.lv<=mx); }
  const u=(val("-u")||"").replace(/\.service$/,""); if (u){ const al=u==="chrony"||u==="chronyd"?"chronyd":u==="ssh"||u==="sshd"?"sshd":u, re=new RegExp(`^(${al}|${u})(\\[\\d+\\])?:`); L=L.filter(m=>re.test(m.s)||(/^systemd\[1\]:/.test(m.s)&&new RegExp(`\\b(${al}|${u})\\.service`).test(m.s))); }
  const g=val("-g")||val("--grep"); if (g){ let re; try{ re=new RegExp(g,"i"); }catch(e){ re=null; } if (re) L=L.filter(m=>re.test(m.s)); }
  const si=val("--since"); if (si){ const now=Date.now(), d0=new Date(); d0.setHours(0,0,0,0); let t=null, m;
    if (/^today$/.test(si)) t=d0.getTime(); else if (/^yesterday$/.test(si)) t=d0.getTime()-86400000; else if ((m=si.match(/^-?(\d+)\s*(h|hour|hours|min|minutes|m|d|day|days)( ago)?$/))) t=now-(+m[1])*({h:3600,hour:3600,hours:3600,min:60,minutes:60,m:60,d:86400,day:86400,days:86400}[m[2]])*1000; else { const x=Date.parse(si.replace(" ","T")); if (!isNaN(x)) t=x; }
    if (t!=null) L=L.filter(m2=>m2.t>=t); }
  if (has("-r")||has("--reverse")) L=L.slice().reverse();
  const ni=a.indexOf("-n"); if (ni>=0) L=L.slice(-(parseInt(a[ni+1])||10)); else if (has("-e")) L=L.slice(-40); else if (has("-f")) L=L.slice(-10);
  const out=[]; let last=null; L.forEach(m=>{ const bt=m.t>=b?b:pb; if (last!==null&&bt!==last) out.push(`-- Boot ${(bt/1000|0).toString(16)}${"7c1e9a"} --`); last=bt; out.push(fmtC(m)); });
  printLines(out.length?out:["-- No entries --"]);
  if (has("-f")) note("(연습) -f 는 실시간으로 계속 보여 주는 옵션입니다(Ctrl+C 로 종료). 여기서는 마지막 10줄만 찍습니다.");
  else if (!SIM.drNoteJc){ SIM.drNoteJc=1; note("자주 쓰는 조합: journalctl -p err -b (이번 부팅의 오류만) · -k (커널) · -u 서비스명 · --since \"1 hour ago\" · -b -1 (직전 부팅 — 갑자기 재부팅된 서버를 볼 때)."); } };
OFF_OK.push("drill","hw");
runCmd=(orig=>function(raw){ const r=orig.apply(this, arguments); try{
  const s=String(raw||"").trim();
  if (ERRF && /\/var\/log\/messages/.test(s) && !drRH()) omHint("Ubuntu 에는 /var/log/messages 가 없습니다 → /var/log/syslog (커널만: /var/log/kern.log · 로그인: /var/log/auth.log). RHEL 은 /var/log/messages · /var/log/secure.");
  else if (ERRF && /\/var\/log\/(syslog|auth\.log|kern\.log)/.test(s) && drRH()) omHint("RHEL 에는 /var/log/syslog 가 없습니다 → /var/log/messages (로그인 기록은 /var/log/secure).");
}catch(e){} return r; })(runCmd);
doReboot=(orig=>function(kind, quiet){ if (!REBOOTING){ if (SIM.dr) drOnReboot(kind); SIM.prevBootAt=SIM.bootAt;
  if (kind==="reboot"){ osLog("systemd[1]","Stopping session-1.scope - Session 1 of User engineer..."); osLog("systemd[1]","Stopped target multi-user.target - Multi-User System."); osLog("systemd-shutdown[1]","Syncing filesystems and block devices."); } }
  return orig(kind, quiet); })(doReboot);
doHalt=(orig=>function(g){ if (!REBOOTING && SIM.dr) drOnReboot("halt"); return orig(g); })(doHalt);

/* ---------- 2. 네트워크 모델 (광 모듈 수치·오류 카운터·링크 끊김) ---------- */
const NIF=["eno12399np0","eno12409np1"];
function NET(){ if (!SIM.net) SIM.net={p:[{link:1,speed:25000,mtu:1500,rx:-2.4,tx:-2.2,bias:7.2,mt:36.5,crcR:0,crc0:0,t0:Date.now(),flap:0,flapR:0,mod:"25G"},{link:0,speed:0,mtu:1500,rx:-40,tx:-40,bias:0,mt:0,crcR:0,crc0:0,t0:Date.now(),flap:0,flapR:0,mod:""}], gw:1}; return SIM.net; }
const nxPort=s=>{ s=String(s||"").toLowerCase(); return /^(1|p1|port1|eno12399np0)$/.test(s)?0:/^(2|p2|port2|eno12409np1)$/.test(s)?1:-1; };
const nxUp=p=>!!(p.link&&p.admin!==0);
const nxCrc=p=>p.crc0+Math.floor(Math.max(0,Date.now()-p.t0)/1000*p.crcR);
const netBase=()=>{ const n=SIM.net; if (!n) return true; const p=n.p[0]; return nxUp(p)&&p.speed===25000&&p.mtu===1500&&n.gw&&!p.crcR&&!p.flapR; };
const mW=d=>Math.pow(10,d/10), dbm=d=>`${mW(d).toFixed(4)} mW / ${d.toFixed(2)} dBm`;
function nxResetErr(p){ p.crc0=nxCrc(p); p.crcR=0; p.t0=Date.now(); p.flapR=0; }
function nicFlap(){ const t=Date.now(), n=NIF[0];
  kLog(`bnxt_en 0000:31:00.0 ${n}: NIC Link is Down`, 6, t-2600); osLog("NetworkManager[901]",`<info>  [${((t-2590)/1000).toFixed(4)}] device (${n}): carrier: link disconnected (deferring action for 4 seconds)`,{t:t-2590});
  kLog(`bnxt_en 0000:31:00.0 ${n}: NIC Link is Up, ${NET().p[0].speed} Mbps full duplex, Flow control: none`, 6, t-400); osLog("NetworkManager[901]",`<info>  [${((t-390)/1000).toFixed(4)}] device (${n}): carrier: link connected`,{t:t-390}); }
const ipLink=(i,p)=>{ const up=nxUp(p); return `${i+2}: ${NIF[i]}: <${up?"BROADCAST,MULTICAST,UP,LOWER_UP":(p.admin===0?"BROADCAST,MULTICAST":"NO-CARRIER,BROADCAST,MULTICAST,UP")}> mtu ${p.mtu} state ${up?"UP":"DOWN"}`; };
CMDS.ip=(orig=>function(a){ const w=a.filter(x=>!/^-/.test(x)), sub=(w[0]||"").toLowerCase(), n=NET(), st=a.includes("-s");
  if (/^(l|link)$/.test(sub) && w[1]==="set"){ const r=w.slice(2).filter(x=>x!=="dev"), i=nxPort(r[0]);
    if (i<0){ ERRF=true; tprint(`Cannot find device "${esc(r[0]||"")}"`,"terr"); return; }
    const p=n.p[i], mi=r.indexOf("mtu");
    if (mi>=0){ const v=parseInt(r[mi+1]); if (!(v>=68&&v<=9600)){ ERRF=true; tprint(`Error: argument "${esc(r[mi+1]||"")}" is wrong: Invalid "mtu" value`,"terr"); return; }
      p.mtu=v; osLog("NetworkManager[901]",`<info>  [${(Date.now()/1000).toFixed(4)}] device (${NIF[i]}): mtu changed to ${v}`); note(`MTU 를 ${v} 로 바꿨습니다. ip 명령은 재부팅하면 원래대로 돌아갑니다 — 계속 쓰려면 nmcli con mod ${NIF[i]} 802-3-ethernet.mtu ${v} (RHEL) 또는 netplan 설정에도 넣어야 합니다.`); }
    if (r.includes("down")){ p.admin=0; kLog(`bnxt_en 0000:31:00.0 ${NIF[i]}: NIC Link is Down`); }
    if (r.includes("up")){ p.admin=1; }
    simSave(); return; }
  if (/^(r|route)$/.test(sub) && /^(add|replace)$/.test(w[1]||"")){ const gi=w.indexOf("via");
    if (w[2]==="default" && gi>0){ const gw=w[gi+1]; if (gw!=="192.168.0.1"){ ERRF=true; tprint("Error: Nexthop has invalid gateway.","terr"); omHint("이 서버 대역(192.168.0.0/24)의 게이트웨이는 192.168.0.1 입니다(연습)."); return; }
      if (n.gw && w[1]==="add"){ ERRF=true; tprint("RTNETLINK answers: File exists","terr"); return; } n.gw=1; simSave(); note("기본 게이트웨이를 넣었습니다. ip route 는 재부팅하면 사라지므로 nmcli con mod <연결> ipv4.gateway 192.168.0.1 (RHEL) / netplan 에도 넣어 둡니다."); return; }
    ERRF=true; tprint("(연습) 사용법: ip route add default via 192.168.0.1","terr"); return; }
  if (/^(l|link)$/.test(sub) && st){ const L=["1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 state UNKNOWN","    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00","    RX:  bytes packets errors dropped  missed   mcast","      84213     812      0       0       0       0","    TX:  bytes packets errors dropped carrier collsns","      84213     812      0       0       0       0"];
    n.p.forEach((p,i)=>{ const sec=(Date.now()-SIM.bootAt)/1000|0, rxp=i?0:sec*4210, txp=i?0:sec*3120, crc=i?0:nxCrc(p);
      L.push(ipLink(i,p),`    link/ether 00:00:5e:00:53:1${i} brd ff:ff:ff:ff:ff:ff`,"    RX:      bytes   packets errors dropped  missed   mcast",`    ${String(rxp*1180).padStart(11)} ${String(rxp).padStart(9)} ${String(crc).padStart(6)} ${String(crc?Math.floor(crc/3):0).padStart(7)}       0 ${String(i?0:sec/9|0).padStart(7)}`,"    TX:      bytes   packets errors dropped carrier collsns",`    ${String(txp*760).padStart(11)} ${String(txp).padStart(9)}      0       0 ${String(i?0:p.flap).padStart(7)}       0`); });
    printLines(L); note("RX errors(수신 오류)·carrier(링크 끊김 횟수)가 늘고 있으면 케이블·광 모듈 쪽을 의심합니다. 몇 번 쳐서 숫자가 커지는지 비교하세요."); return; }
  if (netBase() || !/^(a|addr|address|l|link|r|route)$/.test(sub)) return orig(a);
  const p=n.p[0], up=nxUp(p);
  if (/^(a|addr|address)$/.test(sub)) printLines(["1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 state UNKNOWN","    inet 127.0.0.1/8 scope host lo",ipLink(0,p),"    link/ether 00:00:5e:00:53:10 brd ff:ff:ff:ff:ff:ff"].concat(up?["    inet 192.168.0.50/24 brd 192.168.0.255 scope global eno12399np0"]:[],[ipLink(1,n.p[1]),"    link/ether 00:00:5e:00:53:11 brd ff:ff:ff:ff:ff:ff"]));
  else if (/^(l|link)$/.test(sub)) printLines(["1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 state UNKNOWN",ipLink(0,p),ipLink(1,n.p[1])]);
  else printLines((up&&n.gw?["default via 192.168.0.1 dev eno12399np0 proto static metric 100"]:[]).concat(up?["192.168.0.0/24 dev eno12399np0 proto kernel scope link src 192.168.0.50 metric 100"]:[]));
  if (/^(r|route)$/.test(sub) && up && !n.gw) note("default via … 줄(기본 게이트웨이)이 없습니다. 같은 대역(192.168.0.x)만 통신되고 다른 대역·외부로는 나가지 못합니다.");
  if (!up) note("NO-CARRIER = 케이블 반대편에서 신호(빛)가 안 들어옴. 케이블·광 모듈·스위치 포트를 봅니다.");
})(CMDS.ip);
CMDS.ethtool=function(a){ const nic=a.find(x=>!/^-/.test(x)), i=nxPort(nic);
  if (!nic){ tprint("사용법: ethtool <인터페이스> · ethtool -S (오류 카운터) · ethtool -m (광 모듈 수치) · ethtool -i (드라이버)","terr"); return; }
  if (i<0){ ERRF=true; tprint("netlink error: no device matches name (offset 24)<br>netlink error: No such device","terr"); omHint("ip a 로 인터페이스 이름을 먼저 확인하세요. 이 서버는 eno12399np0 입니다."); return; }
  const p=NET().p[i], up=nxUp(p), f=DF();
  if (a.includes("-i")){ printLines(["driver: bnxt_en",`version: ${KVER()}`,"firmware-version: (연습용 예시)",`bus-info: 0000:31:00.${i}`,"supports-statistics: yes","supports-test: yes"]); return; }
  if (a.includes("-S")||a.includes("--statistics")){ const sec=(Date.now()-SIM.bootAt)/1000|0, crc=nxCrc(p);
    printLines(["NIC statistics:",`     rx_ucast_packets: ${i?0:sec*4180}`,`     rx_mcast_packets: ${i?0:sec/9|0}`,`     rx_bcast_packets: ${i?0:sec/30|0}`,`     rx_discards: ${crc?Math.floor(crc/3):0}`,`     rx_errors: ${crc}`,`     tx_ucast_packets: ${i?0:sec*3120}`,"     tx_errors: 0","     tx_discards: 0","     rx_fcs_err_frames: "+crc,"     rx_align_err_frames: 0","     rx_oversize_frames: 0",`     rx_jabbers: 0`,`     link_down_events: ${p.flap}`]);
    note("rx_fcs_err_frames(CRC 오류)·link_down_events(링크 끊김)가 0 이 아니고 계속 늘면 물리 계층(케이블·광 모듈·커넥터) 문제입니다. 1~2분 간격으로 두 번 찍어 증가량을 비교합니다."); return; }
  if (a.includes("-m")||a.includes("--module-info")||a.includes("--dump-module-eeprom")){
    if (!p.mod){ ERRF=true; tprint("netlink error: Input/output error","terr"); omHint(`${NIF[i]} 에는 광 모듈(SFP)이 꽂혀 있지 않습니다(연습).`); return; }
    const on=(v,th,hi)=>(hi?v>=th:v<=th)?"On":"Off", g=p.mod==="10G";
    printLines(["	Identifier                                : 0x03 (SFP)","	Extended identifier                       : 0x04 (GBIC/SFP defined by 2-wire interface ID)","	Connector                                 : 0x07 (LC)",
      g?"	Transceiver type                          : 10G Ethernet: 10G Base-SR":"	Transceiver type                          : Extended: 25GBase-SR",`	Encoding                                  : ${g?"0x06 (64B/66B)":"0x00 (unspecified)"}`,`	BR, Nominal                               : ${g?"10300":"25500"}MBd`,
      "	Laser wavelength                          : 850nm","	Vendor name                               : DELL EMC","	Vendor PN                                 : (연습용 예시)","	Vendor SN                                 : (연습용 예시)","	Optical diagnostics support               : Yes",
      `	Laser bias current                        : ${p.bias.toFixed(3)} mA`,`	Laser output power                        : ${dbm(p.tx)}`,`	Receiver signal average optical power     : ${dbm(p.rx)}`,`	Module temperature                        : ${p.mt.toFixed(2)} degrees C / ${(p.mt*1.8+32).toFixed(2)} degrees F`,"	Module voltage                            : 3.3100 V",
      `	Laser bias current high alarm             : ${on(p.bias,12,1)}`,`	Laser bias current high warning           : ${on(p.bias,11,1)}`,`	Laser output power low alarm              : ${on(p.tx,-10.5)}`,`	Laser output power low warning            : ${on(p.tx,-8.4)}`,
      `	Module temperature high warning           : ${on(p.mt,70,1)}`,`	Laser rx power low alarm                  : ${on(p.rx,-14)}`,`	Laser rx power low warning                : ${on(p.rx,-11)}`,
      "	Laser bias current high warning threshold : 11.000 mA",`	Laser output power low warning threshold  : ${dbm(-8.4)}`,`	Laser rx power low alarm threshold        : ${dbm(-14)}`,`	Laser rx power low warning threshold      : ${dbm(-11)}`,"	Module temperature high warning threshold : 70.00 degrees C / 158.00 degrees F"]);
    note("보는 법: Laser output power = 내가 보내는 빛(송신) · Receiver signal average optical power = 상대가 보낸 빛을 내가 받은 세기(수신). 수신만 낮으면 커넥터 오염·케이블·상대편 송신 쪽, 송신이 낮고 bias 전류가 높으면 내 SFP 노후를 의심합니다. 경고(warning)·알람(alarm) 줄이 On 인지 보세요. 수치는 연습용 예시."); return; }
  const g=p.mod==="10G";
  printLines([`Settings for ${NIF[i]}:`,"	Supported ports: [ FIBRE ]",`	Supported link modes:   ${g?"10000baseSR/Full":"10000baseSR/Full 25000baseSR/Full"}`,"	Supported pause frame use: Symmetric Receive-only","	Supports auto-negotiation: Yes",`	Advertised link modes:  ${g?"10000baseSR/Full":"25000baseSR/Full"}`,
    `	Speed: ${up?p.speed+"Mb/s":"Unknown!"}`,`	Duplex: ${up?"Full":"Unknown! (255)"}`,"	Auto-negotiation: off",`	Port: ${p.mod?"FIBRE":"None"}`,"	PHYAD: 1","	Transceiver: internal",`	Link detected: ${up?"yes":"no"}`]);
  note("Speed 가 기대값(25000Mb/s)보다 낮거나 Link detected: no 면 케이블·광 모듈(SFP)·스위치 설정을 봅니다. 광 수치는 ethtool -m, 오류 카운터는 ethtool -S."); };
const DR_HOSTS=()=>({localhost:"127.0.0.1","dell-server":"127.0.1.1",idrac:IDRAC_IP(),"pool.ntp.org":"203.0.113.10","google.com":"203.0.113.20","time.bora.net":"203.0.113.30",nas:"192.168.0.20",gateway:"192.168.0.1"});
CMDS.ping=(orig=>function(a){ const f=DF(), n=NET(), p=n.p[0], up=nxUp(p), vi=x=>{ const i=a.indexOf(x); return i>=0?a[i+1]:null; };
  const host=a.filter((x,i)=>!/^-/.test(x)&&!["-c","-s","-M","-I","-W","-i","-w"].includes(a[i-1]))[0];
  const cnt=Math.min(20,parseInt(vi("-c"))||4), sz=parseInt(vi("-s"))||56, df=vi("-M")==="do";
  if (!host || (netBase()&&!df&&sz===56&&!f.idrac)) return orig(a);
  const ip=/^\d{1,3}(\.\d{1,3}){3}$/.test(host)?host:DR_HOSTS()[host.toLowerCase()];
  if (!ip){ ERRF=true; tprint(`ping: ${esc(host)}: Name or service not known`,"terr"); return; }
  const local=/^192\.168\.0\./.test(ip)||/^127\./.test(ip);
  if (!/^127\./.test(ip) && (!up || (!local&&!n.gw))){ ERRF=true; tprint("ping: connect: Network is unreachable","terr"); if (up) omHint("같은 대역은 되는데 다른 대역만 안 되면 기본 게이트웨이(ip r 의 default via)를 봅니다."); return; }
  const L=[`PING ${host} (${ip}) ${sz}(${sz+28}) bytes of data.`]; let rcv=0, err=0, dup=0;
  for (let s=1;s<=cnt;s++){
    if (df && sz+28>p.mtu){ L.push(`ping: local error: message too long, mtu=${p.mtu}`); err++; continue; }
    if (ip===IDRAC_IP() && f.idrac==="hung"){ L.push(`From 192.168.0.50 icmp_seq=${s} Destination Host Unreachable`); err++; continue; }
    if (ip==="192.168.0.20" && sz+28>1500 && p.mtu<9000 && !df){ continue; }
    const loss=p.crcR?Math.min(.35,p.crcR/20):0; if (Math.random()<loss) continue;
    const ms=(0.18+Math.random()*0.4).toFixed(3); L.push(`${sz+8} bytes from ${ip}: icmp_seq=${s} ttl=64 time=${ms} ms`); rcv++;
    if (ip===IDRAC_IP() && f.idrac==="dup"){ L.push(`${sz+8} bytes from ${ip}: icmp_seq=${s} ttl=64 time=${(+ms+0.4).toFixed(3)} ms (DUP!)`); dup++; } }
  L.push("",`--- ${host} ping statistics ---`, `${cnt} packets transmitted, ${rcv} received${dup?`, +${dup} duplicates`:""}${err?`, +${err} errors`:""}, ${Math.round((cnt-rcv)/cnt*100)}% packet loss, time ${cnt*1000-1}ms`);
  printLines(L); if (!rcv) ERRF=true;
  if (dup) note("(DUP!) = 같은 IP 로 두 장비가 대답함 → IP 충돌. arping 으로 MAC 주소가 두 개인지 확인합니다.");
  if (df) note("-M do = 쪼개지 말고 보내기, -s 8972 = 8972+28=9000 바이트. 점보프레임(MTU 9000) 경로를 검사하는 방법입니다.");
})(CMDS.ping);
CMDS.arping=function(a){ const host=a.filter((x,i)=>!/^-/.test(x)&&!["-c","-I","-w"].includes(a[i-1])).pop(); if (!host){ tprint("사용법: arping -c 3 -I eno12399np0 <IP>","terr"); return; }
  const ip=/^\d/.test(host)?host:DR_HOSTS()[host.toLowerCase()], f=DF(), n=Math.min(10,parseInt(a[a.indexOf("-c")+1])||3);
  if (!ip||!/^192\.168\.0\./.test(ip)){ ERRF=true; tprint(`arping: ${esc(host)}: 같은 대역(192.168.0.x)의 IP 만 확인할 수 있습니다(연습)`,"terr"); return; }
  const macs=ip===IDRAC_IP()?(f.idrac==="dup"?["D0:94:66:5A:12:34","00:50:56:9C:7E:21"]:(f.idrac==="hung"?[]:["D0:94:66:5A:12:34"])):ip==="192.168.0.1"?["00:00:5E:00:01:01"]:ip==="192.168.0.20"?["00:00:5E:00:53:20"]:[];
  const L=[`ARPING ${ip} from 192.168.0.50 eno12399np0`]; for (let i=0;i<n;i++) macs.forEach((m,j)=>L.push(`Unicast reply from ${ip} [${m}]  ${(0.6+j*0.3+Math.random()*0.2).toFixed(3)}ms`));
  L.push(`Sent ${n} probes (1 broadcast(s))`,`Received ${n*macs.length} response(s)`); printLines(L);
  note("arping = 같은 대역에서 그 IP 를 가진 장비의 MAC 주소를 묻습니다. 대답하는 MAC 이 두 개면 IP 충돌입니다. Dell iDRAC MAC 은 racadm getsysinfo 의 NIC/MAC 항목과 비교합니다."); };
CMDS.iperf3=(orig=>function(a){ const p=NET().p[0]; if (a.includes("-s")||netBase()) return orig(a); const ci=a.indexOf("-c"), host=ci>=0?a[ci+1]:null; if (!host) return orig(a);
  if (!nxUp(p)){ ERRF=true; tprint("iperf3: error - unable to connect to server - server may have stopped running or use a different port, firewall issue, etc.: Network is unreachable","terr"); return; }
  const gb=p.speed===10000?9.41:p.crcR?(23.5-p.crcR*2.2):23.5, rt=p.crcR?Math.round(p.crcR*240):0;
  const rows=[...Array(5)].map((_,i)=>`[  5]   ${(i+".00").padStart(5)}-${((i+1)+".00").padEnd(5)} sec  ${(gb/8*1.07).toFixed(2)} GBytes  ${(gb*(0.97+Math.random()*0.05)).toFixed(1)} Gbits/sec  ${String(Math.round(rt/5*(0.6+Math.random()*0.8))).padStart(3)}`);
  printLines([`Connecting to host ${host}, port 5201`,`[  5] local 192.168.0.50 port 41822 connected to ${host} port 5201`,"[ ID] Interval           Transfer     Bitrate         Retr",...rows,"- - - - - - - - - - - - - - - - - - - - - - - - -",`[  5]   0.00-10.00  sec  ${(gb*1.25).toFixed(1)} GBytes  ${gb.toFixed(1)} Gbits/sec  ${rt}             sender`,`[  5]   0.00-10.00  sec  ${(gb*1.25).toFixed(1)} GBytes  ${gb.toFixed(1)} Gbits/sec                  receiver`,"","iperf Done."]);
  note(p.speed===10000?"25G 포트인데 9.4 Gbits/sec 근처면 링크가 10G 로 붙은 것입니다 → ethtool 의 Speed · ethtool -m 의 Transceiver type 확인.":"Retr(재전송)가 많으면 중간에 패킷이 깨지고 있다는 뜻입니다 → ethtool -S 의 CRC 오류 확인."); })(CMDS.iperf3);

/* ---------- 3. 시스템 명령 보강 (du · df -i · 시간 · 서비스 · last · lscpu · cpupower …) ---------- */
const DU0={"/boot":"187M","/etc":"12M","/home":"2.1G","/opt":"1.4G","/root":"36K","/tmp":"18M","/usr":"9.8G","/var":"6.2G"};
CMDS.du=function(a){ const f=DF(), w=a.filter(x=>!/^-/.test(x)), inodes=a.includes("--inodes"), big=f.fs&&f.fs.k==="full"&&(f.fs.p in UFS.f), many=f.fs&&f.fs.k==="inode"&&UFS.d.includes(f.fs.p);
  const sz=p=>{ if (inodes){ if (many&&(p==="/tmp"||p===f.fs.p)) return "48211532"; return {"/usr":"412035","/var":"18322","/tmp":"41","/etc":"2210","/home":"3120","/opt":"9120","/boot":"340","/root":"12"}[p]||"8"; }
    if (big&&(p==="/tmp"||p===f.fs.p)) return "836G"; if (many&&(p==="/tmp"||p===f.fs.p)) return "2.4G"; return DU0[p]||(UFS.f[p]!=null?"4.0K":"8.0K"); };
  let T=w.length?w:["."]; if (T.length===1 && (T[0]==="/"||T[0]==="/*") && (a.some(x=>/max-depth=1|^-d$/.test(x))||T[0]==="/*")) T=Object.keys(DU0);
  T=T.map(x=>x==="."?nodePath(CWD):normPath(x)).flatMap(x=>x==="/tmp"&&!a.some(y=>/s/.test(y.replace(/^--.*/,"")))?[x]:[x]);
  printLines(T.map(p=>`${sz(p).padEnd(7)} ${p}`)); note("du = 폴더가 실제로 차지하는 용량. 꽉 찬 원인을 찾을 때 du -sh /* 로 큰 폴더를 찾고 그 안으로 내려갑니다. --inodes 는 파일 개수."); };
CMDS.df=(orig=>function(a){ const f=DF(), fl=a.join(""), inode=/i/.test(fl.replace(/[^a-z]/gi,"")), big=f.fs&&f.fs.k==="full"&&(f.fs.p in UFS.f), many=f.fs&&f.fs.k==="inode"&&UFS.d.includes(f.fs.p);
  const root=drRH()?"/dev/mapper/rhel-root     ":"/dev/mapper/ubuntu--vg-ubuntu--lv";
  if (inode){ printLines(["Filesystem                          Inodes    IUsed     IFree IUse% Mounted on",`${root}  57540608 ${many?"57540608":"  461921"} ${many?"       0":"57078687"} ${many?"100%":"  1%"} /`,"/dev/sda2                            131072      340    130732    1% /boot","/dev/sda1                                 0        0         0     - /boot/efi"]);
    note("IUse% = 파일 개수 한도(inode) 사용률. 용량(df -h)이 남아도 100% 면 새 파일을 못 만듭니다."); return; }
  if (!big && !many) return orig(a);
  const h=/h/.test(fl); printLines(h?["Filesystem                         Size  Used Avail Use% Mounted on","tmpfs                               51G  3.1M   51G   1% /run",big?`${root}  878G  878G     0 100% /`:`${root}  878G  362G  516G  42% /`,"/dev/sda2                          2.0G  187M  1.6G  11% /boot","/dev/sda1                          1.1G  6.1M  1.1G   1% /boot/efi"]
    :["Filesystem                         1K-blocks      Used Available Use% Mounted on",big?`${root}  920614116 920614116         0 100% /`:`${root}  920614116 379583120 541031000  42% /`,"/dev/sda2                            1992552    191488   1679824  11% /boot"]); })(CMDS.df);
const fsFull=()=>{ const f=DF(); return f.fs&&((f.fs.k==="full"&&(f.fs.p in UFS.f))||(f.fs.k==="inode"&&UFS.d.includes(f.fs.p))); };
["touch","mkdir","cp"].forEach(c=>{ if (CMDS[c]) CMDS[c]=(orig=>function(a){ if (fsFull()){ const t=a.filter(x=>!/^-/.test(x)).pop()||""; ERRF=true; tprint(`${c}: cannot ${c==="mkdir"?"create directory":c==="cp"?"create regular file":"touch"} '${esc(t)}': No space left on device`,"terr"); return; } return orig(a); })(CMDS[c]); });
CMDS.date=(orig=>function(a){ const off=SIM.clockOff||0; if (!off) return orig(a); tprint(esc(new Date(Date.now()+off*1000).toString())); })(CMDS.date);
CMDS.timedatectl=function(){ const off=SIM.clockOff||0, sync=!off&&!((DF().svc||{}).chrony), n=new Date(Date.now()+off*1000), p=x=>String(x).padStart(2,"0");
  const f=d=>`${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getDay()]} ${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  printLines([`               Local time: ${f(n)} KST`,`           Universal time: ${f(new Date(n.getTime()-9*3600000))} UTC`,`                 RTC time: ${f(new Date(n.getTime()-9*3600000))}`,"                Time zone: Asia/Seoul (KST, +0900)",`System clock synchronized: ${sync?"yes":"no"}`,`              NTP service: ${(DF().svc||{}).chrony?"inactive":"active"}`,"          RTC in local TZ: no"]);
  note("System clock synchronized: no 면 시간 동기화가 안 되고 있습니다. NTP service 상태와 chronyc tracking 을 봅니다."); };
CMDS.chronyc=function(a){ const s=(a[0]||"tracking").toLowerCase(), dead=(DF().svc||{}).chrony, off=SIM.clockOff||0;
  if (dead){ ERRF=true; tprint("506 Cannot talk to daemon","terr"); omHint("chronyd(시간 동기화 서비스)가 안 떠 있습니다 → systemctl status chronyd"); return; }
  if (s==="tracking") printLines(["Reference ID    : CB00710A (pool.ntp.org)","Stratum         : 3",`Ref time (UTC)  : ${new Date().toUTCString()}`,`System time     : ${off?Math.abs(off).toFixed(6):"0.000012345"} seconds ${off<0?"slow":"fast"} of NTP time`,"Last offset     : +0.000003121 seconds","RMS offset      : 0.000021034 seconds","Frequency       : 4.213 ppm slow","Leap status     : Normal"]);
  else if (s==="sources") printLines(["MS Name/IP address         Stratum Poll Reach LastRx Last sample","===============================================================================","^* 203.0.113.10                  2   6   377    34    +12us[  +15us] +/- 8123us","^- 203.0.113.30                  2   6   377    35   -211us[ -208us] +/-   21ms"]);
  else if (s==="makestep"){ if (off){ SIM.clockOff=0; osLog("chronyd[845]",`System clock was stepped by ${(-off).toFixed(6)} seconds`); simSave(); } tprint("200 OK"); }
  else { tprint("사용법: chronyc tracking · chronyc sources · chronyc makestep","terr"); } };
const DSVC={chrony:{d:()=>drRH()?"NTP client/server":"chrony, an NTP client/server", u:()=>drRH()?"chronyd":"chrony", pid:845},rsyslog:{d:()=>"System Logging Service",u:()=>"rsyslog",pid:1020},tomcat:{d:()=>"Apache Tomcat Web Application Container",u:()=>"tomcat",pid:4211}};
const svcKey=s=>{ s=String(s||"").replace(/\.service$/,"").toLowerCase(); return /^chronyd?$/.test(s)?"chrony":s==="rsyslog"?"rsyslog":s==="tomcat"?"tomcat":null; };
function svcStart(k){ const f=DF(), sv=f.svc||{}; delete sv[k]; const D=DSVC[k];
  osLog("systemd[1]",`Starting ${D.u()}.service - ${D.d()}...`); osLog("systemd[1]",`Started ${D.u()}.service - ${D.d()}.`);
  if (k==="chrony" && SIM.clockOff){ osLog("chronyd[9120]","Selected source 203.0.113.10 (pool.ntp.org)"); osLog("chronyd[9120]",`System clock wrong by ${(-SIM.clockOff).toFixed(6)} seconds`); osLog("chronyd[9120]",`System clock was stepped by ${(-SIM.clockOff).toFixed(6)} seconds`); SIM.clockOff=0; }
  if (k==="rsyslog" && f.rsys) f.rsys.to=Date.now(), osLog("rsyslogd[9133]",`[origin software="rsyslogd" swVersion="8.2310.0" x-pid="9133" x-info="https://www.rsyslog.com"] start`);
  simSave(); }
CMDS.systemctl=(orig=>function(a){ const f=DF(), sv=f.svc||{}, sub=(a[0]||"").toLowerCase();
  if (sub==="--failed"||(sub==="list-units"&&a.includes("--failed"))){ const F=Object.keys(sv).filter(k=>sv[k]==="failed"||sv[k]==="oom");
    printLines(["  UNIT                LOAD   ACTIVE SUB    DESCRIPTION"].concat(F.map(k=>`● ${(DSVC[k].u()+".service").padEnd(19)} loaded failed failed ${DSVC[k].d()}`),["",`${F.length} loaded units listed.`])); return; }
  const raw=(a[1]||"").replace(/\.service$/,""), k=svcKey(raw);
  if (!k || (k==="chrony"&&!(k in sv)) || (k==="tomcat"&&!(k in sv)&&!f.tomcatOk)) return orig(a);
  if (k==="chrony" && drRH() && raw==="chrony"){ ERRF=true; tprint("Unit chrony.service could not be found.","terr"); omHint("RHEL 의 시간 동기화 서비스 이름은 chronyd 입니다(Ubuntu 는 chrony)."); return; }
  const D=DSVC[k], st=sv[k], u=D.u(), ago=f.svcT?new Date(f.svcT).toString().slice(0,24):"";
  if (sub==="status"){ const L=st==="inactive"?[`○ ${u}.service - ${D.d()}`,`     Loaded: loaded (/usr/lib/systemd/system/${u}.service; enabled; preset: enabled)`,`     Active: inactive (dead) since ${ago}`]
      :st==="failed"?[`× ${u}.service - ${D.d()}`,`     Loaded: loaded (/usr/lib/systemd/system/${u}.service; enabled; preset: enabled)`,`     Active: failed (Result: signal) since ${ago}`,`    Process: ${D.pid} ExecStart=/usr/sbin/rsyslogd -n $SYSLOGD_OPTIONS (code=killed, signal=KILL)`,`   Main PID: ${D.pid} (code=killed, signal=KILL)`]
      :st==="oom"?[`× ${u}.service - ${D.d()}`,`     Loaded: loaded (/etc/systemd/system/${u}.service; enabled; preset: disabled)`,`     Active: failed (Result: oom-kill) since ${ago}`,`   Main PID: ${D.pid} (code=killed, signal=KILL)`]
      :[`● ${u}.service - ${D.d()}`,`     Loaded: loaded (/usr/lib/systemd/system/${u}.service; enabled; preset: enabled)`,`     Active: active (running) since ${new Date(SIM.bootAt).toString().slice(0,24)}`,`   Main PID: ${D.pid}`];
    const re=new RegExp(`^(systemd\\[1\\]: .*\\b${u}\\.service|${k==="chrony"?"chronyd":k==="rsyslog"?"rsyslogd":"java|tomcat"}\\[)`);
    const J=allMsgs().filter(m=>re.test(m.s)).slice(-5).map(fmtC); printLines(L.concat(J.length?[""].concat(J):[]));
    if (st) ERRF=true; return; }
  if (sub==="is-active"){ tprint(st==="inactive"?"inactive":st?"failed":"active"); if (st) ERRF=true; return; }
  if (/^(start|restart)$/.test(sub)){ if (st) svcStart(k); return; }
  if (sub==="stop"){ sv[k]="inactive"; f.svc=sv; f.svcT=Date.now(); osLog("systemd[1]",`Stopped ${u}.service - ${D.d()}.`); simSave(); return; }
  if (/^(enable|disable)$/.test(sub)){ if (a.includes("--now") && sub==="enable" && st) svcStart(k); tprint(`<span class="tdim">(연습) ${esc(u)} ${esc(sub)} 완료</span>`); return; }
  return orig(a); })(CMDS.systemctl);
CMDS.last=function(a){ const x=a.includes("-x"), b=SIM.bootAt, pb=SIM.prevBootAt, crash=SIM.lastCrash&&pb&&SIM.lastCrash<b, D=t=>{ const s=dTs(t).split(" "); return `${s[0]} ${s[1]} ${s[2].padStart(2)} ${s[3].slice(0,5)}`; };
  const L=[`engineer pts/0        192.168.0.10     ${D(b+300000)}   still logged in`,`reboot   system boot  ${KVER().padEnd(16)} ${D(b)}   still running`];
  if (pb){ L.push(`engineer pts/0        192.168.0.10     ${D(pb+300000)} - ${crash?"crash":D(b-60000).slice(-5)}`); if (x && !crash) L.push(`shutdown system down  ${KVER().padEnd(16)} ${D(b-30000)} - ${D(b).slice(-5)}`); L.push(`reboot   system boot  ${KVER().padEnd(16)} ${D(pb)} - ${D(b).slice(-5)}`); }
  printLines(L.concat(["",`wtmp begins ${D(pb||b)}`])); note("last -x 에서 shutdown 기록 없이 crash 가 보이면 '정상 종료 없이 꺼졌다'는 뜻입니다(정전·하드웨어 멈춤·강제 리셋)."); };
CMDS.lscpu=(orig=>function(a){ if (racGet("BIOS.ProcSettings.ProcVirtualization")!=="Disabled") return orig(a); const c=cpuInfo();
  printLines(["Architecture:             x86_64","CPU(s):                   "+(c.sockets*c.cores*c.tpc),"Vendor ID:                "+(ISAMD()?"AuthenticAMD":"GenuineIntel"),"Model name:               "+c.model,"Thread(s) per core:       "+c.tpc,"Core(s) per socket:       "+c.cores,"Socket(s):                "+c.sockets,"NUMA node(s):             "+c.numa]);
  note("Virtualization: 줄이 없습니다 — BIOS 에서 가상화(VT-x/AMD-V)가 꺼져 있으면 OS 에 보이지 않습니다."); })(CMDS.lscpu);
CMDS["virt-host-validate"]=function(){ const off=racGet("BIOS.ProcSettings.ProcVirtualization")==="Disabled";
  printLines([`  QEMU: Checking for hardware virtualization                                 : ${off?"FAIL (Only emulated CPUs are available, performance will be significantly limited)":"PASS"}`,`  QEMU: Checking if device /dev/kvm exists                                   : ${off?"FAIL (Check that CPU and firmware supports virtualization and kvm module is loaded)":"PASS"}`,"  QEMU: Checking if device /dev/vhost-net exists                             : PASS","  QEMU: Checking for cgroup 'cpu' controller support                         : PASS"]); if (off) ERRF=true; };
CMDS.cpupower=function(a){ const pw=(racGet("BIOS.SysProfileSettings.SysProfile")||"")!=="PerfOptimized";
  printLines(pw?["analyzing CPU 0:",`  driver: ${ISAMD()?"amd-pstate-epp":"intel_pstate"}`,"  CPUs which run at the same hardware frequency: 0","  hardware limits: 800 MHz - 3.50 GHz",`  available cpufreq governors: performance powersave`,"  current policy: frequency should be within 800 MHz and 3.50 GHz.","                  The governor \"powersave\" may decide which speed to use","                  within this range.","  current CPU frequency: 1.21 GHz (asserted by call to kernel)"]
    :["analyzing CPU 0:","  no or unknown cpufreq driver is active on this CPU","  CPUs which run at the same hardware frequency: 0","  current CPU frequency: 3.30 GHz (asserted by call to kernel)"]);
  note(pw?"BIOS 시스템 프로필이 '절전 쪽(OS 가 클럭 조절)'이라 한가할 때 클럭이 내려갑니다. 지연에 민감한 서버는 BIOS 에서 Performance(PerfOptimized) 로 둡니다.":"BIOS 가 클럭을 최대로 고정(Performance 프로필)해 OS 쪽 클럭 조절 드라이버가 없습니다."); };
CMDS["edac-util"]=(orig=>function(a){ const d=DF().dimm; if (!SIM.dr||!d) return orig(a);
  const ch=d.s==="A3"?"csrow2: ch0":"csrow5: ch1", n=d.k==="few"?2:d.k==="ue"?0:d.ce||37;
  printLines(d.k==="ue"?["mc0: 0 Uncorrected Errors with no DIMM info","mc1: csrow5: 1 Uncorrected Errors (이전 부팅 — 연습 예시)"]:[`mc0: 0 Uncorrected Errors with no DIMM info`,`mc0: ${ch}: ${n} Corrected Errors on ${d.k==="few"?"CPU_SrcID#0_MC#1_Chan#0_DIMM#0":"DIMM_"+d.s}`]);
  note(d.k==="few"?"OS 는 채널 번호로만 알려 주는 경우가 많습니다. 실제 슬롯 이름(DIMM_A3 등)은 iDRAC(racadm getsel · omreport chassis memory)에서 확인합니다.":"정정 가능 오류(CE)가 계속 늘면 교체 대상입니다. 슬롯 이름은 iDRAC 기록과 맞춰 봅니다."); })(CMDS["edac-util"]);

/* ---------- 4. 센서·건강 상태에 훈련 상황 반영 ---------- */
SENS=(orig=>function(){ const S=orig(); if (!SIM||!SIM.dr) return S; const f=DF();
  if (f.psu && f.psu.k!=="grid"){ S.st.ps[f.psu.n-1]="Critical"; S.st.psRed="Lost"; }
  if (f.fan){ const i=f.fan-1; S.fans=S.fans.map((x,j)=>j===i?0:x+1800); S.st.fans[i]="Critical"; S.st.fanRed="Lost"; }
  if (f.inlet){ S.inlet=43; S.exhaust+=9; S.cpu=S.cpu.map(c=>c+7); S.st.inlet="Warning"; S.fans=S.fans.map(x=>x+2600); }
  if (f.cpuhot){ S.cpu=[S.cpu[0]+36, S.cpu[1]]; S.st.cpu[0]="Warning"; S.fans=S.fans.map(x=>x+1400); }
  if (f.cover) S.st.door="Critical";
  if (f.dimm && f.dimm.k!=="few") S.st.mem=f.dimm.k==="ue"?"Critical":"Non-Critical";
  return S; })(SENS);
chassisHealth=(orig=>function(){ const r=orig(); if (DF().cmos){ const b=r.find(x=>/Batter/.test(x[0])); if (b) b[1]="Critical"; } return r; })(chassisHealth);

/* ---------- 5. iDRAC 멈춤 · 충돌 ---------- */
CMDS.racadm=(orig=>function(a){ const f=DF(); if (f.idrac==="hung"){ ERRF=true; tprint("ERROR: Unable to connect to RAC at specified IP address.","terr"); if (!f.hungN){ f.hungN=1; omHint("(연습) OS 안의 racadm 도 iDRAC 과 대화하지 못합니다. iDRAC 이 멈췄는지 ping · ipmitool mc info 로 확인합니다."); } return; } return orig(a); })(CMDS.racadm);
CMDS.ssh=(orig=>function(a){ const f=DF(), h=(a.find(x=>!/^-/.test(x))||"").replace(/^.*@/,""); if ((h===IDRAC_IP()||/^idrac/i.test(h)) && f.idrac==="hung"){ ERRF=true; tprint(`ssh: connect to host ${esc(h)} port 22: Connection timed out`,"terr"); return; } return orig(a); })(CMDS.ssh);
CMDS.ipmitool=(orig=>function(a){ const f=DF(), s=a.map(x=>String(x).toLowerCase());
  if (s.includes("mc") && s.includes("reset")){ printLines([`Sent ${s.includes("warm")?"warm":"cold"} reset command to MC`]);
    if (f.idrac==="hung"){ f.idrac=null; f.idracFix=1; simSave(); note("(연습) iDRAC 이 다시 켜지는 데 실제로는 2~5분 걸립니다. 여기서는 바로 복구됩니다. iDRAC 재시작은 서버 OS·서비스에 영향이 없습니다."); }
    else note("iDRAC(BMC)만 다시 시작합니다. 서버 OS 에는 영향이 없습니다."); return; }
  if (f.idrac==="hung"){ ERRF=true; tprint(s.includes("lanplus")?"Error: Unable to establish IPMI v2 / RMCP+ session":"Get Device ID command failed: 0xff Unspecified error","terr"); return; }
  return orig(a); })(CMDS.ipmitool);

/* ---------- 6. RAID 도우미 (part_perc 엔진 사용) ---------- */
const mrTs=()=>Math.floor((Date.now()-Date.UTC(2000,0,1))/1000);
const pdLbl=s=>`PD ${s.toString(16).padStart(2,"0")}(e0x${PC().eid.toString(16)}/s${s})`;
function mrLog(desc, cls, t){ SIM.mrSeq=(SIM.mrSeq||52310)+1; kLog(`megaraid_sas 0000:4b:00.0: ${SIM.mrSeq} (${mrTs()}s/0x0002/${cls}) - ${desc}`, /FATAL|CRIT/.test(cls)?2:cls==="WARN"?4:6, t); }
function drVd(lvl, slots, name){ const R=PC(), dg=Math.max(-1,...R.vds.map(v=>v.dg))+1, id=Math.max(-1,...R.vds.map(v=>v.id))+1;
  slots.forEach(s=>{ const p=pcPd(s); p.state="Onln"; p.dg=dg; }); const mn=893.75;
  const v={id,dg,lvl,n:slots.length,name,gb:{0:mn*slots.length,1:mn,5:mn*(slots.length-1),6:mn*(slots.length-2),10:mn*slots.length/2}[lvl],cons:"Yes",at:nowStr()}; R.vds.push(v); pcVdSync(); return v; }
const vdMiss=v=>{ const R=PC(); return v.lvl!==0 && R.pds.filter(q=>q.dg===v.dg&&/^(Onln|Rbld)$/.test(q.state)).length<v.n; };
const raidOK=()=>{ const R=SIM.raid; if (!R) return true; pcTick(); return R.vds.every(v=>v.st==="Optl")&&!R.pds.some(p=>p.state==="UBad"||p.state==="Rbld"||p.pf); };

/* ---------- 7. 현장 조치 명령 hw (연습 전용) ---------- */
const OFFNEED=a=>{ if (SIM.power==="ON"){ ERRF=true; tprint(`(연습) 전원이 켜진 서버에서는 ${a} 을(를) 할 수 없습니다.`,"terr"); omHint("순서: poweroff (또는 racadm serveraction graceshutdown) → 부품 작업 → racadm serveraction powerup. 실제로는 전원선까지 뽑고 정전기 방지 장비를 착용합니다."); return true; } return false; };
function drPen(n, why){ const d=SIM.dr; if (!d) return; d.pen.push([n,why]); tprint(`<span class="twarn">[훈련 감점 -${n}] ${esc(why)}</span>`); simSave(); }
function drUnneeded(what){ drPen(10, `불필요한 부품 교체: ${what} (고장 아님 — 실제로는 부품값·작업 시간·재발 위험이 생깁니다)`); }
const hwDone=t=>tprint(`<span class="tok">[현장] ${t}</span>`);
function hwLook(){ const f=DF(), R=SIM.raid, n=NET().p[0], S=SENS(), ok=!(f.psu&&f.psu.k!=="grid")&&!f.fan&&!f.inlet&&!f.cpuhot&&!f.cover&&!f.cmos&&!(f.dimm&&f.dimm.k!=="few")&&!(R&&R.pds.some(p=>p.state==="UBad"||p.pf));
  const lcd=f.psu&&f.psu.k==="in"?"PSU0003: Power supply 2 input lost.":f.psu&&f.psu.k==="fail"?"Power supply 2 has failed. (연습)":f.fan?`Fan ${f.fan} RPM is less than the lower critical threshold. (연습)`:f.inlet?"System inlet temperature is greater than the upper warning threshold. (연습)":f.cpuhot?"CPU 1 temperature is greater than the upper warning threshold. (연습)":f.cover?"The chassis is open while the power is on. (연습)":f.cmos?"The system board battery is low. (연습)":f.dimm&&f.dimm.k!=="few"?`${f.dimm.k==="ue"?"Multi-bit memory errors detected":"Correctable memory error rate exceeded"} for DIMM_${f.dimm.s}. (연습)`:R&&R.pds.some(p=>p.state==="UBad")?`Fault detected on drive ${R.pds.find(p=>p.state==="UBad").slot}. (연습)`:R&&R.pds.some(p=>p.pf)?`Predictive failure reported for Disk ${R.pds.find(p=>p.pf).slot}. (연습)`:"";
  const L=["── 서버 앞면 ──",`상태 표시(LCD/LED): ${ok?"파란색 — 정상":"주황색 깜빡임"+(lcd?` — "${lcd}"`:"")}`];
  if (R) L.push("디스크 LED: "+R.pds.map(p=>`${p.slot}번 ${p.state==="UBad"?"주황 깜빡임(고장)":p.pf?"초록·주황·꺼짐 반복(고장 예측)":p.state==="Rbld"?"초록 천천히 깜빡임(리빌드)":p.loc?"파랑/초록 빠르게 깜빡임(locate)":p.state==="UGood"&&p.frgn?"초록(빈 디스크 · 다른 서버에서 옴)":"초록"}`).join(" · "));
  L.push(`덮개(커버): ${f.cover?"래치가 완전히 내려가지 않음 — 살짝 들려 있음":"잘 닫혀 있음"}`, `랙: ${f.inlet?"이 서버 바로 위 1U 빈칸에 블랭킹 패널이 없음 — 뒤쪽 뜨거운 공기가 앞으로 넘어오는 게 손으로 느껴짐. 옆 랙 서버들 흡기 온도는 24℃ 로 정상":"빈칸마다 블랭킹 패널 있음"}`,"── 서버 뒷면 ──");
  const ps=i=>{ if (f.psu&&f.psu.n===i){ if (f.psu.k==="in") return "LED 꺼짐 — 전원선이 반쯤 빠져 있음"; if (f.psu.k==="fail") return "LED 주황 깜빡임 — 전원선은 잘 꽂혀 있음"; } return "LED 초록"; };
  L.push(`PSU1: ${ps(1)} · 전원선 → PDU-A`, `PSU2: ${ps(2)} · 전원선 → ${f.psu&&f.psu.k==="grid"?"PDU-A (PSU1 과 같은 PDU!)":"PDU-B"}`);
  const nt=f.netc;
  L.push(`NIC 포트1(eno12399np0): ${!nxUp(n)?"링크 LED 꺼짐 — 광 케이블(LC)이 끝까지 안 들어가 헐거움":n.speed===10000?"링크 LED 주황(최고 속도 아님)":"링크 LED 초록 · 활동 LED 깜빡임"}${nt==="cable"?" · 광 패치 코드가 케이블 정리대에서 심하게 꺾여 있음":""}${nt==="sfp"?" · SFP 모듈이 손으로 만지기 뜨거울 만큼 열남":""}${n.mod==="10G"?" · SFP 라벨: 10GBASE-SR":""}`);
  L.push("NIC 포트2(eno12409np1): 케이블·SFP 없음(사용 안 함)", `iDRAC 전용 포트: ${f.idrac==="hung"?"링크 LED 는 켜져 있음(케이블 정상)":"링크 LED 초록"}`);
  if (f.cpuhot||f.fan) L.push(`(덮개를 열어 보면) ${f.fan?`팬 ${f.fan}번이 돌지 않음`:""}${f.cpuhot?"CPU1 히트싱크 나사 한 곳이 덜 조여져 있음":""}`);
  if (f.perc) L.push("(덮개를 열어 보면) PERC 카드 배터리 커넥터 근처 — 육안으로는 이상 없음");
  printLines(L); note("hw look = 현장에서 눈으로 확인한 결과(연습). 원격 명령만으로 모를 때 현장 엔지니어에게 'LED·케이블·라벨을 봐 달라'고 요청하는 것과 같습니다."); }
CMDS.hw=function(a){ const w=a.map(x=>String(x).toLowerCase()), c=w[0]||"", f=DF(), R=()=>PC();
  if (!c||c==="help"){ printLines(["hw — 현장 조치 (연습 전용 · 실제 서버에는 없는 명령)","","  hw look                         서버 앞·뒤 LED·케이블·라벨 눈으로 확인","  hw disk <슬롯> replace          디스크 교체 (핫스왑)","  hw psu <1|2> reseat|replace     PSU 전원선 다시 꽂기 · PSU 교체","  hw psu <1|2> grid a|b           PSU 전원선을 다른 PDU 로 옮기기","  hw fan <번호> replace           팬 교체","  hw dimm <슬롯> replace|reseat   메모리 교체 (전원 끄고)","  hw heatsink <CPU번호> reseat    히트싱크 재장착·서멀 그리스 (전원 끄고)","  hw battery replace              메인보드 CMOS 배터리 교체 (전원 끄고)","  hw perc-battery replace         PERC 캐시 배터리 교체 (전원 끄고)","  hw cover close                  덮개 닫기","  hw blank install                랙 빈칸 블랭킹 패널 설치","  hw cable <포트> reseat|replace  랜(광) 케이블 다시 꽂기 · 교체","  hw clean <포트>                 광 커넥터 청소","  hw sfp <포트> replace           SFP 광 모듈 교체","  hw remote <포트>                네트워크팀에 스위치 쪽 점검 요청","  hw idrac reset                  전면 i(System ID) 버튼 16초 — iDRAC 재시작","  hw aircon                       시설팀에 서버실 냉방 점검 요청"]); return; }
  if (c==="look") return hwLook();
  if (c==="disk"){ const s=+w[1], p=pcPd(s); if (!p||w[2]!=="replace"){ ERRF=true; tprint("사용법: hw disk <슬롯> replace","terr"); return; }
    if (/^(Onln|Rbld)$/.test(p.state)){ drPen(40, `RAID 에 쓰이는(${p.state}) ${s}번 디스크를 뽑으려 함 — 실제였다면 RAID 가 더 망가지거나 데이터가 사라짐`); ERRF=true; tprint("(연습) 막음: 정상 동작 중인 디스크입니다. 먼저 perccli(/c0/eall/sall show)로 상태를 보고 start locate 로 슬롯을 확인하세요.","terr"); if (p.pf) omHint("고장 예측(정상 동작 중) 디스크는 먼저 RAID 에서 빼야 합니다 → "+pcCmd()+" /c0/e"+PC().eid+"/s"+s+" set offline (핫스페어가 있으면 바로 리빌드)"); return; }
    if (/^(GHS|DHS)$/.test(p.state)) { drUnneeded(`${s}번 핫스페어 디스크`); }
    else if (p.state==="UGood" && !p.frgn && SIM.dr) drUnneeded(`${s}번 빈 디스크`);
    Object.assign(p,{state:"UGood", frgn:false, pf:false, loc:false, dg:null}); delete p.rb; delete p.dgs;
    mrLog(`Inserted: ${pdLbl(s)}`,"INFO"); selPush("Ok","Drive Slot",`Drive ${s} is installed in disk drive bay 1.`); lcAdd("-","Storage","Informational",`(연습) Drive ${s} is installed in disk drive bay 1.`);
    const v=R().vds.find(vdMiss); if (v){ p.state="Rbld"; p.dg=v.dg; p.rb={t0:Date.now(), dur:20000}; mrLog(`Rebuild automatically started on ${pdLbl(s)}`,"INFO"); }
    pcVdSync(); simSave(); hwDone(`${s}번 슬롯 디스크를 새 디스크로 바꿨습니다.${v?" 비어 있던 RAID 자리에 들어가 자동으로 리빌드가 시작됐습니다(약 20초).":""}`); return; }
  if (c==="psu"){ const n=+w[1], act=w[2]; if (![1,2].includes(n)||!/^(reseat|replace|grid)$/.test(act||"")){ ERRF=true; tprint("사용법: hw psu <1|2> reseat|replace · hw psu <1|2> grid a|b","terr"); return; }
    const P=f.psu&&f.psu.n===n?f.psu:null;
    if (act==="grid"){ const to=(w[3]||"").toUpperCase(); if (!/^[AB]$/.test(to)){ ERRF=true; tprint("사용법: hw psu 2 grid b","terr"); return; } if (P&&P.k==="grid"&&to==="B"){ f.psu=null; hwDone(`PSU${n} 전원선을 PDU-B 로 옮겼습니다. 이제 PDU 하나가 꺼져도 서버는 켜져 있습니다.`); } else hwDone(`PSU${n} 전원선을 PDU-${to} 에 꽂았습니다.`); simSave(); return; }
    if (act==="reseat"){ if (P&&P.k==="in"){ f.psu=null; selPush("Ok","Power Supply",`The input power for power supply ${n} has been restored.`); selPush("Ok","Power Supply","The power supplies are redundant."); lcAdd("PSU0034","System Health","Informational",`The input power for power supply ${n} has been restored.`); hwDone(`PSU${n} 전원선을 끝까지 다시 꽂았습니다. PSU${n} LED 초록.`); }
      else hwDone(`PSU${n} 전원선을 다시 꽂았습니다. ${P&&P.k==="fail"?"LED 는 여전히 주황 깜빡임 — 선 문제가 아닙니다.":"변화 없음."}`); simSave(); return; }
    if (P&&(P.k==="fail"||P.k==="in")){ if (P.k==="in") drUnneeded(`PSU${n} (전원선만 빠져 있었음)`); f.psu=null; selPush("Ok","Power Supply","The power supplies are redundant."); hwDone(`PSU${n} 를 새 것으로 교체했습니다. LED 초록, 이중화 복구.`); }
    else { if (SIM.dr) drUnneeded(`PSU${n}`); hwDone(`PSU${n} 를 교체했습니다.`); } simSave(); return; }
  if (c==="fan"){ const n=+w[1]; if (!(n>=1&&n<=4)||w[2]!=="replace"){ ERRF=true; tprint("사용법: hw fan <1~4> replace","terr"); return; } if (f.fan===n){ f.fan=0; selPush("Ok","Fan",`Fan ${n} RPM is within normal range.`); selPush("Ok","Fan","The fans are redundant."); hwDone(`팬 ${n}번을 교체했습니다(핫스왑). 정상 회전.`); } else { if (SIM.dr) drUnneeded(`팬 ${n}번`); hwDone(`팬 ${n}번을 교체했습니다.`); } simSave(); return; }
  if (c==="dimm"){ const s=(w[1]||"").toUpperCase().replace(/^DIMM_?/,""); if (!/^[A-H]\d{1,2}$/.test(s)||!/^(replace|reseat)$/.test(w[2]||"")){ ERRF=true; tprint("사용법: hw dimm <슬롯 예: A3> replace|reseat","terr"); return; } if (OFFNEED("메모리 교체")) return;
    const d=f.dimm; if (d&&d.s===s&&d.k!=="few"){ if (w[2]==="reseat"){ hwDone(`DIMM_${s} 를 다시 꽂았습니다. (연습) 오류 원인이 접촉 불량이 아니면 다시 발생합니다 — 교체가 정답입니다.`); return; } f.dimm=null; hwDone(`DIMM_${s} 를 새 메모리로 교체했습니다.`); }
    else { if (SIM.dr) { if (d&&d.k==="few") drPen(15,`DIMM_${s} 교체 — 정정 오류 몇 건은 교체 기준이 아님(관찰 대상)`); else drUnneeded(`DIMM_${s}`); } hwDone(`DIMM_${s} 를 교체했습니다.`); } simSave(); return; }
  if (c==="heatsink"||c==="cpu"){ const n=+w[1]||1; if (OFFNEED("히트싱크 작업")) return; if (f.cpuhot&&n===1){ f.cpuhot=0; hwDone("CPU1 히트싱크를 떼어 서멀 그리스를 새로 바르고 규정 순서대로 조였습니다."); } else { if (SIM.dr) drUnneeded(`CPU${n} 히트싱크 작업`); hwDone(`CPU${n} 히트싱크를 다시 장착했습니다.`); } simSave(); return; }
  if (c==="battery"||c==="cmos"){ if (OFFNEED("CMOS 배터리 교체")) return; if (f.cmos){ f.cmos=0; selPush("Ok","Battery","The system board battery is operating normally."); hwDone("메인보드 CMOS 배터리(CR2032)를 교체했습니다. 켠 뒤 BIOS 시간을 확인하세요."); } else { if (SIM.dr) drUnneeded("CMOS 배터리"); hwDone("CMOS 배터리를 교체했습니다."); } simSave(); return; }
  if (c==="perc-battery"||c==="cv"||c==="bbu"){ if (OFFNEED("PERC 배터리 교체")) return; if (f.perc){ f.perc=null; if (SIM.raid) SIM.raid.cache="WB"; hwDone("PERC 캐시 배터리를 교체했습니다. 켜고 충전되면 쓰기 캐시가 다시 Write-Back 으로 돌아옵니다(연습: 바로)."); } else { if (SIM.dr) drUnneeded("PERC 배터리"); hwDone("PERC 배터리를 교체했습니다."); } simSave(); return; }
  if (c==="cover"){ if (f.cover){ f.cover=0; selPush("Ok","Physical Security","The chassis is closed while the power is on."); } hwDone("덮개 래치를 끝까지 내려 닫았습니다."); simSave(); return; }
  if (c==="blank"){ if (f.inlet){ f.inlet=0; selPush("Ok","Temperature","The system inlet temperature is within range."); hwDone("빈칸에 블랭킹 패널을 달았습니다. 몇 분 뒤 흡기 온도가 내려갑니다(연습: 바로)."); } else hwDone("블랭킹 패널을 달았습니다."); simSave(); return; }
  if (c==="aircon"){ hwDone(f.inlet?"시설팀 회신: 서버실 공조 정상, 냉복도 온도 22℃. 다른 랙 서버들도 정상입니다.":"시설팀 회신: 서버실 온도 정상."); return; }
  if (/^(cable|clean|sfp|remote|network)$/.test(c)){ const i=nxPort(w[1]); if (i<0){ ERRF=true; tprint(`사용법: hw ${c} <포트 1|2>${c==="cable"?" reseat|replace":c==="sfp"?" replace":""}`,"terr"); return; }
    const p=NET().p[i], nt=f.netc, fix=()=>{ f.netc=null; Object.assign(p,{link:1, admin:1, speed:25000, rx:-2.5, tx:-2.2, bias:7.2, mt:36.5, mod:"25G"}); nxResetErr(p); kLog(`bnxt_en 0000:31:00.0 ${NIF[i]}: NIC Link is Up, 25000 Mbps full duplex, Flow control: none`); };
    if (i===1){ hwDone("포트2 는 사용하지 않는 포트입니다(케이블 없음)."); return; }
    if (c==="clean"){ if (nt==="dirty"){ fix(); hwDone("광 커넥터(서버 쪽·패치 코드 양 끝)를 전용 클리너로 청소하고 다시 꽂았습니다. 수신 광량 -2.5 dBm 으로 회복."); } else hwDone(`광 커넥터를 청소했습니다. 재측정 결과 변화 없음(수신 ${p.rx.toFixed(1)} dBm).`); simSave(); return; }
    if (c==="cable"){ const act=w[2]||"reseat"; if (nt==="unplug"){ fix(); hwDone("광 케이블을 '딸깍' 소리가 날 때까지 끝까지 꽂았습니다. 링크 LED 초록."); }
      else if (act==="replace"&&(nt==="cable"||nt==="dirty")){ fix(); hwDone("새 광 패치 코드로 교체했습니다(꺾이지 않게 정리)."); }
      else { if (act==="replace"&&SIM.dr) drPen(5,"케이블 교체 — 이 장애에는 효과 없음"); hwDone(`케이블을 ${act==="replace"?"교체":"다시 꽂았"}습니다. 변화 없음.`); } simSave(); return; }
    if (c==="sfp"){ if (nt==="sfp"||nt==="10g"){ fix(); hwDone(nt==="10g"?"10G SFP+ 를 25G SFP28(25GBASE-SR) 모듈로 바꿨습니다. 25000 Mbps 로 링크.":"서버 쪽 SFP28 모듈을 새 것으로 교체했습니다. 송신 광량·bias 정상."); } else { if (SIM.dr) drPen(5,"SFP 교체 — 이 장애에는 효과 없음"); hwDone("SFP 를 교체했습니다. 재측정 결과 변화 없음."); } simSave(); return; }
    if (nt==="remote"){ fix(); hwDone("네트워크팀 회신: 스위치 쪽 SFP 송신 출력이 낮아 교체했습니다. 서버 수신 광량 -2.5 dBm 으로 회복."); } else hwDone("네트워크팀 회신: 스위치 포트·SFP 이상 없음."); simSave(); return; }
  if (c==="idrac"){ if (f.idrac==="hung"){ f.idrac=null; f.idracFix=1; hwDone("전면 i(System ID) 버튼을 16초 눌러 iDRAC 을 재시작했습니다(서버 OS 영향 없음). 연습: 바로 복구."); } else hwDone("iDRAC 을 재시작했습니다."); simSave(); return; }
  ERRF=true; tprint("hw: 모르는 조치입니다. hw help","terr"); };

/* ---------- 8. 시나리오 ---------- */
const DF=()=>(typeof SIM!=="undefined"&&SIM&&SIM.dr&&SIM.dr.f)||{};
const ago=m=>Date.now()-m*60000;
function drSel(sev, typ, msg, id){ selPush(sev, typ, msg); lcAdd(id||"-", "System Health", sev==="Ok"?"Informational":sev, msg); }
function fakeCrash(crash, gapMin){ const b=crash+gapMin*60000; SIM.msgs=(SIM.msgs||[]).filter(m=>m.t<crash||m.t>=b); SIM.prevBootAt=SIM.bootAt<crash?SIM.bootAt:crash-86400000*3; SIM.bootAt=b; SIM.lastCrash=crash; }
function setNet(o){ const p=NET().p[0]; Object.assign(p, o); p.t0=Date.now(); p.crc0=p.crc0||(o.crcR?Math.floor(o.crcR*1800):0); }
function preFlaps(n){ for (let i=n;i>=1;i--){ const t=ago(i*7+rnd(0,3)); kLog(`bnxt_en 0000:31:00.0 ${NIF[0]}: NIC Link is Down`,6,t); kLog(`bnxt_en 0000:31:00.0 ${NIF[0]}: NIC Link is Up, ${NET().p[0].speed} Mbps full duplex, Flow control: none`,6,t+2100); } NET().p[0].flap+=n; }
function snapKey(k0){ const P=racParse(k0), k=P&&P.rec?simKey(P):k0, d=SIM.dr; d.snap=d.snap||{}; if (!(k in d.snap)) d.snap[k]=(k in SIM.set)?SIM.set[k]:null; return k; }
function setBios(k0, v){ SIM.set[snapKey(k0)]=v; }
function freshRaid(){ delete SIM.raid; const R=PC(); return R; }
const NETEV=[[/ethtool\s+-m/,"ethtool -m (광 모듈 수치)"],[/ethtool\s+-S|ip\s+-s\s+l/,"ethtool -S / ip -s link (오류 카운터)"],[/dmesg|journalctl|\/var\/log/,"커널 로그의 링크 끊김 기록"],[/hw\s+look/,"hw look (현장 LED·케이블 확인)"]];
const DISKEV=[[/perccli\S*\s+\/c0(\s+show|\/eall\/sall|\s+\/eall)/,"perccli 로 디스크·VD 상태"],[/omreport\s+storage|racadm\s+storage/,"omreport/racadm storage"],[/getsel|lclog/,"iDRAC 로그(SEL/LC)"],[/locate/,"locate 로 슬롯 LED 확인"]];
const HWEV=[[/getsel|lclog|ipmitool\s+sel/,"iDRAC 로그(racadm getsel)"],[/getsensorinfo|omreport\s+chassis|ipmitool\s+sdr/,"센서 값"],[/hw\s+look/,"hw look (현장 확인)"]];
const SCN=[
 /* --- 네트워크 --- */
 {id:"net-dirty", cat:"네트워크", lv:2, t:"광 커넥터 오염 — 수신 광량 저하",
  tk:["모니터링 알림","dell-server 서비스망 패킷 손실 경보(간헐적). 사용자들이 '가끔 느리다'고 합니다."],
  set(f){ f.netc="dirty"; setNet({rx:-12.3, crcR:2.5, flapR:110000}); preFlaps(3); },
  ok:()=>!DF().netc, c:["광 커넥터 오염으로 수신 광량 저하 → CRC 오류·링크 끊김","스위치 포트 속도 설정 오류","NIC 드라이버 버그","IP 주소 충돌"],
  ev:NETEV, h:["ethtool -S eno12399np0 를 1분 간격으로 두 번 보세요. CRC 오류가 늘고 있나요?","ethtool -m eno12399np0 — 수신(Receiver signal) 값과 warning 줄을 보세요.","수신만 낮고 송신·bias 는 정상입니다. 가장 흔한 원인은 커넥터 먼지 → hw clean 1"],
  why:"수신 광량이 경고 기준(-11 dBm)보다 낮고(-12.3 dBm), CRC 오류가 계속 늘며 링크가 가끔 끊깁니다. 송신·bias·모듈 온도는 정상이라 내 SFP 고장이 아니라 빛이 들어오는 경로(커넥터 먼지·긁힘)가 원인입니다. 광 장애의 첫 조치는 '청소 후 재측정'.",
  fix:"hw clean 1 → ethtool -m 으로 수신 광량 회복 확인 → ethtool -S 의 CRC 가 더 이상 안 느는지 확인"},
 {id:"net-cable", cat:"네트워크", lv:3, t:"광 패치 코드 꺾임 — 광량은 경계, CRC 급증",
  tk:["사용자 문의","파일 전송이 자주 끊기고 재시도가 많습니다. 네트워크팀은 '스위치는 이상 없다'고 합니다."],
  set(f){ f.netc="cable"; setNet({rx:-9.6, crcR:6, flapR:70000}); preFlaps(5); },
  ok:()=>!DF().netc, c:["광 패치 코드 꺾임·손상 (광량은 기준 안쪽이지만 CRC 급증)","SFP 모듈 고장","스위치 쪽 송신 광 약함","MTU 불일치"],
  ev:NETEV, h:["ethtool -S 의 rx_fcs_err_frames 가 빠르게 늘고 있습니다.","ethtool -m 의 수신 광량은 경고 기준 안쪽(-9.6 dBm)이라 '애매'합니다. 송신·bias 는?","청소로 안 되면 케이블 자체를 의심합니다. hw look 으로 케이블 상태를 보세요 → hw cable 1 replace"],
  why:"광량 수치만 보면 기준 안쪽이라 놓치기 쉬운 경우입니다. 하지만 CRC 오류가 초당 몇 개씩 늘고 링크가 끊깁니다. 송신·SFP 는 정상, 청소해도 그대로 → 케이블(패치 코드) 꺾임·손상. 현장에서 보면 케이블 정리대에서 심하게 꺾여 있습니다.",
  fix:"hw clean 1(효과 없음 확인) → hw look → hw cable 1 replace → ethtool -S 로 CRC 증가 멈춤 확인"},
 {id:"net-sfp", cat:"네트워크", lv:2, t:"서버 SFP 노후 — 송신 출력 저하",
  tk:["네트워크팀","스위치 쪽에서 dell-server 포트의 수신 광량이 낮고 링크가 가끔 끊긴다고 연락이 왔습니다. 서버 쪽 확인 부탁드립니다."],
  set(f){ f.netc="sfp"; setNet({tx:-9.2, bias:11.6, mt:71.5, flapR:80000}); preFlaps(3); },
  ok:()=>!DF().netc, c:["서버 SFP 모듈 노후·고장 (송신 출력 저하·bias 전류 상승·과열)","광 커넥터 오염","케이블 빠짐","스위치 포트 설정 오류"],
  ev:NETEV, h:["상대가 '받는 빛이 약하다'고 합니다. 그 빛은 누가 보내나요?","ethtool -m — Laser output power(송신)와 Laser bias current 를 보세요.","송신이 낮은데 bias 전류는 높고 모듈이 뜨겁다 = 레이저 노후 → hw sfp 1 replace"],
  why:"스위치가 받는 빛 = 서버가 보내는 빛입니다. 서버 SFP 의 송신 출력이 경고 이하(-9.2 dBm)인데 레이저 bias 전류는 경고 이상(11.6 mA), 모듈 온도도 높습니다. 레이저가 늙어 전류를 올려도 빛이 약한 전형적인 SFP 노후입니다.",
  fix:"ethtool -m 으로 송신·bias 확인 → hw sfp 1 replace → 네트워크팀에 스위치 쪽 수신 광량 재확인 요청"},
 {id:"net-remote", cat:"네트워크", lv:3, t:"상대(스위치) 쪽 송신 광 약함",
  tk:["모니터링 알림","dell-server 인터페이스 오류 증가 경보. 서버 담당자 확인 바랍니다."],
  set(f){ f.netc="remote"; setNet({rx:-13.6, crcR:3, flapR:95000}); preFlaps(2); },
  ok:()=>!DF().netc, c:["상대(스위치) 쪽 SFP 송신 광 약함 — 네트워크팀 점검 요청","서버 SFP 고장","서버 NIC 고장","케이블 빠짐"],
  ev:NETEV.concat([[/hw\s+clean/,"청소 후 재측정"]]), h:["ethtool -m 에서 수신 광량이 경고 이하입니다. 송신·bias 는 어떤가요?","청소해도 수신이 그대로라면, 빛을 보내는 쪽은 어디일까요?","우리 쪽은 정상 — 증거(ethtool -m 수치)를 들고 네트워크팀에 요청 → hw remote 1"],
  why:"수신 광량만 낮고(-13.6 dBm) 서버 쪽 송신·bias·온도는 정상, 청소해도 변화가 없습니다. 이 빛은 스위치가 보내는 것이므로 상대편 SFP·포트를 봐야 합니다. 서버 부품을 바꾸지 말고 수치를 근거로 네트워크팀에 요청하는 것이 정답입니다.",
  fix:"ethtool -m(수신만 낮음) → hw clean 1(변화 없음) → hw remote 1 (네트워크팀 점검 요청)"},
 {id:"net-unplug", cat:"네트워크", lv:1, t:"광 케이블 빠짐 — 링크 다운",
  tk:["고객 전화","서버에 접속이 안 됩니다! iDRAC 웹은 들어가져요."],
  set(f){ f.netc="unplug"; setNet({link:0, rx:-40}); const t=ago(14); kLog(`bnxt_en 0000:31:00.0 ${NIF[0]}: NIC Link is Down`,6,t); osLog("NetworkManager[901]",`<info>  [${(t/1000).toFixed(4)}] device (${NIF[0]}): state change: activated -> unavailable (reason 'carrier-changed', sys-iface-state: 'managed')`,{t:t+4000}); },
  ok:()=>!DF().netc, c:["서비스 랜(광) 케이블 빠짐/헐거움 → 링크 다운","서버 OS 멈춤","iDRAC 고장","IP 충돌"],
  ev:[[/ip\s+(a|l)/,"ip a / ip link (NO-CARRIER)"],[/ethtool/,"ethtool (Link detected: no)"],[/dmesg|journalctl|\/var\/log/,"로그의 Link is Down 시각"],[/hw\s+look/,"hw look"]],
  h:["iDRAC 으로 콘솔에 들어온 상태입니다. OS 는 살아 있네요. ip a 를 보세요.","NO-CARRIER = 반대편 신호 없음. ethtool eno12399np0 의 Link detected 는?","현장 확인 → hw look → hw cable 1 reseat"],
  why:"OS 는 정상이고 iDRAC 도 되지만 서비스 포트가 NO-CARRIER, Link detected: no 입니다. 로그에 'NIC Link is Down' 시각이 남아 있어 그때 누군가 케이블을 건드렸음을 알 수 있습니다.",
  fix:"ip a → ethtool → 로그로 끊긴 시각 확인 → hw cable 1 reseat"},
 {id:"net-10g", cat:"네트워크", lv:2, t:"25G 포트에 10G SFP+ — 속도 저하",
  tk:["백업 담당","어젯밤 백업이 평소보다 2.5배 오래 걸렸습니다. 지난주 정기 점검 때 광 모듈을 한 번 갈았다고 합니다."],
  set(f){ f.netc="10g"; setNet({speed:10000, mod:"10G", tx:-2.6, rx:-2.9}); const t=ago(60*24*5); kLog(`bnxt_en 0000:31:00.0 ${NIF[0]}: NIC Link is Up, 10000 Mbps full duplex, Flow control: none`,6,Math.max(t,SIM.bootAt+7000)); },
  ok:()=>!DF().netc, c:["25G 포트에 10G SFP+ 모듈이 꽂혀 10G 로 연결","디스크(RAID) 성능 저하","BIOS 절전 설정","광 커넥터 오염"],
  ev:[[/ethtool\s+eno|ethtool\s+eno\S*\s*\|/,"ethtool (Speed)"],[/ethtool\s+-m/,"ethtool -m (Transceiver type)"],[/iperf3/,"iperf3 (실제 속도)"],[/hw\s+look/,"hw look (SFP 라벨)"]],
  h:["ethtool eno12399np0 의 Speed 는 몇인가요? 이 포트는 25G 입니다.","ethtool -m 의 Transceiver type 을 보세요.","10G Base-SR 모듈 → hw sfp 1 replace (25G SFP28 로)"],
  why:"링크가 10000Mb/s 로 붙어 있고 ethtool -m 의 Transceiver type 이 10G Base-SR 입니다. 점검 때 25G SFP28 대신 10G SFP+ 를 꽂아 속도가 40% 로 떨어졌습니다. 에러가 없어 경보도 안 울리는 '조용한' 장애입니다.",
  fix:"ethtool(Speed 10000) → ethtool -m(10G Base-SR) → hw sfp 1 replace → ethtool 로 25000 확인"},
 {id:"net-mtu", cat:"네트워크", lv:2, t:"NIC 교체 후 MTU 1500 — 점보프레임 불일치",
  tk:["스토리지팀","NAS(192.168.0.20) 마운트는 되는데 큰 파일 복사가 멈춥니다. NAS 쪽은 MTU 9000(점보프레임)입니다. 어제 이 서버 NIC 교체 작업이 있었습니다."],
  set(f){ f.netc="mtu"; NET().p[0].mtu=1500; f.mtuNeed=1; },
  ok:()=>NET().p[0].mtu>=9000, c:["NIC 교체 후 MTU 가 1500 으로 돌아가 점보프레임(9000)과 불일치","광 커넥터 오염","NAS 디스크 고장","기본 게이트웨이 없음"],
  ev:[[/ip\s+(a|l)/,"ip a / ip link (mtu 값)"],[/ping\s+.*-M\s+do|ping\s+.*-s\s+8972/,"ping -M do -s 8972 (점보 경로 시험)"]],
  h:["ip link 에서 eno12399np0 의 mtu 는 몇인가요?","ping -M do -s 8972 192.168.0.20 으로 9000 바이트가 지나가는지 시험해 보세요.","ip link set dev eno12399np0 mtu 9000"],
  why:"작은 패킷(ls, 마운트)은 되고 큰 패킷만 막히는 전형적인 MTU 불일치입니다. NIC 를 바꾸면서 설정이 기본값 1500 으로 돌아갔습니다. ping -M do -s 8972 가 'message too long, mtu=1500' 으로 바로 증명됩니다.",
  fix:"ip link → ping -M do -s 8972 192.168.0.20 → ip link set dev eno12399np0 mtu 9000 → 다시 ping 으로 확인 (영구 반영은 nmcli/netplan)"},
 {id:"net-gw", cat:"네트워크", lv:1, t:"기본 게이트웨이 누락",
  tk:["고객 전화","같은 사무실 서버끼리는 되는데, 다른 층 서버나 외부로는 연결이 안 됩니다. 어제 IP 설정을 바꿨어요."],
  set(f){ f.netc="gw"; NET().gw=0; },
  ok:()=>!!NET().gw, c:["기본 게이트웨이(default route) 누락","DNS 서버 고장","케이블 빠짐","방화벽 차단"],
  ev:[[/ip\s+r/,"ip r (default via 없음)"],[/ping/,"ping 으로 같은 대역 vs 다른 대역 비교"]],
  h:["ping 192.168.0.1 (게이트웨이)과 ping 8.8.8.8 결과를 비교하세요.","ip r 에 default via … 줄이 있나요?","ip route add default via 192.168.0.1"],
  why:"같은 대역은 되고 다른 대역만 'Network is unreachable' 입니다. 라우팅 표에 default 줄이 없어 밖으로 나갈 길을 모릅니다. IP 설정 변경 때 게이트웨이를 빠뜨린 경우입니다.",
  fix:"ping 비교 → ip r → ip route add default via 192.168.0.1 (영구 반영은 nmcli/netplan)"},
 /* --- 스토리지 --- */
 {id:"disk-fail", cat:"스토리지", lv:1, t:"RAID5 디스크 고장 (핫스페어 없음)",
  tk:["iDRAC 경고 메일","[dell-server] Storage: Critical — 디스크 관련 경고가 왔습니다."],
  set(f){ freshRaid(); drVd(5,[2,3,4],"DATA"); const R=PC(), p=pcPd(3), t=ago(26); p.state="UBad"; pcVdSync();
    mrLog(`State change on ${pdLbl(3)} from ONLINE(18) to FAILED(11)`,"CRIT",t); mrLog("State change on VD 01/1 from OPTIMAL(3) to DEGRADED(2)","CRIT",t+200); mrLog(`State change on ${pdLbl(3)} from FAILED(11) to UNCONFIGURED_BAD(1)`,"CRIT",t+400);
    drSel("Critical","Drive Slot","Fault detected on drive 3 in disk drive bay 1.","PDR1"); drSel("Warning","Storage","Virtual Disk 1 on Integrated RAID Controller 1 has become degraded."); },
  ok:raidOK, c:["DATA RAID5 의 3번 디스크 고장 (VD Degraded)","OS 디스크(VD0) 고장","PERC 컨트롤러 고장","백플레인 케이블 불량"], ev:DISKEV,
  h:["perccli /c0 show 로 RAID 상태를 보세요(설치돼 있음 — 전체 경로는 접수 내용 참고).","UBad 디스크 번호 확인 → 교체 전에 start locate 로 LED 를 켜 두세요.","hw disk 3 replace → show rebuild 로 진행률 확인"],
  why:"PD 3번이 ONLINE→FAILED→UNCONFIGURED_BAD 로 바뀌고 VD1(RAID5)이 Degraded 입니다. 핫스페어가 없어 자동 리빌드가 안 됐습니다. 같은 슬롯에 새 디스크를 넣으면 PERC 가 자동으로 리빌드합니다.",
  fix:"perccli /c0 show → /c0/e64/s3 start locate → hw disk 3 replace → /c0/eall/sall show rebuild → VD Optl 확인"},
 {id:"disk-pf", cat:"스토리지", lv:2, t:"디스크 고장 예측(SMART) — 선제 교체",
  tk:["iDRAC 경고 메일","[dell-server] Storage: Warning — 서비스는 정상입니다. 조치가 필요한가요?"],
  set(f){ freshRaid(); drVd(1,[2,3],"DATA"); const p=pcPd(2); p.pf=true; const t=ago(180); mrLog(`Predictive failure: ${pdLbl(2)}`,"WARN",t);
    drSel("Warning","Storage","Predictive failure reported for Disk 2 in Backplane 1 of Integrated RAID Controller 1.","PDR16"); },
  ok:raidOK, c:["2번 디스크 고장 예측(SMART) — 고장 전에 미리 교체","2번 디스크 이미 고장","RAID 구성 오류","컨트롤러 펌웨어 문제"], ev:DISKEV.concat([[/show\s+all|smartctl/,"show all / smartctl (예측 고장 근거)"]]),
  h:["perccli /c0/e64/s2 show all 의 Predictive Failure Count · S.M.A.R.T alert 를 보세요.","아직 Onln(동작 중)입니다. 그냥 뽑으면 안 됩니다 — RAID 에서 먼저 빼야 합니다.","perccli /c0/e64/s2 set offline → hw disk 2 replace → 리빌드 확인"],
  why:"디스크가 스스로 '곧 고장 난다'(SMART 예측)고 알린 상태입니다. 데이터는 아직 안전하지만 RAID1 의 한쪽이 언제 죽을지 모릅니다. 계획된 시간에 RAID 에서 빼고(set offline) 교체해 리빌드합니다. 실제 PERC 에는 'Replace Member'(복사 후 교체) 기능도 있습니다.",
  fix:"show all 로 근거 확인 → set offline → hw disk 2 replace → 리빌드 완료 확인"},
 {id:"disk-foreign", cat:"스토리지", lv:2, t:"교체 디스크에 Foreign 정보 — 리빌드 안 됨",
  tk:["협력사 기사","어제 3번 디스크를 교체했는데 iDRAC 에 아직도 Degraded 로 나옵니다. 디스크가 또 불량인가요?"],
  set(f){ freshRaid(); drVd(1,[2,3],"DATA"); const p=pcPd(3); Object.assign(p,{state:"UGood", dg:null, frgn:true}); pcVdSync(); const t=ago(20*60);
    mrLog(`State change on ${pdLbl(3)} from ONLINE(18) to FAILED(11)`,"CRIT",t-86400000/2); mrLog(`Inserted: ${pdLbl(3)}`,"INFO",t); mrLog("Foreign Configuration Detected","WARN",t+500);
    drSel("Warning","Storage","Virtual Disk 1 on Integrated RAID Controller 1 has become degraded."); },
  ok:raidOK, c:["교체 디스크에 다른 서버 RAID 정보(Foreign)가 남아 자동 리빌드가 안 됨","교체 디스크도 불량","RAID 를 새로 만들어야 함","컨트롤러 고장"], ev:DISKEV.concat([[/\/fall\s+show/,"/c0/fall show (Foreign 확인)"]]),
  h:["perccli /c0/eall/sall show — 3번 디스크의 State·DG 칸을 보세요.","DG 가 F = Foreign. import 하면 남의 RAID 가 붙습니다(감점!).","/c0/fall del → /c0/e64/s3 add hotsparedrive (바로 리빌드)"],
  why:"교체용 디스크가 다른 서버에서 쓰던 것이라 예전 RAID 정보(Foreign)가 남아 있습니다. PERC 는 남의 데이터를 지키려고 이런 디스크를 자동으로 쓰지 않습니다. Foreign 을 지우고(del) 핫스페어로 지정하면 비어 있는 RAID 자리를 채우며 리빌드합니다.",
  fix:"/c0/eall/sall show (F 확인) → /c0/fall show → /c0/fall del → /c0/e64/s3 add hotsparedrive → 리빌드 확인", badImport:1},
 {id:"disk-rebuild", cat:"스토리지", lv:2, t:"리빌드 진행 중 — 재부팅 보류",
  tk:["고객 전화","서버가 오늘따라 느립니다. 재부팅하면 빨라질 것 같은데 지금 바로 재부팅해도 되죠?"],
  set(f){ freshRaid(); drVd(5,[2,3,5],"DATA"); const p5=pcPd(5), p4=pcPd(4), t=ago(40); p5.state="UBad"; p4.state="Rbld"; p4.dg=p5.dg; p5.dg=null; p4.rb={t0:Date.now()-20000, dur:110000}; pcVdSync(); f.noReboot=1;
    mrLog(`State change on ${pdLbl(5)} from ONLINE(18) to FAILED(11)`,"CRIT",t); mrLog(`State change on ${pdLbl(4)} from HOT SPARE(02) to REBUILD(14)`,"INFO",t+300); mrLog(`Rebuild automatically started on ${pdLbl(4)}`,"INFO",t+310);
    drSel("Critical","Drive Slot","Fault detected on drive 5 in disk drive bay 1.","PDR1"); },
  ok:raidOKrb, c:["RAID 리빌드 진행 중이라 느림 — 끝날 때까지 재부팅 보류, 끝나면 5번 디스크 교체","메모리 부족","재부팅하면 해결됨","네트워크 지연"], ev:DISKEV.concat([[/show\s+rebuild/,"show rebuild (진행률)"]]),
  h:["perccli /c0 show — Rbld 디스크가 있나요?","/c0/eall/sall show rebuild 로 진행률·남은 시간을 보세요.","재부팅하지 말고 기다렸다가 고장 난 5번을 hw disk 5 replace (새 핫스페어로 지정)"],
  why:"5번 디스크가 고장 나 핫스페어(4번)가 리빌드 중입니다. 리빌드 동안은 디스크 I/O 가 많아 느린 것이 정상입니다. 이때 재부팅하면 리빌드가 처음부터 다시 시작되고(일부 컨트롤러는 이어서 하지만 위험 시간이 길어짐) 다른 디스크까지 죽으면 데이터가 사라집니다. 고객에게 '진행 중, 끝나면 정상'이라고 안내하는 것이 정답.",
  fix:"perccli /c0 show(Rbld 확인) → show rebuild → 재부팅 보류 안내 → 리빌드 완료 후 hw disk 5 replace"},
 {id:"perc-wt", cat:"스토리지", lv:3, t:"PERC 배터리 고장 → Write-Through",
  tk:["DB 담당","어제부터 DB 쓰기 지연이 10배로 늘었습니다. 읽기는 평소와 같습니다. 디스크 경고는 없습니다."],
  set(f){ freshRaid(); f.perc="wt"; const R=PC(); R.cache="WT"; const t=ago(60*16); mrLog("BBU disabled; changing WB virtual disks to WT","WARN",t); mrLog("Policy change on VD 00/0 to [ID=00,dcp=01,ccp=00,ap=0,dc=0,dbgi=0,S=0|0] from [ID=00,dcp=01,ccp=01,ap=0,dc=0,dbgi=0,S=0|0]","INFO",t+300);
    drSel("Warning","Storage","(연습) The battery on Integrated RAID Controller 1 has failed."); },
  ok:()=>!DF().perc, c:["PERC 캐시 배터리 고장 → 쓰기 캐시가 Write-Back 에서 Write-Through 로 바뀜","디스크 고장","CPU 절전 설정","네트워크 지연"],
  ev:[[/perccli\S*\s+\/c0\/v|perccli\S*\s+\/c0\s+show/,"perccli VD 캐시 정책(Cache 칸)"],[/\/cv\s+show|\/bbu\s+show/,"perccli /c0/cv show (배터리)"],[/getsel|lclog|dmesg|journalctl/,"로그의 WB→WT 전환 기록"]],
  h:["쓰기만 느리다 = 쓰기 캐시를 의심. perccli /c0/vall show 의 Cache 칸을 보세요(RWBD vs RWTD).","perccli /c0/cv show 로 배터리 상태를 보세요.","poweroff → hw perc-battery replace → racadm serveraction powerup"],
  why:"PERC 는 배터리(정전 대비 캐시 보호)가 고장 나면 데이터를 지키려고 쓰기 캐시를 Write-Back→Write-Through 로 자동 전환합니다. 디스크 고장이 없어 경보가 약하지만 쓰기 성능은 크게 떨어집니다. 로그의 'changing WB virtual disks to WT' 가 결정적 증거.",
  fix:"perccli /c0/vall show (RWTD) → /c0/cv show (Failed) → poweroff → hw perc-battery replace → powerup → Cache RWBD 확인"},
 {id:"fs-full", cat:"스토리지", lv:1, t:"/ 파일시스템 100% — 대용량 파일 방치",
  tk:["앱 담당","앱 로그에 'No space left on device' 가 찍히고 파일 저장이 안 됩니다."],
  set(f){ const p="/tmp/db_backup_20261214.tar"; UFS.f[p]="(연습) 836G 크기의 DB 백업 파일 — 백업 후 지우지 않고 방치됨"; ufsSave(); f.fs={k:"full",p}; SIM.dr.files=[p];
    const t=ago(35); osLog("systemd-journald[512]","Failed to write entry (24 items, 812 bytes), ignoring: No space left on device",{lv:3,t}); osLog("systemd-journald[512]","Failed to write entry (21 items, 640 bytes), ignoring: No space left on device",{lv:3,t:t+60000}); },
  ok:()=>!fsFull(), c:["/tmp 에 남겨진 대용량 백업 파일로 / 파일시스템 100%","디스크 고장","inode 고갈","메모리 부족"],
  ev:[[/^df\b|\|\s*df|df\s+-h/,"df -h (Use% 100%)"],[/\bdu\b/,"du -sh /* (큰 폴더 찾기)"],[/ls\s+.*\/tmp/,"ls -l /tmp"]],
  h:["df -h 로 어느 파일시스템이 꽉 찼는지 보세요.","du -sh /* 로 큰 폴더를 찾고, 그 안을 다시 du / ls 로 보세요.","필요 없는 파일인지 확인 후 rm /tmp/db_backup_20261214.tar"],
  why:"/ 가 100% 입니다. du 로 내려가 보면 /tmp 에 836G 백업 파일이 남아 있습니다. 백업 담당에게 '복사 끝났는지' 확인한 뒤 지웁니다. 실무에서는 지우기 전 확인(누구 파일인지, 다른 곳에 사본이 있는지)이 꼭 필요합니다.",
  fix:"df -h → du -sh /* → du -sh /tmp/* → 담당 확인 → rm 파일 → df -h 확인"},
 {id:"fs-inode", cat:"스토리지", lv:3, t:"inode 고갈 — 용량은 남았는데 '공간 없음'",
  tk:["앱 담당","'No space left on device' 오류가 나는데 df -h 를 보면 공간이 반 넘게 남아 있습니다. 이상하네요?"],
  set(f){ const d="/tmp/.sess_cache"; if (!UFS.d.includes(d)) UFS.d.push(d); for (let i=1;i<=5;i++) UFS.f[`${d}/sess_${String(i).padStart(9,"0")}`]="(연습) 세션 파일 — 실제로는 이런 파일이 4,800만 개"; ufsSave(); f.fs={k:"inode",p:d}; SIM.dr.dirs=[d];
    osLog("systemd-journald[512]","Failed to create new runtime journal: No space left on device",{lv:3,t:ago(25)}); },
  ok:()=>!fsFull(), c:["작은 세션 파일 수천만 개로 inode(파일 개수 한도) 고갈","/ 용량 100%","디스크 고장","권한 문제"],
  ev:[[/df\s+-\w*i/,"df -i (IUse% 100%)"],[/du\s+.*--inodes/,"du --inodes (파일 개수 많은 폴더)"],[/df\s+-h/,"df -h (용량은 남음)"]],
  h:["용량이 아니라 '파일 개수' 한도일 수 있습니다. df -i 를 보세요.","du --inodes -s /tmp/* 로 파일이 많은 폴더를 찾으세요(ls -a 로 숨김 폴더도).","rm -rf /tmp/.sess_cache (앱 담당 확인 후) — 근본 원인은 앱의 세션 정리 설정"],
  why:"리눅스 파일시스템은 용량과 별개로 '파일 개수(inode)' 한도가 있습니다. 앱이 세션 파일을 지우지 않아 4,800만 개가 쌓여 inode 가 100% 입니다. df -h 만 보면 놓치는 대표적인 함정.",
  fix:"df -h(여유 있음) → df -i(100%) → du --inodes 로 폴더 찾기 → rm -rf /tmp/.sess_cache → 앱 세션 정리 설정 요청"},
 /* --- 전원·냉각·하드웨어 --- */
 {id:"psu-in", cat:"전원·냉각", lv:1, t:"PSU2 전원선 빠짐",
  tk:["iDRAC 경고 메일","[dell-server] Power Supply: Critical — 서버는 정상 동작 중입니다."],
  set(f){ f.psu={n:2,k:"in"}; drSel("Critical","Power Supply","The power input for power supply 2 is lost.","PSU0003"); drSel("Critical","Power Supply","Power supply redundancy is lost.","RDU0012"); },
  ok:()=>!DF().psu, c:["PSU2 전원선 빠짐/헐거움 (입력 전원 없음)","PSU2 고장","PDU 전체 정전","메인보드 고장"], ev:HWEV,
  h:["racadm getsel 의 메시지를 그대로 읽어 보세요. 'failed' 인가요, 'input is lost' 인가요?","input lost = PSU 에 전기가 안 들어옴. hw look 으로 PSU 뒤를 보세요.","hw psu 2 reseat"],
  why:"'The power input for power supply 2 is lost'(PSU0003) = PSU 고장이 아니라 PSU 에 들어오는 전기가 없다는 뜻입니다. 현장에서 보면 전원선이 반쯤 빠져 있습니다. 다시 꽂으면 끝 — PSU 를 교체할 필요가 없습니다.",
  fix:"racadm getsel → hw look → hw psu 2 reseat → getsel 에서 restored · redundant 확인"},
 {id:"psu-fail", cat:"전원·냉각", lv:2, t:"PSU2 자체 고장",
  tk:["iDRAC 경고 메일","[dell-server] Power Supply: Critical."],
  set(f){ f.psu={n:2,k:"fail"}; drSel("Critical","Power Supply","(연습) Power supply 2 has failed."); drSel("Critical","Power Supply","Power supply redundancy is lost.","RDU0012"); },
  ok:()=>!DF().psu, c:["PSU2 자체 고장 (전원선은 정상)","전원선 빠짐","PDU 정전","파워 캡 설정 오류"], ev:HWEV,
  h:["getsel 메시지가 'input lost' 인지 'failed' 인지 구분하세요.","hw look — PSU2 LED 색은? 전원선은?","선은 잘 꽂혀 있고 LED 주황 깜빡임 → hw psu 2 replace (핫스왑)"],
  why:"이번엔 전원선은 멀쩡하고 PSU LED 가 주황으로 깜빡입니다. 다시 꽂아도 그대로 → PSU 자체 고장. Dell PSU 는 핫스왑이라 서버를 끄지 않고 교체합니다(다른 PSU 1개로 버티는 동안).",
  fix:"getsel → hw look → (hw psu 2 reseat 해도 그대로) → hw psu 2 replace"},
 {id:"psu-grid", cat:"전원·냉각", lv:3, t:"PSU 두 개가 같은 PDU — 이중화 무력화",
  tk:["시설팀","어젯밤 02시 PDU-A 점검 작업 때 이 서버만 꺼졌다 켜졌습니다. PSU 가 두 개인데 왜 꺼졌나요?"],
  set(f){ f.psu={n:2,k:"grid"}; const crash=ago(7*60+12); fakeCrash(crash, 9);
    osLog("chronyd[845]","Selected source 203.0.113.30 (time.bora.net)",{t:crash-3600000}); osLog("systemd[1]","Starting sysstat-collect.service - system activity accounting tool...",{t:crash-60000});
    drSel("Critical","Power Supply","The power input for power supply 1 is lost.","PSU0003"); drSel("Critical","Power Supply","The power input for power supply 2 is lost.","PSU0003"); drSel("Ok","Power Supply","The input power for power supply 1 has been restored."); drSel("Ok","Power Supply","The input power for power supply 2 has been restored."); },
  ok:()=>!DF().psu, c:["PSU 두 개가 모두 같은 PDU(A)에 연결 — 전원 이중화가 실제로는 안 됨","PSU2 고장","OS 가 스스로 종료","UPS 고장"],
  ev:HWEV.concat([[/last\s+-x|last\b/,"last -x (crash 기록)"],[/journalctl\s+.*-b\s+-1/,"journalctl -b -1 (직전 부팅 마지막 기록)"],[/uptime/,"uptime"]]),
  h:["racadm getsel — PSU 1·2 의 input lost 가 같은 시각인가요?","last -x · journalctl -b -1 -n 20 — 정상 종료 기록이 있나요?","hw look 으로 전원선이 어느 PDU 에 꽂혔는지 → hw psu 2 grid b"],
  why:"SEL 에 PSU1·2 가 같은 시각에 input lost — 두 PSU 가 같은 PDU 에 꽂혀 있어 PDU-A 를 끄자 둘 다 꺼졌습니다. OS 기록은 종료 과정 없이 뚝 끊기고(last -x 에 crash) 9분 뒤 새로 부팅합니다. PSU 가 두 개여도 전원선이 서로 다른 PDU(A/B)에 가야 이중화입니다.",
  fix:"getsel(동시 input lost) → last -x / journalctl -b -1 → hw look → hw psu 2 grid b"},
 {id:"fan", cat:"전원·냉각", lv:1, t:"팬 3번 고장",
  tk:["iDRAC 경고 메일","[dell-server] Fans: Critical."],
  set(f){ f.fan=3; drSel("Critical","Fan","(연습) Fan 3 RPM is less than the lower critical threshold."); drSel("Critical","Fan","Fan redundancy is lost."); },
  ok:()=>!DF().fan, c:["팬 3번 고장(0 RPM)","서버실 온도 높음","CPU 과부하","온도 센서 고장"], ev:HWEV,
  h:["racadm getsensorinfo 또는 omreport chassis fans 로 팬 RPM 을 보세요.","0 RPM 인 팬 번호는? 나머지 팬은 왜 빨리 돌까요?","hw fan 3 replace (핫스왑)"],
  why:"팬 3번이 0 RPM, 나머지 팬은 부족한 바람을 메우려 고속 회전합니다. Dell 팬은 핫스왑이라 덮개를 열고 바로 교체합니다(오래 열어 두면 온도 상승 — 빨리).",
  fix:"getsensorinfo → hw fan 3 replace → 팬 RPM · 이중화 복구 확인"},
 {id:"inlet", cat:"전원·냉각", lv:2, t:"흡기 온도 높음 — 블랭킹 패널 없음",
  tk:["iDRAC 경고 메일","[dell-server] Temperatures: Warning. 서버실 다른 장비는 경고가 없습니다."],
  set(f){ f.inlet=1; drSel("Warning","Temperature","The system inlet temperature is greater than the upper warning threshold."); },
  ok:()=>!DF().inlet, c:["랙 빈칸에 블랭킹 패널이 없어 뒤쪽 뜨거운 공기가 앞으로 넘어옴","팬 고장","CPU 과부하","온도 센서 고장"], ev:HWEV.concat([[/hw\s+aircon/,"시설팀 확인"]]),
  h:["흡기(Inlet) 온도가 높습니다. 팬은 정상인가요?","서버실 전체 문제인지(hw aircon) 이 서버 주변 문제인지 구분하세요.","hw look → hw blank install"],
  why:"흡기 온도만 높고 팬·CPU 는 정상, 서버실·옆 랙도 정상입니다. 이 서버 위 빈칸에 블랭킹 패널이 없어 뒤(뜨거운 쪽) 공기가 앞으로 새어 들어와 다시 빨려 들어갑니다. 서버 부품 문제가 아니라 랙 정리 문제.",
  fix:"getsensorinfo(Inlet 높음, 팬 정상) → hw aircon(정상) → hw look → hw blank install"},
 {id:"cpuhot", cat:"전원·냉각", lv:3, t:"CPU1 만 과열 — 히트싱크 장착 불량",
  tk:["앱 담당","같은 모델 서버보다 배치 작업이 30% 느립니다. 가끔 온도 경고가 왔다가 사라집니다."],
  set(f){ f.cpuhot=1; drSel("Warning","Temperature","(연습) CPU 1 temperature is greater than the upper warning threshold."); if (!ISAMD()){ const t=ago(30); kLog("CPU12: Core temperature above threshold, cpu clock throttled (total events = 1532)",4,t); kLog("CPU12: Package temperature above threshold, cpu clock throttled (total events = 1611)",4,t+20); } },
  ok:()=>!DF().cpuhot, c:["CPU1 히트싱크 장착 불량·서멀 그리스 경화 → CPU1 만 과열·클럭 저하","서버실 온도 높음","팬 고장","BIOS 절전 설정"], ev:HWEV.concat([[/dmesg|journalctl/,"커널 로그 throttled 기록"]]),
  h:["getsensorinfo — CPU1 과 CPU2 온도를 비교하세요. 흡기·팬은?","CPU 하나만 뜨겁다면 공기 문제가 아니라 그 CPU 와 히트싱크 사이 문제.","poweroff → hw heatsink 1 reseat → racadm serveraction powerup"],
  why:"흡기·팬은 정상인데 CPU1 만 30℃ 이상 뜨겁고, 커널은 클럭을 내려(throttled) 버팁니다. 성능 저하는 이 때문입니다. 히트싱크 나사가 덜 조여졌거나 서멀 그리스가 굳은 경우 — 전원을 끄고 재장착합니다.",
  fix:"getsensorinfo(CPU1만 높음) → dmesg | grep -i throttl → poweroff → hw heatsink 1 reseat → powerup"},
 {id:"cover", cat:"전원·냉각", lv:1, t:"덮개 열림(Intrusion)",
  tk:["iDRAC 경고 메일","[dell-server] Intrusion: Critical. 어제 메모리 증설 작업이 있었습니다."],
  set(f){ f.cover=1; drSel("Critical","Physical Security","The chassis is open while the power is on."); },
  ok:()=>!DF().cover, c:["작업 후 덮개 래치가 덜 닫힘","보안 침입","센서 고장","메모리 불량"], ev:HWEV,
  h:["getsel 메시지를 읽어 보세요.","hw look 으로 덮개 상태를 보세요.","hw cover close"],
  why:"작업 후 덮개 래치를 끝까지 안 내려 Intrusion 경고가 났습니다. 덮개가 열리면 내부 공기 흐름도 바뀌어 온도가 오를 수 있습니다.",
  fix:"getsel → hw look → hw cover close"},
 {id:"cmos", cat:"전원·냉각", lv:2, t:"CMOS 배터리 소모",
  tk:["iDRAC 경고 메일","[dell-server] Batteries: Critical. 정전 후 다시 켰더니 BIOS 날짜가 이상했다고 합니다."],
  set(f){ f.cmos=1; drSel("Critical","Battery","(연습) The system board battery is low."); },
  ok:()=>!DF().cmos, c:["메인보드 CMOS(코인) 배터리 소모","PERC 캐시 배터리 고장","PSU 고장","iDRAC 고장"], ev:HWEV,
  h:["omreport chassis 나 getsel 에서 어떤 배터리인지 보세요(system board vs PERC).","system board battery = 메인보드 코인 전지(CR2032).","poweroff → hw battery replace → powerup → 시간 확인"],
  why:"system board battery 는 BIOS 설정·시계를 유지하는 코인 전지입니다. 다 닳으면 전원이 끊겼을 때 시간·설정이 초기화됩니다. PERC 배터리와 헷갈리지 않는 것이 포인트.",
  fix:"getsel(system board battery) → poweroff → hw battery replace → powerup → timedatectl 확인"},
 /* --- 메모리 --- */
 {id:"mem-ce", cat:"메모리", lv:1, t:"DIMM_A3 정정 가능 오류 반복",
  tk:["iDRAC 경고 메일","[dell-server] Memory: Non-Critical."],
  set(f){ f.dimm={s:"A3",k:"ce",ce:37}; drSel("Warning","Memory","Correctable memory error rate exceeded for DIMM_A3."); const amd=ISAMD();
    for (let i=6;i>=1;i--) kLog(amd?`EDAC MC0: 1 CE on mc#0csrow#2channel#0 (csrow:2 channel:0 page:0x1f3a${i}b offset:0x${i}40 grain:64 syndrome:0x${i}c2)`:`EDAC MC0: 1 CE memory read error on CPU_SrcID#0_MC#1_Chan#0_DIMM#0 (channel:0 slot:0 page:0x1f3a${i}b offset:0x0 grain:32 syndrome:0x0 - err_code:0x0000:0x009f)`,4,ago(i*9)); },
  ok:()=>!DF().dimm, c:["DIMM_A3 정정 가능 오류 반복 → 교체 대상","DIMM_A1 고장","CPU 고장","OS 메모리 누수"], ev:HWEV.concat([[/edac|dmesg|journalctl/,"OS 의 EDAC 오류 기록"]]),
  h:["getsel 에 슬롯 이름이 나옵니다.","edac-util 이나 dmesg | grep -i edac 로 OS 쪽 오류 횟수도 보세요.","poweroff → hw dimm A3 replace → racadm serveraction powerup"],
  why:"정정 가능 오류(CE)는 ECC 가 고쳐서 당장 문제는 없지만, iDRAC 이 '빈도 초과'로 경고했습니다. 같은 DIMM 에서 계속 나면 비정정 오류(UE, 서버 멈춤)로 갈 수 있어 교체합니다. OS 는 채널 번호로, iDRAC 은 슬롯 이름(DIMM_A3)으로 알려 줍니다.",
  fix:"getsel(DIMM_A3) → edac-util → poweroff → hw dimm A3 replace → powerup"},
 {id:"mem-few", cat:"메모리", lv:3, t:"정정 오류 몇 건 — 교체 불필요(관찰)",
  tk:["모니터링 알림","dell-server 에서 EDAC CE(메모리 정정 오류) 1건 발생. 메모리 교체해야 하나요?"],
  set(f){ f.dimm={s:"B1",k:"few"}; kLog("EDAC MC0: 1 CE memory read error on CPU_SrcID#0_MC#1_Chan#0_DIMM#0 (channel:0 slot:0 page:0x2a1f3 offset:0x0 grain:32 syndrome:0x0 - err_code:0x0000:0x009f)",4,ago(42)); },
  ok:()=>true, ans:1, c:["정정 오류 소수 — 임계치 미만, 교체 없이 기록하고 추이 관찰","DIMM 즉시 교체","서버 즉시 재부팅","CPU 교체"], ev:[[/getsel|lclog/,"iDRAC 로그에 메모리 경고가 있는지"],[/edac|dmesg|journalctl/,"OS 오류 횟수"],[/omreport\s+chassis|getsensorinfo/,"메모리 상태"]],
  h:["iDRAC(getsel)에도 메모리 경고가 있나요?","edac-util 로 전체 횟수를 보세요. 며칠 동안 몇 건인가요?","Dell 은 '빈도 초과' 때 iDRAC 경고를 냅니다. 그 전이면 → drill answer 로 '관찰' 보고"],
  why:"ECC 메모리는 우주선·전기 잡음 때문에 가끔 1비트 오류가 납니다. 며칠에 1~2건, iDRAC 경고 없음이면 교체 기준이 아닙니다. 무조건 교체하면 비용·작업 위험만 늘어납니다. 기록하고 같은 DIMM 에서 늘어나는지 지켜봅니다.",
  fix:"getsel(경고 없음) → edac-util(2건) → 교체 없이 관찰 보고"},
 {id:"mem-ue", cat:"메모리", lv:2, t:"비정정 메모리 오류 → 갑자기 재부팅",
  tk:["고객 전화","서버가 혼자 재부팅됐어요! 40분쯤 전입니다. 지금은 다시 돌아가는데 원인이 뭔가요?"],
  set(f){ f.dimm={s:"B2",k:"ue"}; const crash=ago(42); fakeCrash(crash, 6);
    osLog("systemd[1]","Starting sysstat-collect.service - system activity accounting tool...",{t:crash-120000}); kLog("mce: [Hardware Error]: Machine check events logged",4,crash-90000);
    drSel("Critical","Memory","Multi-bit memory errors detected on a memory device at location(s) DIMM_B2."); drSel("Critical","System Event","(연습) A fatal error was detected on a component; the system was reset."); },
  ok:()=>!DF().dimm, c:["DIMM_B2 비정정(멀티비트) 메모리 오류로 시스템이 멈추고 재시작","OS 커널 버그","정전","누군가 재부팅함"], ev:HWEV.concat([[/last|uptime/,"uptime / last -x (crash)"],[/journalctl\s+.*-b\s+-1/,"journalctl -b -1 (직전 부팅 끝)"]]),
  h:["uptime 과 last -x — 정상 종료(shutdown) 기록이 있나요?","journalctl -b -1 -n 20 은 뚝 끊깁니다. OS 가 남기지 못한 원인은 iDRAC(getsel)에 있습니다.","poweroff → hw dimm B2 replace → racadm serveraction powerup"],
  why:"OS 로그는 종료 과정 없이 끊겼습니다(last -x: crash). 이럴 때 답은 iDRAC 에 있습니다 — Multi-bit memory error(비정정 오류)는 ECC 로도 못 고쳐 서버를 멈춥니다. DIMM_B2 교체 대상.",
  fix:"uptime · last -x → journalctl -b -1 → racadm getsel(DIMM_B2 multi-bit) → poweroff → hw dimm B2 replace → powerup"},
 /* --- OS·서비스 --- */
 {id:"time", cat:"OS·서비스", lv:2, t:"chronyd 중지 — 시간 틀어짐",
  tk:["앱 담당","앱 로그 시간이 실제보다 7분쯤 늦습니다. 가끔 로그인 인증(Kerberos)도 실패합니다."],
  set(f){ f.svc={chrony:"inactive"}; f.svcT=ago(60*17); SIM.clockOff=-437; const t=f.svcT; osLog("systemd[1]",`Stopping ${DSVC.chrony.u()}.service - ${DSVC.chrony.d()}...`,{t}); osLog("chronyd[845]","chronyd exiting",{t:t+100}); osLog("systemd[1]",`${DSVC.chrony.u()}.service: Deactivated successfully.`,{t:t+200}); osLog("systemd[1]",`Stopped ${DSVC.chrony.u()}.service - ${DSVC.chrony.d()}.`,{t:t+300}); },
  ok:()=>!SIM.clockOff&&!(DF().svc||{}).chrony, c:["시간 동기화 서비스(chronyd)가 멈춰 OS 시계가 틀어짐","CMOS 배터리 소모","iDRAC 시간 오류","시간대(Timezone) 설정 오류"],
  ev:[[/timedatectl/,"timedatectl (synchronized: no)"],[/chronyc/,"chronyc tracking"],[/systemctl\s+status\s+chrony/,"systemctl status chronyd"],[/\bdate\b/,"date"]],
  h:["timedatectl — System clock synchronized 와 NTP service 는?","chronyc tracking 이 되나요? 안 되면 systemctl status chronyd(Ubuntu 는 chrony).","systemctl start chronyd (+ enable) → chronyc tracking 확인"],
  why:"누군가 chronyd 를 멈춘 뒤 OS 시계가 조금씩 틀어져 7분 넘게 늦어졌습니다. Kerberos 는 5분 넘게 차이 나면 인증을 거부합니다. 시간 동기화 서비스를 다시 켜면 makestep 설정으로 시계가 한 번에 맞춰집니다.",
  fix:"timedatectl → systemctl status chronyd → systemctl start chronyd → chronyc tracking"},
 {id:"rsyslog", cat:"OS·서비스", lv:3, t:"rsyslog 죽음 — 로그 파일만 멈춤",
  tk:["중앙 로그 담당","어제 21시 이후로 dell-server 로그가 로그 서버에 안 들어옵니다. 서버는 정상 동작한다고 합니다."],
  set(f){ const t=ago(60*17); f.svc={rsyslog:"failed"}; f.svcT=t; f.rsys={from:t, to:null}; osLog("systemd[1]","rsyslog.service: Main process exited, code=killed, status=9/KILL",{t,lv:3}); osLog("systemd[1]","rsyslog.service: Failed with result 'signal'.",{t:t+50,lv:4}); },
  ok:()=>!(DF().svc||{}).rsyslog, c:["rsyslog 서비스가 죽어 로그 파일 기록·원격 전송이 멈춤 (journal 에는 남아 있음)","디스크 꽉 참","네트워크 끊김","시간 틀어짐"],
  ev:[[/tail|cat|less|more/,"로그 파일 마지막 시각 확인"],[/journalctl/,"journalctl (여기엔 최신 기록이 있음)"],[/systemctl\s+(status\s+rsyslog|--failed|list-units)/,"systemctl status rsyslog / --failed"]],
  h:["tail /var/log/messages(Ubuntu 는 syslog)의 마지막 시각과 date 를 비교하세요.","journalctl -n 5 에는 최신 기록이 있나요? 둘의 차이는?","systemctl --failed → systemctl restart rsyslog"],
  why:"로그 파일(/var/log/messages·syslog)과 원격 전송은 rsyslog 가 하고, journalctl 은 systemd-journald 가 따로 저장합니다. rsyslog 만 죽어서 파일은 어제 21시에서 멈췄고 journal 에는 계속 쌓였습니다. 그 사이 기록은 파일에서 영영 빠집니다.",
  fix:"tail 로그 파일(멈춘 시각) vs journalctl(최신) → systemctl --failed → systemctl restart rsyslog"},
 {id:"oom", cat:"OS·서비스", lv:2, t:"OOM Killer — 앱 메모리 과다",
  tk:["앱 담당","웹 서비스(tomcat)가 새벽에 죽었습니다. 메모리(하드웨어) 불량 아닌가요? 교체해 주세요."],
  set(f){ const t=ago(60*5); f.svc={tomcat:"oom"}; f.svcT=t+800;
    kLog("java invoked oom-killer: gfp_mask=0x140cca(GFP_HIGHUSER_MOVABLE|__GFP_COMP), order=0, oom_score_adj=0",4,t); kLog("Out of memory: Killed process 4211 (java) total-vm:521538212kB, anon-rss:498123004kB, file-rss:0kB, shmem-rss:0kB, UID:1001 pgtables:982340kB oom_score_adj:0",3,t+300);
    osLog("systemd[1]","tomcat.service: A process of this unit has been killed by the OOM killer.",{t:t+600,lv:4}); osLog("systemd[1]","tomcat.service: Main process exited, code=killed, status=9/KILL",{t:t+700,lv:4}); osLog("systemd[1]","tomcat.service: Failed with result 'oom-kill'.",{t:t+800,lv:4}); },
  ok:()=>!(DF().svc||{}).tomcat, c:["앱(Java) 메모리 사용 과다로 OOM Killer 가 프로세스 종료 — 하드웨어 문제 아님","메모리(DIMM) 불량","디스크 꽉 참","CPU 과열"],
  ev:[[/dmesg|journalctl|\/var\/log/,"커널 로그의 Out of memory 기록"],[/systemctl\s+status\s+tomcat|--failed/,"systemctl status tomcat (oom-kill)"],[/getsel|edac/,"하드웨어 메모리 오류가 없는지 확인"],[/free/,"free"]],
  h:["systemctl status tomcat — Result 가 무엇인가요?","dmesg | grep -i 'out of memory' — 누가 메모리를 얼마나 썼나요?","하드웨어 오류(getsel·edac-util)는 없습니다 → systemctl restart tomcat + 앱 담당에 힙 설정 검토 요청"],
  why:"커널이 메모리가 바닥나자 가장 많이 쓰던 java(약 498GB)를 강제 종료(OOM Killer)했습니다. iDRAC·EDAC 에 메모리 하드웨어 오류는 없습니다. 원인은 앱의 메모리 사용(힙 설정·누수)이고, 부품 교체는 해결책이 아닙니다.",
  fix:"systemctl status tomcat(oom-kill) → dmesg 의 OOM 기록 → getsel·edac-util(하드웨어 정상) → systemctl restart tomcat → 앱 담당에 전달"},
 {id:"ssh-brute", cat:"OS·서비스", lv:2, t:"SSH 무차별 대입 시도",
  tk:["보안팀","dell-server 에서 로그인 실패 경보가 수백 건 발생했습니다. 침해됐는지 확인해 주세요."],
  set(f){ const b=ago(130), users=["root","root","admin","oracle","test","root","ubuntu","root"];
    for (let i=0;i<64;i++){ const u=users[i%users.length], inv=!/^root$/.test(u), t=b+i*110000+rnd(0,40000), port=40000+rnd(0,25000);
      osLog(`sshd[${7000+i}]`,inv?`Invalid user ${u} from 203.0.113.77 port ${port}`:`Failed password for root from 203.0.113.77 port ${port} ssh2`,{t,f:"auth",lv:5});
      if (inv) osLog(`sshd[${7000+i}]`,`Failed password for invalid user ${u} from 203.0.113.77 port ${port} ssh2`,{t:t+900,f:"auth",lv:5}); }
    osLog("sshd[9911]","Accepted password for engineer from 192.168.0.10 port 53311 ssh2",{t:ago(20),f:"auth"}); },
  ok:()=>true, ans:1, c:["외부 IP(203.0.113.77)의 SSH 무차별 대입 시도 — 성공한 로그인은 없음, 차단 요청","관리자 비밀번호가 유출돼 침입당함","시간 틀어짐","사용자 비밀번호 오타"],
  ev:[[/secure|auth\.log|journalctl\s+.*-u\s+ssh/,"로그인 기록 파일(/var/log/secure · auth.log)"],[/grep\s+.*Accepted/i,"grep Accepted (성공한 로그인)"],[/grep\s+.*Failed/i,"grep Failed (실패 출처)"],[/\blast\b|\bwho\b/,"last / who"]],
  h:["RHEL 은 /var/log/secure, Ubuntu 는 /var/log/auth.log 에 로그인 기록이 있습니다.","grep 'Failed password' 로 실패가 어디서 오는지, grep Accepted 로 성공한 로그인이 누구인지 보세요.","성공은 내부(192.168.0.10)뿐 → drill answer 로 보고(차단은 보안팀·방화벽)"],
  why:"한 외부 IP 가 root·admin 등 흔한 계정으로 계속 비밀번호를 대입했지만 Accepted(성공)는 내부 관리 PC 뿐입니다. 침해 흔적은 없고 '시도'입니다. 보고 내용: 출처 IP, 기간, 성공 여부, 권고(방화벽 차단·root SSH 로그인 금지·키 인증).",
  fix:"grep 'Failed password' /var/log/secure → grep Accepted → last → 보고"},
 /* --- iDRAC --- */
 {id:"idrac-hung", cat:"iDRAC", lv:2, t:"iDRAC 응답 없음",
  tk:["운영팀","iDRAC 웹이 안 열립니다. 서버(OS)는 정상이고 SSH 도 됩니다."],
  set(f){ f.idrac="hung"; kLog("ipmi_si IPI0001:00: (연습) IPMI message handler: BMC returned incorrect response, expected netfn 7 cmd 35, got netfn 7 cmd 1",4,ago(50)); },
  ok:()=>DF().idrac!=="hung", c:["iDRAC(BMC) 멈춤 — OS 에서 ipmitool mc reset cold 또는 System ID 버튼 16초로 재시작","서버 OS 멈춤","관리망 스위치 고장","iDRAC 라이선스 만료"],
  ev:[[/ping\s+.*(idrac|192\.168\.0\.12)/,"ping iDRAC"],[/^racadm/,"OS 안 racadm 실패 확인"],[/ipmitool/,"ipmitool"],[/hw\s+look/,"hw look (iDRAC 포트 링크)"]],
  h:["ping idrac 와 OS 안의 racadm getsysinfo 를 해 보세요.","케이블 링크는 정상(hw look)인데 대답이 없다 = iDRAC 자체가 멈춤.","ipmitool mc reset cold (OS 에서) 또는 hw idrac reset (현장 버튼)"],
  why:"OS 는 정상이고 iDRAC 포트 링크도 켜져 있는데 ping·racadm·웹이 모두 안 됩니다. iDRAC 펌웨어가 멈춘 것으로, iDRAC 만 재시작하면 됩니다(서버 OS 영향 없음). 재발하면 iDRAC 펌웨어 업데이트를 검토합니다.",
  fix:"ping idrac · racadm 실패 확인 → ipmitool mc reset cold (또는 hw idrac reset) → 몇 분 뒤 ping·웹 확인"},
 {id:"idrac-dup", cat:"iDRAC", lv:3, t:"iDRAC IP 충돌",
  tk:["운영팀","iDRAC 웹이 됐다 안 됐다 합니다. 가끔 전혀 다른 장비의 로그인 화면이 뜹니다."],
  set(f){ f.idrac="dup"; f.ipOrig=IDRAC_IP(); snapKey("iDRAC.IPv4Static.Address"); snapKey("iDRAC.IPv4.DHCPEnable"); },
  ok:()=>IDRAC_IP()!==DF().ipOrig, c:["다른 장비가 같은 IP 를 사용 — iDRAC IP 충돌","iDRAC 고장","관리망 케이블 불량","브라우저 캐시"],
  ev:[[/ping\s+.*(idrac|192\.168\.0\.12)/,"ping (DUP!)"],[/arping/,"arping (MAC 두 개)"],[/getniccfg|getsysinfo|get\s+idrac\.nic/i,"iDRAC 자기 MAC 확인"]],
  h:["ping idrac 결과에 (DUP!) 가 있나요?","arping -c 3 192.168.0.120 — 대답하는 MAC 이 몇 개인가요?","충돌 장비를 찾는 동안 iDRAC 을 비어 있는 IP 로 → racadm set iDRAC.IPv4Static.Address 192.168.0.121"],
  why:"같은 IP 에 두 장비가 대답해(ping DUP!, arping MAC 2개) 접속할 때마다 운에 따라 다른 장비로 갑니다. Dell MAC(D0:94:66…)이 아닌 쪽이 범인입니다. IP 관리 대장을 확인해 한쪽을 바꿉니다.",
  fix:"ping(DUP!) → arping(MAC 2개) → racadm getsysinfo(내 MAC) → racadm set iDRAC.IPv4Static.Address <빈 IP> (DHCP 꺼진 고정 IP 기준)"},
 /* --- BIOS --- */
 {id:"bios-vt", cat:"BIOS", lv:2, t:"BIOS 가상화 꺼짐",
  tk:["가상화 담당","새로 받은 서버에서 VM 이 안 켜집니다. 'KVM 가속을 쓸 수 없다'고 나옵니다."],
  set(f){ setBios("BIOS.ProcSettings.ProcVirtualization","Disabled"); f.bios=1; },
  ok:()=>racGet("BIOS.ProcSettings.ProcVirtualization")==="Enabled", c:["BIOS 가상화(Virtualization Technology) 꺼짐","메모리 부족","가상화 라이선스","CPU 고장"],
  ev:[[/lscpu/,"lscpu (Virtualization 줄 없음)"],[/virt-host-validate/,"virt-host-validate"],[/dmesg|journalctl/,"커널 로그 kvm 메시지"],[/racadm\s+get\s+bios\.procsettings/i,"racadm get BIOS.ProcSettings"]],
  h:["lscpu 에 Virtualization: 줄이 있나요?","dmesg | grep -i kvm · virt-host-validate","racadm set BIOS.ProcSettings.ProcVirtualization Enabled → racadm jobqueue create BIOS.Setup.1-1 → 재부팅"],
  why:"BIOS 에서 가상화가 꺼져 있으면 OS 에 VT-x/AMD-V 가 안 보이고 KVM 이 켜지지 않습니다. BIOS 설정은 값을 바꾸고(set) 작업을 만들고(jobqueue) 재부팅해야 적용됩니다.",
  fix:"lscpu · dmesg | grep kvm → racadm set … ProcVirtualization Enabled → jobqueue create → reboot → lscpu 확인"},
 {id:"bios-ht", cat:"BIOS", lv:2, t:"논리 프로세서(HT) 꺼짐",
  tk:["앱 담당","같은 모델 서버인데 이 서버만 CPU 개수가 절반으로 보이고 처리량도 낮습니다."],
  set(f){ setBios("BIOS.ProcSettings.LogicalProc","Disabled"); f.bios=1; },
  ok:()=>racGet("BIOS.ProcSettings.LogicalProc")==="Enabled", c:["BIOS 논리 프로세서(하이퍼스레딩) 꺼짐","CPU 한 개 고장","OS 라이선스 제한","메모리 부족"],
  ev:[[/lscpu|nproc|\/proc\/cpuinfo/,"lscpu (Thread(s) per core)"],[/racadm\s+get\s+bios\.procsettings/i,"racadm get BIOS.ProcSettings"]],
  h:["lscpu 의 Thread(s) per core 는?","racadm get BIOS.ProcSettings.LogicalProc","Enabled 로 set → jobqueue create → 재부팅"],
  why:"Thread(s) per core 가 1 = 하이퍼스레딩(Logical Processor) 꺼짐. 소켓·코어 수는 정상이라 CPU 고장이 아닙니다. 보안 정책이나 특정 SW 라이선스 때문에 일부러 끄는 경우도 있으니 바꾸기 전에 사유를 확인합니다.",
  fix:"lscpu → racadm get … LogicalProc → set Enabled → jobqueue create → reboot"},
 {id:"bios-prof", cat:"BIOS", lv:3, t:"시스템 프로필 절전형 — 응답 시간 들쭉날쭉",
  tk:["거래 시스템 담당","응답 시간이 가끔 튑니다. 같은 역할의 다른 서버는 '성능 최적화' 프로필이라고 들었습니다. 하드웨어는 다 정상이랍니다."],
  set(f){ setBios("BIOS.SysProfileSettings.SysProfile","PerfPerWattOptimizedOs"); f.bios=1; },
  ok:()=>racGet("BIOS.SysProfileSettings.SysProfile")==="PerfOptimized", c:["BIOS 시스템 프로필이 절전형(Performance Per Watt (OS)) — 클럭이 오르내림","CPU 고장","네트워크 지연","메모리 부족"],
  ev:[[/cpupower/,"cpupower frequency-info (governor·클럭)"],[/racadm\s+get\s+bios\.sysprofile/i,"racadm get BIOS.SysProfileSettings"]],
  h:["cpupower frequency-info — governor 와 현재 클럭은?","racadm get BIOS.SysProfileSettings.SysProfile","PerfOptimized 로 set → jobqueue create → 재부팅"],
  why:"절전형 프로필은 한가할 때 클럭을 내리고 바쁠 때 올립니다. 평균 성능은 비슷해도 '올라가는 순간'의 지연이 응답 시간 튐으로 보입니다. 지연에 민감한 서버는 Performance 프로필로 맞춥니다(전력은 더 씀).",
  fix:"cpupower frequency-info → racadm get … SysProfile → set PerfOptimized → jobqueue create → reboot"},
];
function raidOKrb(){ const R=SIM.raid; if (!R) return true; pcTick(); return !R.pds.some(p=>p.state==="Rbld") && R.vds.every(v=>v.st==="Optl"); }
const DRS=id=>SCN.find(s=>s.id===id);

/* ---------- 9. 훈련 진행 ---------- */
const DRH=()=>{ try{ return JSON.parse(localStorage.getItem("dellDrill"))||[]; }catch(e){ return []; } };
const DRHsave=h=>{ try{ localStorage.setItem("dellDrill", JSON.stringify(h.slice(-100))); }catch(e){} };
const LVK={1:"쉬움",2:"보통",3:"어려움"}, stars=n=>"★".repeat(n)+"☆".repeat(3-n);
const DR_STO=sc=>sc&&sc.cat==="스토리지"&&!/^fs-/.test(sc.id);
const pcCmd=()=>{ const t=PC().tool; return `${PC_PKG[t].dir}/${t}`; };
const drTxt=(sc,s)=>DR_STO(sc)?String(s).replace(/\bperccli(64|2)?(?=\s)/g, pcCmd()):String(s);
function drPreinstall(sc){ if (!DR_STO(sc)) return; const d=SIM.dr, t=PC().tool, I=PCI();
  d.pcKeep={inst:{...I.inst}, pk:(APT().pk||{})[PC_PKG[t].pkg]||null}; if (!I.inst[t]) pcInstall(t, drRH()?"rpm":"deb"); }
function drPcRestore(d){ if (!d.pcKeep) return; const t=(SIM.raid&&SIM.raid.tool)||PC().tool, I=PCI(); I.inst=d.pcKeep.inst; const pk=APT().pk; if (d.pcKeep.pk) pk[PC_PKG[t].pkg]=d.pcKeep.pk; else if (!d.pcKeep.inst[t]) delete pk[PC_PKG[t].pkg]; }
function drTicket(sc){ const d=SIM.dr, t=new Date(d.t0), p=n=>String(n).padStart(2,"0");
  tprint(`<div class="tles"><span class="th">[장애 접수] ${p(t.getHours())}:${p(t.getMinutes())} · ${esc(sc.tk[0])} · 난이도 ${stars(sc.lv)}</span><div>"${esc(sc.tk[1])}"</div>${DR_STO(sc)?`<div class="tdim">RAID 도구: ${esc(PC().name)} → ${esc(PC().tool)} 설치돼 있음 · PATH 에 없으니 전체 경로로 실행: <span class="tlink" data-run="${esc(pcCmd())} /c0 show">${esc(pcCmd())} /c0 show</span></div>`:""}<div class="tdim">대상: PowerEdge ${esc(MODEL())} · ${drRH()?"RHEL 9":"Ubuntu 24.04"} · 서비스 IP 192.168.0.50 · iDRAC ${esc(DF().ipOrig||IDRAC_IP())}</div>
  <div class="tdim">할 일: ① 지금 있는 명령으로 원인을 찾고 ② 조치하고 ③ <span class="tlink" data-run="drill answer">drill answer</span> 로 원인을 보고합니다. 현장 조치는 <span class="tlink" data-run="hw help">hw</span> · 막히면 <span class="tlink" data-run="drill hint">drill hint</span>(감점 10) · 포기 <span class="tlink" data-run="drill giveup">drill giveup</span></div></div>`); }
function drStart(sc, les){ if (SIM.dr) drClean(true);
  if (typeof incEnd==="function" && SIM.inc) incEnd(true);
  const ord=les?sc.c.map((_,i)=>i):sc.c.map((_,i)=>i).sort(()=>Math.random()-.5);
  if (SIM.power!=="ON"){ SIM.power="ON"; SIM.bootAt=Date.now()-3*86400000; tprint('<span class="tdim">(훈련) 서버를 켠 상태로 시작합니다.</span>'); }
  selEnsure(); SIM.dr={id:sc.id, t0:Date.now(), f:{}, pen:[], hint:0, wrong:0, cmds:[], ord, fixed:false, prevFault:SIM.fault,
    keep:{sel:SIM.sel.length, selAdd:SIM.selAdd.length, lc:(SIM.lc||[]).length, bootAt:SIM.bootAt, prevBootAt:SIM.prevBootAt, lastCrash:SIM.lastCrash}};
  SIM.fault=false; sc.set(SIM.dr.f); drPreinstall(sc); simSave(); buildFS(); drTicket(sc); drBtn(); }
function drClean(quiet){ const d=SIM.dr; if (!d) return;
  Object.entries(d.snap||{}).forEach(([k,v])=>{ if (v==null) delete SIM.set[k]; else SIM.set[k]=v; delete SIM.pend[k]; });
  (d.files||[]).forEach(p=>delete UFS.f[p]); (d.dirs||[]).forEach(dd=>{ UFS.d=UFS.d.filter(x=>x!==dd&&!x.startsWith(dd+"/")); Object.keys(UFS.f).forEach(k=>{ if (k.startsWith(dd+"/")) delete UFS.f[k]; }); }); ufsSave();
  const K=d.keep; if (K){ SIM.msgs=(SIM.msgs||[]).filter(m=>!m.dr); if (Array.isArray(SIM.sel)) SIM.sel.length=Math.min(SIM.sel.length,K.sel); if (SIM.selAdd) SIM.selAdd.length=Math.min(SIM.selAdd.length,K.selAdd); if (SIM.lc) SIM.lc.splice(0, Math.max(0,SIM.lc.length-K.lc));
    if (SIM.power==="ON" && SIM.lastCrash!==K.lastCrash){ SIM.bootAt=K.bootAt; SIM.prevBootAt=K.prevBootAt; SIM.lastCrash=K.lastCrash; } }
  drPcRestore(d); delete SIM.net; delete SIM.raid; SIM.clockOff=0; SIM.fault=d.prevFault; delete SIM.dr; simSave(); buildFS(); drBtn(); }
function drEvid(sc){ const C=SIM.dr.cmds; return sc.ev.map(([re,l])=>[l, C.some(c=>re.test(c))]); }
function drFinish(giveup){ const d=SIM.dr, sc=DRS(d.id), sec=Math.round((Date.now()-d.t0)/1000), pen=d.pen.reduce((s,x)=>s+x[0],0);
  const score=giveup?0:Math.max(0, 100-d.hint*10-d.wrong*15-pen), gr=giveup?"-":score>=90?"S":score>=75?"A":score>=60?"B":"C", E=drEvid(sc);
  const L=[`<div class="tles"><span class="th">${giveup?"[훈련 포기]":"[훈련 완료]"} ${esc(sc.cat)} · ${esc(sc.t)}</span>`,
    `<div>점수 <b>${score}</b> (${gr}) · 걸린 시간 ${Math.floor(sec/60)}분 ${sec%60}초 · 힌트 ${d.hint}회 · 오답 ${d.wrong}회</div>`];
  if (d.pen.length) L.push(`<div class="twarn">감점: ${d.pen.map(x=>`-${x[0]} ${esc(x[1])}`).join(" / ")}</div>`);
  L.push(`<div><b>정답</b>: ${esc(sc.c[0])}</div>`,`<div><b>해설</b>: ${esc(sc.why)}</div>`,`<div><b>정석 순서</b>: <code>${esc(drTxt(sc,sc.fix))}</code></div>`,
    `<div><b>확인한 증거</b>: ${E.map(([l,ok])=>`${ok?'<span class="tok">✔</span>':'<span class="tdim">○</span>'} ${esc(l)}`).join(" · ")}</div>`,
    `<div class="tdim">○ 표시는 이번에 확인하지 않은 증거입니다. 실무 보고서에는 '무엇을 보고 그렇게 판단했는지'를 함께 적습니다. 다음 훈련: <span class="tlink" data-run="drill">drill</span> · 기록: <span class="tlink" data-run="drill history">drill history</span></div></div>`);
  tprint(L.join(""));
  const H=DRH(); H.push({id:sc.id, t:sc.t, cat:sc.cat, score, sec, giveup:!!giveup, at:nowStr()}); DRHsave(H);
  drClean(true); }
function drOnReboot(kind){ const d=SIM.dr, f=d.f; if (f.noReboot && SIM.raid && SIM.raid.pds.some(p=>p.state==="Rbld")){ drPen(30,"리빌드 중 재부팅 — 리빌드가 처음부터 다시 시작되고 위험 시간이 길어짐"); SIM.raid.pds.forEach(p=>{ if (p.rb) p.rb.t0=Date.now()+20000; }); simSave(); } }
function drTick(){ const d=SIM.dr; if (!d) return; const sc=DRS(d.id); if (!sc){ delete SIM.dr; return; }
  const n=SIM.net; if (n){ const p=n.p[0]; if (p.flapR && nxUp(p)){ if (!p.lf) p.lf=Date.now(); if (Date.now()-p.lf>p.flapR){ p.lf=Date.now(); p.flap++; nicFlap(); } } }
  if (d.f.bios && racGet("BIOS.ProcSettings.ProcVirtualization")==="Disabled"){ const k="kvm"+SIM.bootAt; if (!d[k]){ d[k]=1; kLog(ISAMD()?"kvm_amd: SVM not enabled (by BIOS) in MSR_VM_CR on CPU 0":"kvm_intel: VMX not enabled (by BIOS) in MSR_IA32_FEAT_CTL on CPU 0",3,Math.min(Date.now(),SIM.bootAt+4100)); } }
  if (d.f.perc && SIM.raid) SIM.raid.cache="WT";
  let fixed=false; try{ fixed=!!sc.ok(); }catch(e){}
  if (fixed && !d.fixed){ d.fixed=true; if (!sc.ans && !d.ansOK) tprint(`<span class="tok">[훈련] 조치 결과가 정상으로 확인됐습니다.</span> 이제 <span class="tlink" data-run="drill answer">drill answer</span> 로 원인을 보고하세요.`); }
  if (!fixed) d.fixed=false;
  if (d.fixed && d.ansOK) return drFinish();
  simSave(); }
runCmd=(orig=>function(raw){ const d=SIM&&SIM.dr; if (d){ const s=String(raw||"").trim(); if (s && !/^drill\b/.test(s)){ d.cmds.push(s); if (d.cmds.length>300) d.cmds.shift(); }
    const sc=DRS(d.id); if (sc&&sc.badImport && /\/fall\s+import(?!\s+preview)/i.test(s)) drPen(25,"Foreign import — 교체용 디스크의 남의 RAID 를 붙임(데이터 꼬임 위험). 교체 디스크는 del 이 정답"); }
  const r=orig.apply(this, arguments); try{ if (SIM.dr && !/^\s*drill\b/.test(String(raw||""))) drTick(); }catch(e){ console.error(e); } return r; })(runCmd);
simTick=(orig=>function(){ const r=orig.apply(this, arguments); try{ if (SIM.dr && !REBOOTING && SIM.power==="ON" && !SIM.dr.fixed) drTick(); }catch(e){} return r; })(simTick);
CMDS.drill=function(a){ const w=a.map(x=>String(x).toLowerCase()), c=w[0]||"", d=SIM.dr;
  if (!c){ if (d){ const sc=DRS(d.id); drTicket(sc); const s=Math.round((Date.now()-d.t0)/1000); tprint(`<span class="tdim">진행 ${Math.floor(s/60)}분 ${s%60}초 · 힌트 ${d.hint}/3 · 조치 ${d.fixed?"완료":"미완"} · 원인 보고 ${d.ansOK?"완료":"미완"}</span>`); return; } return CMDS.drill(["start"]); }
  if (c==="start"||c==="new"){ if (d && !w.includes("force") && !w.includes("lesson")){ ERRF=true; tprint("진행 중인 훈련이 있습니다. drill 로 상황을 보거나 drill giveup 후 새로 시작하세요.","terr"); return; }
    const q=w[1]||"", H=DRH().slice(-6).map(x=>x.id); let pool=SCN;
    if (/^\d+$/.test(q)) pool=[SCN[+q-1]].filter(Boolean); else if (DRS(q)) pool=[DRS(q)];
    else if (/^(쉬움|easy|1)$/.test(q)) pool=SCN.filter(s=>s.lv===1); else if (/^(보통|normal|2)$/.test(q)) pool=SCN.filter(s=>s.lv===2); else if (/^(어려움|hard|3)$/.test(q)) pool=SCN.filter(s=>s.lv===3);
    else if (q) pool=SCN.filter(s=>s.cat.toLowerCase().includes(q)||s.cat.replace(/·/g,"").includes(q));
    if (!pool.length){ ERRF=true; tprint("해당하는 시나리오가 없습니다. drill list","terr"); return; }
    const fresh=pool.filter(s=>!H.includes(s.id)); drStart(pick(fresh.length?fresh:pool), w.includes("lesson")); return; }
  if (c==="list"){ const cats=[...new Set(SCN.map(s=>s.cat))], H=DRH();
    tprint(`<span class="th">장애 훈련 시나리오 ${SCN.length}개 (제목은 풀고 나서 공개)</span>`+cats.map(ct=>`<div><b>${esc(ct)}</b> ${SCN.map((s,i)=>[s,i]).filter(([s])=>s.cat===ct).map(([s,i])=>{ const best=H.filter(h=>h.id===s.id&&!h.giveup).reduce((m,h)=>Math.max(m,h.score),-1); return `<span class="tlink" data-run="drill start ${i+1}">#${i+1}</span><span class="tdim">${stars(s.lv)}${best>=0?` ${best}점`:""}</span>`; }).join(" · ")}</div>`).join("")
      +`<div class="tdim">drill start (랜덤) · drill start 번호 · drill start 쉬움|보통|어려움 · drill start 네트워크|스토리지|전원|메모리|OS|iDRAC|BIOS</div>`); return; }
  if (c==="history"){ const H=DRH(); if (!H.length){ tprint("아직 훈련 기록이 없습니다. drill 로 시작하세요."); return; } const avg=Math.round(H.filter(h=>!h.giveup).reduce((s,h)=>s+h.score,0)/Math.max(1,H.filter(h=>!h.giveup).length));
    printLines(["날짜                 분야        점수  시간    시나리오"].concat(H.slice(-20).map(h=>`${h.at.replace("T"," ")}  ${h.cat.padEnd(8)} ${h.giveup?" 포기":String(h.score).padStart(4)}  ${String(Math.floor(h.sec/60)).padStart(2)}:${String(h.sec%60).padStart(2,"0")}   ${h.t}`),["",`총 ${H.length}회 · 평균 ${avg}점 (이 브라우저에만 저장)`])); return; }
  if (!d){ ERRF=true; tprint("진행 중인 훈련이 없습니다. drill 로 시작하세요.","terr"); return; }
  const sc=DRS(d.id);
  if (c==="hint"){ if (d.hint>=sc.h.length){ tprint("힌트를 모두 봤습니다. 막히면 drill giveup 으로 해설을 보세요."); return; } tprint(`<span class="twarn">[힌트 ${d.hint+1}/${sc.h.length}] (−10)</span> ${esc(drTxt(sc,sc.h[d.hint]))}`); d.hint++; simSave(); return; }
  if (c==="answer"){ const n=parseInt(w[1]);
    if (!n){ tprint(`<span class="th">원인 보고 — 가장 맞는 것을 고르세요 (오답 −15)</span>`+d.ord.map((oi,i)=>`<div><span class="tlink" data-run="drill answer ${i+1}">${i+1})</span> ${esc(sc.c[oi])}</div>`).join("")+`<div class="tdim">drill answer 번호</div>`); return; }
    const oi=d.ord[n-1]; if (oi==null){ ERRF=true; tprint(`1~${sc.c.length} 중에서 고르세요.`,"terr"); return; }
    if (d.ansOK){ tprint("이미 원인을 보고했습니다."); return; }
    if (oi!==0){ d.wrong++; simSave(); ERRF=true; tprint(`<span class="twarn">오답 (−15)</span> — 증거를 더 모아 보세요. drill hint 도 있습니다.`); return; }
    d.ansOK=true; simSave(); tprint(`<span class="tok">정답입니다.</span>${d.fixed||sc.ans?"":" 이제 조치를 마무리하세요 — 정상으로 확인되면 훈련이 끝납니다."}`);
    if (sc.ans) d.fixed=true; drTick(); return; }
  if (c==="giveup"||c==="stop"){ drFinish(true); return; }
  if (c==="check"){ drTick(); if (SIM.dr) tprint(SIM.dr.fixed?"조치는 정상입니다. drill answer 로 원인을 보고하세요.":"아직 정상이 아닙니다."); return; }
  ERRF=true; tprint("사용법: drill · drill start [번호|쉬움|보통|어려움|분야] · drill list · drill hint · drill answer [번호] · drill giveup · drill history","terr"); };
function drBtn(){ const b=document.getElementById("drillBtn"); if (!b) return; const on=!!(SIM&&SIM.dr); b.classList.toggle("on", on); b.textContent=on?"장애 훈련 중":"장애 훈련"; b.title=on?"진행 중인 훈련 보기":"랜덤 장애 시나리오 시작"; }
(function(){ const th=document.querySelector("header .theme")||document.querySelector("header .mode"); if (!th||document.getElementById("drillBtn")) return;
  th.insertAdjacentHTML("afterend", `<button id="drillBtn" class="drill-btn" type="button">장애 훈련</button>`);
  document.getElementById("drillBtn").addEventListener("click", ()=>{ if (typeof setView==="function" && (typeof VIEW==="undefined"||VIEW!=="cli")) setView("cli"); setTimeout(()=>{ runCmd("drill"); if (typeof scrollEnd==="function") scrollEnd(); if (typeof focusTerm==="function") focusTerm(); }, 60); });
  drBtn(); })();

/* ---------- 10. 도움말 · man · 레슨 ---------- */
Object.assign(MAN,{
  drill:["drill · drill start [번호|쉬움|보통|어려움|분야] · drill list · drill hint · drill answer [번호] · drill giveup · drill history","(연습 전용) 랜덤 장애 훈련. 실제 현장처럼 접수 내용만 보고 로그·명령으로 원인을 찾아 조치하고 원인을 보고합니다. 점수·기록이 남습니다.","drill\ndrill start 보통\ndrill answer"],
  hw:["hw look · hw disk|psu|fan|dimm|cable|clean|sfp|remote|idrac … (hw help)","(연습 전용) 현장 조치. 눈으로 확인(LED·케이블)·부품 교체·케이블 정리처럼 명령으로 할 수 없는 일을 대신합니다.","hw look\nhw psu 2 reseat\nhw clean 1"],
  du:["du -sh <경로> · du -sh /* · du --inodes -s <경로>","폴더가 차지하는 용량(또는 파일 개수)을 봅니다. 디스크가 꽉 찼을 때 범인을 찾습니다.","du -sh /*\ndu -sh /tmp/*"],
  timedatectl:["timedatectl","OS 시간·시간대·동기화 여부를 봅니다.","timedatectl"],
  chronyc:["chronyc tracking|sources|makestep","chrony(시간 동기화) 상태를 봅니다.","chronyc tracking"],
  last:["last [-x]","로그인·재부팅 기록. -x 는 종료(shutdown)·crash 까지.","last -x | head"],
  arping:["arping -c 3 [-I 인터페이스] <IP>","같은 대역에서 IP 의 MAC 주소를 묻습니다. IP 충돌 확인.","arping -c 3 192.168.0.120"],
  cpupower:["cpupower frequency-info","CPU 클럭 정책(governor)·현재 클럭.","cpupower frequency-info"],
  "virt-host-validate":["virt-host-validate","KVM 가상화를 쓸 수 있는지 점검.","virt-host-validate"],
  dmesg:["dmesg [-T] [-l err,warn]","커널 메시지. -T 사람이 읽는 시각, -l 레벨.","dmesg -T | tail\ndmesg -l err,warn"],
  journalctl:["journalctl [-b [-1]] [-k] [-p err] [-u 서비스] [-n 개수] [--since \"1 hour ago\"] [-g 단어]","systemd 저널(모든 로그). 재부팅 전 기록도 -b -1 로 봅니다.","journalctl -p err -b\njournalctl -u sshd -n 20\njournalctl -k -b -1"]});
CMDS.help=(orig=>function(a){ orig(a); if (a&&a[0]) return;
  tprint(`<span class="th">장애 대응 훈련 (랜덤 시나리오 ${SCN.length}개)</span><table class="ttab">${[["drill","랜덤 장애 시작 / 진행 상황 (화면 위 「장애 훈련」 버튼과 같음)"],["drill list · drill history","시나리오 목록 · 내 기록"],["hw look · hw help","현장 확인 · 현장 조치 목록"],["drill hint · drill answer","힌트(−10) · 원인 보고"],["journalctl -p err -b · dmesg -T","로그 보기 (RHEL: /var/log/messages · Ubuntu: /var/log/syslog)"]].map(([x,y])=>`<tr><td><code>${x}</code></td><td>${y}</td></tr>`).join("")}</table>`); })(CMDS.help);
const DR_LES=LESSONS.length;
LESSONS.push({t:"장애 대응 훈련 체험 — 접수부터 보고까지", intro:"「장애 훈련」 버튼(= drill)을 누르면 실제 현장처럼 접수 내용만 주어집니다. 이 레슨은 쉬운 시나리오 하나로 흐름을 익힙니다: 접수 확인 → 로그로 증거 찾기 → 현장 확인 → 조치 → 원인 보고 → 점수표. 끝나면 drill 로 랜덤 훈련을 해 보세요.", s:[
  {g:"연습용 PSU 장애 시나리오를 시작하세요", c:"drill start psu-in lesson", ok:x=>!!(SIM.dr&&SIM.dr.id==="psu-in"), tip:"(레슨용: 보기 순서를 섞지 않음) 실전에서는 drill (또는 버튼)로 랜덤 시작합니다. 접수 내용(누가·무엇을)을 먼저 읽습니다."},
  {g:"iDRAC 하드웨어 로그(SEL)를 보세요", c:"racadm getsel", ok:x=>rac(x,"getsel"), tip:"메시지를 그대로 읽는 것이 시작입니다. 'input is lost' = PSU 에 전기가 안 들어옴."},
  {g:"센서 값으로 PSU 상태를 확인하세요", c:"racadm getsensorinfo", ok:x=>rac(x,"getsensorinfo"), tip:"PSU2 Critical, 이중화(Redundancy) Lost."},
  {g:"현장 엔지니어처럼 서버 뒷면을 확인하세요", c:"hw look", ok:x=>isCmd(x,"hw")&&x.tk[1]==="look", tip:"PSU2 LED 꺼짐 + 전원선 반쯤 빠짐 → 고장이 아니라 선 문제."},
  {g:"PSU2 전원선을 다시 꽂으세요", c:"hw psu 2 reseat", ok:x=>isCmd(x,"hw")&&!DF().psu, tip:"조치 후 정상으로 확인되면 [훈련] 메시지가 나옵니다. PSU 를 교체하면 '불필요한 교체'로 감점."},
  {g:"원인 보기 목록을 띄우세요", c:"drill answer", ok:x=>isCmd(x,"drill")&&x.tk[1]==="answer"&&!x.tk[2], tip:"보기 순서는 매번 섞입니다."},
  {g:"정답 번호로 원인을 보고하세요", c:"drill answer 1", ok:x=>!SIM.dr&&(DRH().slice(-1)[0]||{}).id==="psu-in", tip:"점수표의 '확인한 증거'를 보세요. 실무 보고서에도 판단 근거를 함께 적습니다. 이제 drill 로 랜덤 훈련!"},
 ]});
