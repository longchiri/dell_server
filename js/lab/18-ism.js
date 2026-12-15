/* ===================== 터미널 실습 6: iSM(iDRAC Service Module) 설치와 활용 ===================== */
/* 근거: linux.dell.com iSM 저장소(6100·5400 noble), dcism 패키지 내용(서비스 파일·postinst·bin 목록),
   iSM 사용자 안내서(Linux 설치), iDRAC9 RACADM CLI Guide(gethostnetworkinterfaces), iDRAC 속성 스키마(ServiceModule.1).
   문서에 출력 예시가 없는 화면(USB 설치 스크립트 등)은 (연습) 표시를 붙인다. */
const ISM_TAG  = () => (SRV && SRV.gen<=14) ? "5400" : "6100";
const ISM_REPO = () => `deb http://linux.dell.com/repo/community/openmanage/iSM/${ISM_TAG()}/noble noble main`;
const ISM_ADD  = () => `echo '${ISM_REPO()}' | sudo tee -a ${DELL_LIST}`;
const ISM_KEY  = `wget -qO - ${DELL_KEY_URL} | sudo apt-key add -`;
const ISMS = () => SIM.ism || (SIM.ism={inst:false, run:false, at:0, media:false, mnt:false, via:""});
const ismVer = () => { const p=APT().pk.dcism; return p ? String(p.v).split("-")[0] : ""; };
const ismRun = () => ISMS().inst && ISMS().run;
const ismUsb = () => ismRun() && racGet("iDRAC.OS-BMC.UsbP2PEnable")==="Enabled";
const USBNIC = { mac:"00:00:5e:00:53:30", ifn:"enx00005e005330", host:"169.254.0.2", idrac:"169.254.0.1" };

function ismSync(){ const I=ISMS(); I.inst = !!APT().pk.dcism; if (!I.inst){ I.run=false; } }
function ismAfterInstall(){
  note("dcism 패키지는 설치만 하고 서비스를 켜지 않습니다(설치 스크립트에 시작 명령이 없음). 다음 단계: sudo systemctl enable --now dcismeng");
  tprint(`<span class="tok">iSM ${esc(ismVer())} 설치 완료.</span> 다음 단계: <span class="tlink" data-run="sudo systemctl enable --now dcismeng">sudo systemctl enable --now dcismeng</span>`);
}
function ismStart(){ const I=ISMS(); if (I.run) return; I.run=true; I.at=Date.now();
  SIM.set["iDRAC.OS-BMC.1.UsbP2PEnable"]="Enabled";   // iSM 이 켜지면 OS↔iDRAC USB NIC 통로를 씀
  sysLog("systemd[1]: Started dcismeng.service - iDRAC Service Module .");
  lcAdd("-","System","Informational","(연습) The iDRAC Service Module is started on the operating system (OS) of server.");
  simSave(); }

/* ---- systemctl dcismeng ---- */
CMDS.systemctl=(orig=>function(a){
  const sub=(a[0]||"").toLowerCase(), rest=a.slice(1).filter(x=>x!=="--now"), now=a.includes("--now");
  const svc=(rest[0]||"").replace(/\.service$/,"").toLowerCase();
  if (svc!=="dcismeng") return orig(a);
  const I=ISMS();
  if (!I.inst){ ERRF=true; tprint(sub==="status"?"Unit dcismeng.service could not be found.":`Failed to ${esc(sub)} dcismeng.service: Unit dcismeng.service not found.`,"terr"); omHint("iSM(dcism) 이 아직 설치되지 않았습니다 → learn 17"); return; }
  if (sub==="status"){ const on=I.run;
    tprint([`${on?'<span class="tok">●</span>':"○"} dcismeng.service - iDRAC Service Module `,`     Loaded: loaded (/usr/lib/systemd/system/dcismeng.service; ${I.en?"enabled":"disabled"}; preset: enabled)`,
      `     Active: ${on?'<span class="tok">active (running)</span> since '+esc(new Date(I.at).toString().slice(0,24)):"inactive (dead)"}`].concat(on?["    Process: 1688 ExecStartPre=/opt/dell/srvadmin/iSM/bin/ism-get-package.sh (code=exited, status=0/SUCCESS)","    Process: 1702 ExecStart=/opt/dell/srvadmin/iSM/sbin/dsm_ism_srvmgrd (code=exited, status=0/SUCCESS)","   Main PID: 1706 (dsm_ism_srvmgr)"]:[]).join("<br>"));
    if (!on){ ERRF=true; note("꺼져 있습니다 → sudo systemctl start dcismeng"); } else note("active (running) 이면 iDRAC 쪽에서도 racadm get iDRAC.ServiceModule.ServiceModuleState 가 Running 으로 바뀝니다.");
    return; }
  if (sub==="enable"||sub==="disable"){ I.en = sub==="enable"; if (sub==="enable") tprint(`<span class="tdim">Created symlink /etc/systemd/system/multi-user.target.wants/dcismeng.service → /usr/lib/systemd/system/dcismeng.service.</span>`); else tprint(`<span class="tdim">Removed "/etc/systemd/system/multi-user.target.wants/dcismeng.service".</span>`);
    if (now){ if (sub==="enable") ismStart(); else { I.run=false; } } simSave(); return; }
  if (sub==="start"||sub==="restart"){ ismStart(); return; }
  if (sub==="stop"){ I.run=false; simSave(); note("iSM 을 끄면 iDRAC 에서 OS 정보·OS 로그 복제·iDRAC 하드 리셋 같은 기능이 멈춥니다."); return; }
  if (sub==="is-active"){ tprint(I.run?"active":"inactive"); if(!I.run) ERRF=true; return; }
  if (sub==="is-enabled"){ tprint(I.en?"enabled":"disabled"); if(!I.en) ERRF=true; return; }
  return orig(a);
})(CMDS.systemctl);
SVCS.dcismeng="iDRAC Service Module ";

/* ---- iDRAC 쪽에서 보이는 값 ---- */
racVal=(orig=>function(P){ const k=simKey(P);
  if (k==="iDRAC.ServiceModule.1.ServiceModuleState") return !ismRun() ? "Not Running" : racGet("iDRAC.OS-BMC.UsbP2PEnable")==="Enabled" ? "Running" : "Running (Limited functionality)";
  if (k==="iDRAC.ServiceModule.1.ServiceModuleVersion") return ismRun() ? ismVer() : "";
  if (k==="iDRAC.ServiceModule.1.OMSAPresence") return ismRun() ? (OM().svc ? "Present" : "Not Present") : "NA";
  return orig(P); })(racVal);
RAC.getsysinfo=(orig=>function(a){ if (!ismRun()) return orig(a);
  const sv=CAP; CAP=[]; let out; try{ orig(a); } finally { out=CAP; CAP=sv; }
  out.forEach((h,i)=>tprint(i===0 ? h.replace(/(Host Name\s*= )(?=\n)/,"$1dell-server").replace(/(OS Name\s*= )(?=\n)/,"$1Ubuntu 24.04.1 LTS") : h));
  note("iSM 이 켜져 있어서 Host Name · OS Name 이 채워졌습니다. iSM 이 없으면 iDRAC 은 OS 이름을 모릅니다."); })(RAC.getsysinfo);

RAC.gethostnetworkinterfaces=function(a){
  if (!ismRun()){ ERRF=true; tprint("ERROR: (연습) iDRAC Service Module 이 서버 OS 에서 실행 중이 아니라 호스트 네트워크 정보를 가져올 수 없습니다.","terr"); omHint("이 명령은 서버 OS 에 iSM 이 설치·실행 중이어야 합니다 → learn 17"); return; }
  const blk=(nm,rows)=>[nm].concat(rows.map(([k,v])=>`${k} : ${v}`),[""]);
  const usb=ismUsb()?blk(USBNIC.ifn,[["Description","iDRAC Virtual NIC USB Device"],["Status","Up"],["Interface Type","Ethernet"],["DHCP","Enabled"],["DHCPServerV4",USBNIC.idrac],["MAC Address",USBNIC.mac.toUpperCase().replace(/:/g,"-")],["IPv4 Address",USBNIC.host],["Subnet Mask","255.255.255.0"]]):[];
  const n1=blk("eno12399np0",[["Description","Broadcom Adv. Dual 25Gb Ethernet"],["Status","Up"],["Interface Type","Ethernet"],["DHCP","Disabled"],["MAC Address","00-00-5E-00-53-10"],["FQDD","NIC.Integrated.1-1-1"],["IPv4 Address","192.168.0.50"],["Subnet Mask","255.255.255.0"],["IPv4 Gateway Address","192.168.0.1"]]);
  const n2=blk("eno12409np1",[["Description","Broadcom Adv. Dual 25Gb Ethernet"],["Status","Down"],["Interface Type","Ethernet"],["DHCP","Disabled"],["MAC Address","00-00-5E-00-53-11"],["FQDD","NIC.Integrated.1-2-1"]]);
  const f=a[0]; const all=f ? (/1-1-1$/i.test(f)?n1:/1-2-1$/i.test(f)?n2:null) : [...usb,...n1,...n2];
  if (!all){ ERRF=true; tprint(`ERROR: Invalid FQDD: ${esc(f)}`,"terr"); return; }
  pre(all.slice(0,-1)); note("서버 OS 가 쓰는 IP·MAC 을 iDRAC 에서 봅니다(OS 에 로그인하지 않고). "+(ismUsb()?`맨 위 ${USBNIC.ifn} 은 iSM 이 iDRAC 과 대화하는 내부 USB 랜카드(169.254.x.x)입니다.`:"USB NIC 통로(OS-BMC.UsbP2PEnable)가 꺼져 있어 iSM 이 제한 모드입니다."));
};
RAC.exposeisminstallertohost=function(){ const I=ISMS();
  if (I.inst){ tprint("(연습) 이미 iSM 이 설치돼 있습니다. 업그레이드가 아니면 필요 없습니다."); }
  I.media=true; simSave(); tprint("(연습) iSM 설치 파일을 서버 OS 에 USB 드라이브(SMINST)로 연결했습니다.");
  note("인터넷이 막힌 서버에서 iSM 을 설치할 때 씁니다(Dell 문서에 출력 예시 없음). 서버 OS 에서: lsblk → sudo mount /dev/sdb /mnt → sudo sh /mnt/ISM_Lx.sh"); };
RAC.supportassist=(orig=>function(a){ if ((a[0]||"").toLowerCase()==="exposeisminstallertohostos") return RAC.exposeisminstallertohost(a.slice(1)); if (orig) return orig(a);
  ERRF=true; tprint("ERROR: (연습) supportassist 는 exposeisminstallertohostos 만 흉내 냅니다.","terr"); })(RAC.supportassist);
Object.assign(RHELP,{
  gethostnetworkinterfaces:["racadm gethostnetworkinterfaces [<NIC FQDD>]","서버 OS 의 네트워크 정보(IP·MAC). iSM 이 실행 중이어야 합니다.","racadm gethostnetworkinterfaces"],
  exposeisminstallertohost:["racadm exposeisminstallertohost","iSM 설치 파일을 서버 OS 에 USB 드라이브(SMINST)로 보여 줍니다.","racadm exposeisminstallertohost"],
  supportassist:["racadm supportassist exposeisminstallertohostos","exposeisminstallertohost 와 같습니다(SupportAssist 쪽 이름).","racadm supportassist exposeisminstallertohostos"],
});

/* ---- 서버 OS 쪽: USB 드라이브 · mount · 설치 스크립트 ---- */
CMDS.lsblk=(orig=>function(a){ orig(a); if (ISMS().media) printLines(["sdb                         8:16   1  (연습)  1 disk     ← iDRAC 이 보여 준 SMINST(iSM 설치) 드라이브"]); })(CMDS.lsblk);
CMDS.mount=function(a){ const I=ISMS(), dev=a.find(x=>/^\/dev\//.test(x)), dir=a.filter(x=>!/^-/.test(x)).find(x=>x!==dev);
  if (!a.length){ printLines(["/dev/sda2 on / type ext4 (rw,relatime)","/dev/sda1 on /boot/efi type vfat (rw,relatime)"].concat(I.mnt?["/dev/sdb on /mnt type vfat (ro,relatime)"]:[])); return; }
  if (dev!=="/dev/sdb" || !I.media){ ERRF=true; tprint(`mount: ${esc(dir||"?")}: special device ${esc(dev||"?")} does not exist.`,"terr"); if (!I.media) omHint("먼저 iDRAC 에서 설치 드라이브를 연결하세요 → racadm exposeisminstallertohost"); return; }
  if (normPath(dir||"")!=="/mnt"){ ERRF=true; tprint("(연습) 이 실습은 /mnt 에만 연결합니다. 예) sudo mount /dev/sdb /mnt","terr"); return; }
  I.mnt=true; simSave(); buildFS(); note("아무것도 안 나오면 성공입니다. ls /mnt 로 설치 파일을 보세요."); };
CMDS.umount=function(a){ const I=ISMS(); if (!I.mnt){ ERRF=true; tprint(`umount: ${esc(a[0]||"/mnt")}: not mounted.`,"terr"); return; } I.mnt=false; simSave(); buildFS(); };
addSysFS=(orig=>function(root){ orig(root);
  const m=addKid(root, mkNode("mnt","임시로 연결(mount)하는 자리"));
  if (SIM.ism && SIM.ism.mnt && !m.kids.some(k=>k.name==="ISM_Lx.sh")){ mkTxt(m,"ISM_Lx.sh",()=>"#!/bin/bash\n# (연습) iDRAC Service Module 설치 스크립트 — sudo sh ISM_Lx.sh 로 실행"); mkTxt(m,"readme.txt",()=>"(연습) iDRAC Service Module installer\nRun: sh ISM_Lx.sh"); }
})(addSysFS);
function ismLx(){ const I=ISMS();
  if (!I.mnt){ ERRF=true; tprint("sh: 0: cannot open ISM_Lx.sh: No such file","terr"); omHint("racadm exposeisminstallertohost → sudo mount /dev/sdb /mnt → sudo sh /mnt/ISM_Lx.sh 순서입니다."); return; }
  const A=APT(), P=PKG_ISM[ISM_TAG()];
  printLines(["(연습) iDRAC Service Module 설치 프로그램",`(연습) 설치할 패키지: dcism ${P.dcism[0]} · dcism-osc ${P["dcism-osc"][0]}`,"Selecting previously unselected package dcism-osc.","Unpacking dcism-osc ...","Selecting previously unselected package dcism.","Unpacking dcism ...","Setting up dcism-osc ...","Setting up dcism ..."]);
  ["dcism-osc","dcism"].forEach(n=>{ A.pk[n]={v:P[n][0], auto:n!=="dcism", d:P[n][3], sz:P[n][2], dist:"noble", arch:P[n][5]}; });
  I.via="usb"; I.en=true; aptSync(); ismStart(); I.media=false; I.mnt=false; simSave(); buildFS();
  tprint(`<span class="tok">(연습) iSM ${esc(ismVer())} 설치·시작 완료.</span> 설치가 끝나면 SMINST 드라이브는 자동으로 분리됩니다.`);
  note("Dell 문서: 설치가 끝나면 USB 설치 드라이브가 자동으로 빠집니다. 확인: systemctl status dcismeng · racadm get iDRAC.ServiceModule.ServiceModuleState"); }
CMDS.sh=CMDS.bash=function(a){ const f=a.find(x=>!/^-/.test(x)); if (!f){ tprint("(연습) 대화형 셸은 열지 않습니다. sh 스크립트파일 처럼 씁니다.","terr"); return; }
  if (/(^|\/)ISM_Lx\.sh$/.test(f)){ const p=f.includes("/")?normPath(f):normPath(nodePath(CWD)+"/"+f); if (p!=="/mnt/ISM_Lx.sh" || !ISMS().mnt){ ERRF=true; tprint(`sh: 0: cannot open ${esc(f)}: No such file`,"terr"); if(!ISMS().mnt) omHint("racadm exposeisminstallertohost → sudo mount /dev/sdb /mnt 를 먼저 하세요."); return; } return ismLx(); }
  ERRF=true; tprint(`sh: 0: cannot open ${esc(f)}: No such file`,"terr"); };
exec1=(orig=>function(str){ const m=str.trim().match(/^(sudo\s+)?(\S*ISM_Lx\.sh)(\s|$)/); if (m) return orig((m[1]||"")+"sh "+m[2]); return orig(str); })(exec1);

/* ---- iSM 이 설치하는 명령 (/usr/bin 에 링크) ---- */
const ismNeed = c => { if (!ISMS().inst){ ERRF=true; tprint(`${c}: command not found`,"terr"); omHint("iSM(dcism) 을 설치하면 생기는 명령입니다 → learn 17"); return false; }
  if (!ISMS().run){ ERRF=true; tprint(`(연습) ${c}: iDRAC Service Module 서비스가 실행 중이 아닙니다.`,"terr"); omHint("sudo systemctl start dcismeng"); return false; } return true; };
CMDS["invoke-idrachardreset"]=function(a){ if (!ismNeed("Invoke-iDRACHardReset")) return;
  tprint(`This will reset the iDRAC. Do you want to proceed with this operation? [(Y/N), Default=N]: Y  <span class="tdim">(연습: 자동으로 Y)</span>`);
  lcAdd("-","Audit","Informational",`The iDRAC Hard Reset operation is performed by system OS user root from the operating system (OS) on date ${nowStr()}.`); simSave();
  tprint("(연습) iDRAC 하드 리셋을 요청했습니다. iDRAC 이 다시 켜질 때까지 몇 분 걸립니다.");
  note("iDRAC 웹·racadm 이 멈췄는데 현장에 갈 수 없을 때, 서버 OS 안에서 iDRAC 을 강제로 재시작합니다(서버 OS 는 계속 동작). 실행 기록이 LC 로그에 남습니다 → racadm lclog view"); };
CMDS["invoke-fullpowercycle"]=function(a){ if (!ismNeed("Invoke-FullPowerCycle")) return;
  tprint("(연습) 다음 전원 끄기 때 전체 전원 순환(AC 를 뽑았다 꽂는 효과)을 예약했습니다."); note("메모리·PSU 오류가 남아 AC 를 뽑아야 할 때, 현장 방문 없이 비슷한 효과를 냅니다. 실제로는 서버를 끈 뒤 동작합니다."); };
CMDS["invoke-supportassistcollection"]=function(){ if (!ismNeed("Invoke-SupportAssistCollection")) return;
  const j={id:"JID_"+newJid(), kind:"export", name:"SupportAssist Collection", status:"Completed", pct:100, msg:"(연습) 수집 완료", start:nowStr(), end:nowStr()}; SIM.jobs.push(j); simSave();
  tprint(`(연습) SupportAssist 수집(TSR)을 시작했습니다. 작업: ${j.id}`); note("서버 OS 안에서 TSR 을 만듭니다. iSM 이 있으면 OS 로그까지 들어가 Dell 지원에 더 쓸모가 있습니다. racadm jobqueue view 로 확인."); };
CMDS.dcismcfg=function(a){ if (!ISMS().inst){ ERRF=true; tprint("dcismcfg: command not found","terr"); omHint("iSM(dcism) 을 설치하면 생기는 명령입니다 → learn 17"); return; }
  if (a.includes("-g")||a.includes("--getismstatus")){ const st=!ISMS().run?"Not Running":ismUsb()?"Running":"Running (Limited functionality)";
    printLines([`(연습) iSM status : ${st}`]); if (st.startsWith("Running (")) note("제한 모드: OS→iDRAC 통로(USB NIC)가 꺼져 있거나 USB NIC 에 IP 가 없습니다. racadm set iDRAC.OS-BMC.UsbP2PEnable Enabled"); return; }
  printLines(["Usage: dcismcfg options"," options:","      [--help/-h] ","      [--getismstatus/-g]","      (연습: 나머지 옵션은 생략)"]); };

/* ---- ip a 에 iDRAC USB NIC ---- */
CMDS.ip=(orig=>function(a){ orig(a); const sub=(a.find(x=>!/^-/.test(x))||"").toLowerCase();
  if (ismUsb() && /^(a|addr|address|l|link)$/.test(sub)) printLines([`4: ${USBNIC.ifn}: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 state UNKNOWN`].concat(/^l/.test(sub)?[]:[`    link/ether ${USBNIC.mac} brd ff:ff:ff:ff:ff:ff`,`    inet ${USBNIC.host}/24 brd 169.254.0.255 scope link ${USBNIC.ifn}`]));
  if (ismUsb() && /^(a|addr|address)$/.test(sub)) note(`${USBNIC.ifn} 는 iSM 이 iDRAC 과 대화하는 내부 USB 랜카드입니다(밖으로 나가는 선 없음). 이 통로로 https://${USBNIC.idrac} 에 들어가면 서버 안에서 iDRAC 웹에 접속됩니다.`); })(CMDS.ip);

/* ---- apt 로 dcism 지우면 서비스도 정리 ---- */
const ISM_MAN={ ism:["iSM = iDRAC Service Module","서버 OS 에 설치하는 가벼운 Dell 에이전트. iDRAC 에 OS 정보(호스트 이름·IP)를 알려 주고, OS 로그 복제·iDRAC 하드 리셋·SupportAssist 수집을 OS 안에서 할 수 있게 합니다. OMSA 를 대신하는 Dell 권장 방식(17G 포함).","learn 17"],
  dcismeng:["systemctl status|start|stop|enable dcismeng","iSM 서비스 이름. 설치 후 sudo systemctl enable --now dcismeng 로 켭니다.","sudo systemctl status dcismeng"],
  "invoke-idrachardreset":["Invoke-iDRACHardReset","서버 OS 안에서 iDRAC 을 강제 재시작(iSM 필요).","sudo Invoke-iDRACHardReset"],
  dcismcfg:["dcismcfg -g","iSM 상태 확인(iSM 필요).","sudo dcismcfg -g"],
  mount:["mount <장치> <폴더>","USB·디스크를 폴더에 연결. 이 실습은 iSM 설치 드라이브(/dev/sdb → /mnt)만.","sudo mount /dev/sdb /mnt"] };
if (typeof MAN==="object") Object.assign(MAN, ISM_MAN);

/* ---- 레슨 17 ---- */
LESSONS.push(
 {t:"iSM(iDRAC Service Module) 설치 — OMSA 다음 세대 에이전트", intro:"Dell 은 OMSA 대신 iDRAC + iSM 을 권장합니다(17G 는 iSM 만). Dell 저장소에서 dcism 을 설치하고, iDRAC 쪽에서 상태가 바뀌는 것까지 확인합니다.", s:[
  {g:"iDRAC 에서 iSM 상태를 보세요 — 아직 설치 전입니다", c:"racadm get iDRAC.ServiceModule.ServiceModuleState", ok:x=>rac(x,"get")&&/ServiceModuleState/i.test(x.raw), tip:"Not Running = 서버 OS 에 iSM 이 없거나 꺼져 있다는 뜻입니다. # 이 붙은 읽기 전용 값이라 set 으로는 못 바꿉니다."},
  {g:"iSM 저장소를 apt 목록에 추가하세요", c:()=>ISM_ADD(), ok:x=>APT().src.some(u=>{ const r=repoOf(u); return r&&r.ism; }), tip:"iSM 은 OMSA 와 다른 저장소(openmanage/iSM/버전/noble)를 씁니다. 6100 = iSM 6.1(15G~17G), 5400 = iSM 5.4(14G~16G). 24.04(noble) 용이 따로 있습니다."},
  {g:"Dell 서명 키를 등록하세요 (레슨 12 에서 했으면 확인만)", c:()=>APT().key>0?"apt-key list":ISM_KEY, ok:x=>APT().key>0, tip:"OMSA·iSM 저장소는 같은 Dell 키(1285491434D8786F)로 서명돼 있어서 한 번만 등록하면 됩니다."},
  {g:"목록을 새로 받으세요", c:"sudo apt update", ok:x=>APT().ok.some(u=>{ const r=repoOf(u); return r&&r.ism; }), tip:"Get: … iSM/… noble … Packages 줄이 보이면 iSM 저장소까지 받아진 것입니다."},
  {g:"dcism 패키지를 설치하세요", c:"sudo apt install -y dcism", ok:x=>ISMS().inst, tip:"dcism(본체)과 dcism-osc(SupportAssist OS 수집기)가 같이 설치됩니다. OMSA 와 달리 의존성 오류가 없습니다."},
  {g:"iSM 서비스를 켜고 부팅 때 자동 시작되게 하세요", c:"sudo systemctl enable --now dcismeng", ok:x=>ISMS().run, tip:"enable = 부팅 때 자동 시작, --now = 지금 바로 시작. 패키지 설치만으로는 서비스가 켜지지 않습니다."},
  {g:"서비스 상태를 확인하세요", c:"systemctl status dcismeng", ok:x=>/systemctl/.test(x.tk[0])&&x.raw.includes("dcismeng")&&x.ok, tip:"active (running) 이면 정상입니다. 서비스 설명이 'iDRAC Service Module' 입니다."},
  {g:"iDRAC 쪽 상태가 바뀌었는지 보세요", c:"racadm get iDRAC.ServiceModule", ok:x=>rac(x,"get")&&/ServiceModule/i.test(x.raw)&&ismRun(), tip:"ServiceModuleState=Running, ServiceModuleVersion 이 채워집니다. OMSA 서비스도 켜져 있으면 OMSAPresence=Present 로 나옵니다."},
  {g:"iDRAC 이 서버 OS 를 알게 됐는지 보세요", c:"racadm getsysinfo", ok:x=>rac(x,"getsysinfo")&&ismRun(), tip:"iSM 이 OS 이름·호스트 이름을 iDRAC 에 알려 줍니다. 원격지원 때 '어느 OS 서버인지' 바로 보입니다."},
  {g:"iDRAC 에서 서버 OS 의 네트워크 정보를 보세요", c:"racadm gethostnetworkinterfaces", ok:x=>rac(x,"gethostnetworkinterfaces")&&x.ok, tip:"OS 에 로그인하지 않고도 서버 IP·MAC 을 확인합니다. iSM 이 없으면 이 명령은 실패합니다."},
  {g:"서버 OS 에서 iDRAC 으로 가는 내부 랜카드를 보세요", c:"ip a", ok:x=>isCmd(x,"ip")&&ismUsb(), tip:"enx… 이름의 USB 랜카드(169.254.0.x)가 iSM 이 쓰는 통로입니다. 이 통로가 막히면 iSM 이 제한 모드(Running (Limited functionality))가 됩니다."},
  {g:"iDRAC 이 멈췄다고 가정하고 서버 OS 안에서 iDRAC 을 재시작하세요", c:"sudo Invoke-iDRACHardReset", ok:x=>x.tk[0]==="invoke-idrachardreset"&&x.ok, tip:"수료! 실행 기록은 LC 로그에 'performed by system OS user root' 로 남습니다. 인터넷이 막힌 서버는 racadm exposeisminstallertohost → mount → sh ISM_Lx.sh 로도 설치할 수 있습니다."},
 ]});
