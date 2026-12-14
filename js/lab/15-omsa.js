/* ===================== 터미널 실습 3: OMSA 설치 · omreport · omconfig ===================== */
/* 상태: SIM.omsa = {repo, upd, inst, svc}  (sessionStorage dellSim 에 함께 저장) */
SIM.omsa = SIM.omsa || {repo:false, upd:false, inst:false, svc:false};
const OM = () => SIM.omsa || (SIM.omsa={repo:false, upd:false, inst:false, svc:false});
const OMSA_VER = "11.0.1.0";
const OMSA_REPO = "deb http://linux.dell.com/repo/community/openmanage/11010/jammy jammy main";
const OMSA_PKGS = ["srvadmin-all","srvadmin-base","srvadmin-omcommon","srvadmin-omacore","srvadmin-server-cli","srvadmin-storage","srvadmin-storage-cli","srvadmin-idracadm8","srvadmin-webserver"];
const OM_GENWARN = () => SRV && SRV.gen>=16;
let OM_WARNED = false;
function omGenWarn(force){
  if (!OM_GENWARN() || (OM_WARNED && !force)) return; OM_WARNED = true;
  tprint(`※ 지금 고른 모델(${esc(SRV.m)}, ${SRV.gen}G)은 실제로는 OMSA 를 지원하지 않습니다. Dell 은 16G 이후 서버에서 OMSA 대신 iDRAC·racadm·iSM(iDRAC Service Module)을 쓰도록 안내합니다. 아래 화면은 14G·15G 서버 기준 연습으로 보세요.`, "twarn");
}
const omHint = t => tprint(`<span class="tnote"># ${t}</span>`);   // 해설 끔(explain off)이어도 꼭 보여 줄 안내

/* ---- 1. 경로로 부르는 명령 정리: /opt/dell/srvadmin/sbin/srvadmin-services.sh → srvadmin-services.sh ---- */
exec1=(orig=>function(str){
  const t=str.trim(), m=t.match(/^(sudo\s+)?(\S+)/);
  if (m){ const p=m[2], b=p.split("/").pop();
    if (p.includes("/") && /^(srvadmin-services\.sh|omreport|omconfig|racadm)$/.test(b)){
      if (!/^(\/opt\/dell\/srvadmin\/(s?bin)\/|\.\/)/.test(p) || (b!=="racadm" && !OM().inst)){ ERRF=true; tprint(`bash: ${esc(p)}: No such file or directory`,"terr"); if(!OM().inst && b!=="racadm") omHint("OMSA 가 아직 설치되지 않았습니다. learn 12 로 설치부터 따라 해 보세요."); return false; }
      return orig((m[1]||"")+b+t.slice(m[0].length)); } }
  return orig(str);
})(exec1);

/* ---- 2. Dell 저장소 등록 ---- */
function omAddRepo(viaAddApt){
  const o=OM(); o.repo=true; if (viaAddApt) o.upd=true; simSave();
  if (viaAddApt) printLines(["Repository: '"+OMSA_REPO+"'","Description:","Archive for codename: jammy components: main","Adding repository.","Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease","Get:2 http://linux.dell.com/repo/community/openmanage/11010/jammy jammy InRelease","Reading package lists... Done"]);
  else tprint(esc(OMSA_REPO));
  note("Dell OpenManage 저장소를 apt 목록에 넣었습니다. 실제 장비에서는 OS 버전에 맞는 저장소 주소와 GPG 키 등록 방법을 Dell 문서에서 확인하세요.");
}
CMDS["add-apt-repository"]=function(a,raw){
  if (/linux\.dell\.com\/repo/i.test(raw||"")) return omAddRepo(true);
  ERRF=true; tprint("(연습) 이 서버에서는 Dell OpenManage 저장소만 추가할 수 있습니다.","terr");
  omHint(`예) add-apt-repository "${OMSA_REPO}"`);
};
runPipeline=(orig=>function(str){            // echo 'deb ...linux.dell.com...' | sudo tee -a /etc/apt/sources.list.d/linux.dell.com.sources.list
  if (/^\s*echo\s.*linux\.dell\.com\/repo.*\|\s*(sudo\s+)?tee\b/i.test(str)){ ERRF=false; omAddRepo(false); omHint("이 방법은 목록만 추가합니다. 이어서 apt update 를 하세요."); return true; }
  return orig(str);
})(runPipeline);

/* ---- 3. apt / apt-get / dpkg ---- */
function omInstallLines(){
  const L=[["Reading package lists... Done",60],["Building dependency tree... Done",120],["Reading state information... Done",80],["The following NEW packages will be installed:",80],["  "+OMSA_PKGS.join(" "),60],
    ["0 upgraded, "+OMSA_PKGS.length+" newly installed, 0 to remove and 0 not upgraded.",80],["Need to get 41.8 MB of archives. (연습 수치)",80]];
  OMSA_PKGS.forEach((p,i)=>L.push([`Get:${i+1} http://linux.dell.com/repo/community/openmanage/11010/jammy jammy/main amd64 ${p} amd64 ${OMSA_VER}`,90]));
  OMSA_PKGS.slice().reverse().forEach(p=>L.push([`Unpacking ${p} (${OMSA_VER}) ...`,70]));
  OMSA_PKGS.slice().reverse().forEach(p=>L.push([`Setting up ${p} (${OMSA_VER}) ...`,90]));
  L.push(["Processing triggers for libc-bin (2.39-0ubuntu8) ...",150]);
  return L;
}
CMDS.apt=function(a){
  const args=a.filter(x=>!/^-/.test(x)), sub=(args[0]||"").toLowerCase(), pk=args.slice(1).map(x=>x.toLowerCase()), o=OM();
  if (sub==="update"){ if (o.repo) o.upd=true; simSave();
    printLines(["Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease","Hit:2 http://security.ubuntu.com/ubuntu noble-security InRelease"].concat(o.repo?["Get:3 http://linux.dell.com/repo/community/openmanage/11010/jammy jammy InRelease"]:[]).concat(["Reading package lists... Done","All packages are up to date."]));
    note(o.repo?"Dell 저장소 목록까지 새로 받았습니다. 이제 apt install srvadmin-all 이 됩니다.":"저장소의 패키지 목록을 새로 받아 옵니다. 설치 전에 먼저 하는 명령입니다."); return; }
  if (sub==="install"){
    if (!pk.length){ ERRF=true; tprint("E: 설치할 패키지 이름을 적어 주세요","terr"); return; }
    const om=pk.filter(p=>/^srvadmin-/.test(p)), other=pk.filter(p=>!/^srvadmin-/.test(p));
    if (other.length){ ERRF=true; tprint(`E: Unable to locate package ${esc(other[0])}`,"terr"); omHint("(연습) 이 서버에서는 Dell OMSA 패키지(srvadmin-all)만 설치를 흉내 냅니다."); return; }
    if (!o.repo || !o.upd){ ERRF=true; tprint(`E: Unable to locate package ${esc(om[0])}`,"terr");
      omHint(!o.repo?`srvadmin 패키지는 Ubuntu 기본 저장소에 없습니다. Dell 저장소부터 추가하세요 → add-apt-repository "${OMSA_REPO}"`:"저장소를 추가한 뒤 apt update 로 목록을 새로 받아야 합니다."); return; }
    if (o.inst){ printLines(["Reading package lists... Done",`srvadmin-all is already the newest version (${OMSA_VER}).`,"0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded."]); return; }
    o.inst=true; o.svc=false; simSave(); sysLog(`(연습) dpkg: srvadmin-all ${OMSA_VER} 설치`);
    if (!a.includes("-y")) tprint(`<span class="tdim">Do you want to continue? [Y/n] Y  (연습: 자동으로 Y. 실제로는 -y 를 붙이면 묻지 않습니다)</span>`);
    omGenWarn(true);
    printLines(omInstallLines().map(([h])=>h));
    tprint(`<span class="tok">OMSA ${OMSA_VER} 설치 완료.</span> 다음 단계: <span class="tlink" data-run="/opt/dell/srvadmin/sbin/srvadmin-services.sh start">/opt/dell/srvadmin/sbin/srvadmin-services.sh start</span>`);
    return; }
  if (sub==="remove"||sub==="purge"||sub==="autoremove"){
    if (!pk.some(p=>/^srvadmin-/.test(p)) && sub!=="autoremove"){ ERRF=true; tprint(`E: Unable to locate package ${esc(pk[0]||"?")}`,"terr"); return; }
    if (!o.inst){ tprint("0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded."); return; }
    o.inst=false; o.svc=false; simSave(); printLines(OMSA_PKGS.map(p=>`Removing ${p} (${OMSA_VER}) ...`)); note("OMSA 를 지웠습니다. omreport 도 더 이상 없습니다."); return; }
  if (sub==="list"){ const L=o.inst?OMSA_PKGS.map(p=>`${p}/jammy,now ${OMSA_VER} amd64 [installed]`):[]; printLines(["Listing... Done"].concat(L)); if(!o.inst) note("설치된 srvadmin 패키지가 없습니다."); return; }
  if (sub==="search"||sub==="show"){ if (!o.repo||!o.upd){ printLines(["Sorting... Done","Full Text Search... Done"]); note("Dell 저장소를 추가하고 apt update 를 해야 srvadmin 이 검색됩니다."); return; }
    printLines(OMSA_PKGS.map(p=>`${p}/jammy ${OMSA_VER} amd64`)); return; }
  tprint("사용법: apt update · apt install srvadmin-all · apt list --installed · apt remove srvadmin-all","terr");
};
CMDS["apt-get"]=CMDS.apt;
CMDS.dpkg=function(a){ if (a[0]==="-l"){ const L=["||/ Name                 Version      Architecture Description","+++-====================-============-============-====================================="]
    .concat(OM().inst?OMSA_PKGS.map(p=>`ii  ${p.padEnd(20)} ${OMSA_VER.padEnd(12)} amd64        Dell OpenManage Server Administrator`):[]); printLines(L); return; }
  tprint("사용법: dpkg -l   (설치된 패키지 목록. 예: dpkg -l | grep srvadmin)","terr"); };
CMDS.dnf=CMDS.yum=function(){ ERRF=true; tprint("bash: dnf: command not found","terr");
  omHint("이 연습 서버는 Ubuntu 라 apt 를 씁니다. RHEL·Rocky 계열에서는 Dell 저장소 등록 스크립트(bootstrap.cgi)를 실행한 뒤 dnf install srvadmin-all 로 설치합니다."); };

/* ---- 4. 서비스 ---- */
const OM_SVCS=[["instsvcdrv","Systems Management Device Drivers"],["dataeng","Systems Management Data Engine"],["dsm_om_connsvc","Server Administrator Web Server"]];
CMDS["srvadmin-services.sh"]=function(a){
  const o=OM(), sub=(a[0]||"").toLowerCase();
  if (!o.inst){ ERRF=true; tprint("bash: srvadmin-services.sh: command not found","terr"); omHint("먼저 apt install srvadmin-all 로 OMSA 를 설치하세요."); return; }
  if (sub==="start"||sub==="restart"){ o.svc=true; simSave(); sysLog("(연습) systemd[1]: Started dataeng.service - Systems Management Data Engine.");
    printLines(OM_SVCS.map(([s])=>`Starting ${s} (via systemctl):`.padEnd(58)+"[  OK  ]")); note("OMSA 서비스가 올라왔습니다. 하드웨어 정보를 모으는 데 실제 장비에서는 1~2분 걸립니다. 이제 omreport 를 쓸 수 있습니다."); return; }
  if (sub==="stop"){ o.svc=false; simSave(); printLines(OM_SVCS.slice().reverse().map(([s])=>`Stopping ${s} (via systemctl):`.padEnd(58)+"[  OK  ]")); return; }
  if (sub==="status"){ printLines(OM_SVCS.map(([s,d])=>`${s} (${d}) is ${o.svc?"running":"stopped"}`)); return; }
  tprint("사용법: srvadmin-services.sh start | stop | restart | status","terr");
};
OM_SVCS.forEach(([s,d])=>{ SVCS[s]=d; });
CMDS.systemctl=(orig=>function(a){ const svc=(a[1]||"").replace(/\.service$/,"").toLowerCase();
  if (OM_SVCS.some(([s])=>s===svc)){ const o=OM(), sub=(a[0]||"").toLowerCase();
    if (!o.inst){ ERRF=true; tprint(`Unit ${esc(svc)}.service could not be found.`,"terr"); return; }
    if (sub==="status"){ const d=SVCS[svc]; printLines([`● ${svc}.service - ${d}`,`     Loaded: loaded (/usr/lib/systemd/system/${svc}.service; enabled)`,`     Active: ${o.svc?"active (running)":"inactive (dead)"}`]); return; }
    if (/^(start|restart)$/.test(sub)){ o.svc=true; simSave(); } if (sub==="stop"){ o.svc=false; simSave(); } }
  return orig(a); })(CMDS.systemctl);

/* ---- 5. omreport ---- */
function omKV(rows, w){ w=w||Math.max(...rows.filter(r=>Array.isArray(r)).map(r=>r[0].length)); return rows.map(r=>Array.isArray(r)?`${r[0].padEnd(w)} : ${r[1]}`:r); }
function omReady(cmd){
  const o=OM();
  if (!o.inst){ ERRF=true; tprint(`bash: ${cmd}: command not found`,"terr"); omHint("omreport 는 OMSA(OpenManage Server Administrator)를 설치해야 생깁니다. learn 12 에서 설치부터 따라 해 보세요."); return false; }
  if (!o.svc){ ERRF=true; tprint(`${cmd}: (연습) OMSA 서비스가 실행 중이 아니라 하드웨어 정보를 가져올 수 없습니다.`,"terr"); omHint("서비스를 먼저 켜세요 → /opt/dell/srvadmin/sbin/srvadmin-services.sh start"); return false; }
  omGenWarn(false); return true;
}
const omDDR = () => SRV && SRV.gen>=16 ? "DDR5" : "DDR4";
const omIdrac = () => SRV && SRV.gen>=17 ? "iDRAC10" : "iDRAC9";
function omPd(x){ const P=Object.fromEntries(x.props.map(([k,v])=>[k,v])); const g=(...k)=>{ for (const n of k) if (P[n]!=null && P[n]!=="") return P[n]; return "-"; }; return {g, fqdd:x.fqdd}; }
const OM_BIOS=[["Logical Processor","LogicalProc"],["Virtualization Technology","ProcVirtualization"],["System Profile","SysProfile"],["Boot Mode","BootMode"],["Memory Operating Mode","MemOpMode"],["Node Interleaving","NodeInterleave"],["SR-IOV Global Enable","SriovGlobalEnable"],["AC Power Recovery","AcPwrRcvry"]];
function omFindBios(name){ const I=racIndex(); for (const g of Object.values(I.groups)){ if (g.fq!=="BIOS") continue; const rec=(g.insts[g.idxs[0]]||[]).find(r=>r[0].toLowerCase()===String(name).toLowerCase()); if (rec) return objName({fq:"BIOS",g,idx:g.idxs[0],rec}); } return null; }
function omBiosVal(obj){ const v=racGet(obj); let pend=null; try{ const P=racParse(obj); if (P&&P.rec){ const k=simKey(P); if (k in SIM.pend) pend=SIM.pend[k]; } }catch(e){} return {v:v||"-", pend}; }
const OMREPORT={
  about(){ printLines(omKV([["Product name","Dell OpenManage Server Administrator"],["Version",OMSA_VER],["Copyright","Copyright (C) Dell Inc. (연습 화면)"],["Company","Dell Inc."]])); },
  system(a){ const s=(a[0]||"").toLowerCase();
    if (!s){ const w=worst(chassisHealth().map(x=>x[1])); printLines(["Health","","Main System Chassis","","SEVERITY : COMPONENT",`${w.padEnd(8)} : Main System Chassis`,"Ok       : Storage","","For further help, type the command followed by -?"]); note("system 은 전체 요약, chassis 는 본체 부품별 상태, storage 는 RAID 상태입니다."); return; }
    if (s==="summary"){ const c=cpuInfo();
      printLines(["System"].concat(omKV([["Host Name","dell-server"],["System Location","Please set the value"]],26),["","Operating System"],omKV([["Operating System","Ubuntu 24.04.1 LTS"],["Operating System Version","Linux 6.8.0-49-generic"],["System Time",new Date().toString().slice(0,24)],["System Bootup Time",new Date(SIM.bootAt).toString().slice(0,24)]],26),
        ["","Main System Chassis"],omKV([["Chassis Model",`PowerEdge ${MODEL()}`],["Chassis Service Tag",SVCTAG()],["Chassis Lock","Present"]],26),
        ["","Remote Access Information"],omKV([["Remote Access Device",omIdrac()],["IP Address",IDRAC_IP()]],26),
        ["","Processor 1"],omKV([["Processor Brand",c.model],["Processor Core Count",String(c.cores)],["Processor Thread Count",String(c.cores*c.tpc)]],26),
        ["","Memory"],omKV([["Total Installed Capacity","524288 MB"],["Memory Available to the OS","515444 MB"]],26)));
      note("서비스태그·모델·OS·iDRAC IP 를 한 화면에 봅니다. 장애 접수 때 이 화면을 그대로 캡처해 보내는 경우가 많습니다."); return; }
    if (s==="version"){ printLines(["Version Report","","Main System Chassis"].concat(omKV([["Name","BIOS"],["Version","(연습 예시) racadm getversion 과 같은 값"]]),[""],omKV([["Name",omIdrac()],["Version","(연습 예시)"]]),["","Software"],omKV([["Name","Dell OpenManage Server Administrator"],["Version",OMSA_VER]]))); return; }
    if (s==="esmlog"){ const R=selRows(); printLines(["Hardware Log Information",""].concat(R.flatMap(r=>omKV([["Severity",r.sev],["Date and Time",r.time],["Description",r.msg]],13).concat([""])))); note("ESM 로그 = iDRAC 의 SEL(하드웨어 이벤트 로그)입니다. racadm getsel · ipmitool sel list 와 같은 내용을 OS 안에서 봅니다."); return; }
    if (s==="alertlog"){ printLines(["Alert Log Information",""].concat(omKV([["Severity","Ok"],["Date and Time",new Date().toString().slice(0,24)],["Category","Instrumentation Service"],["Description","Server Administrator starting (연습)"]],13))); return; }
    if (s==="cmdlog"){ printLines(["Command Log Information",""].concat(omKV([["Date and Time",new Date().toString().slice(0,24)],["Description","(연습) omconfig 로 바꾼 설정 기록이 여기에 남습니다."]],13))); return; }
    tprint("사용법: omreport system [summary | version | esmlog | alertlog | cmdlog]","terr"); },
  chassis(a){ const s=(a[0]||"").toLowerCase(), c=cpuInfo();
    if (!s){ printLines(["Health","","Main System Chassis","","SEVERITY : COMPONENT"].concat(chassisHealth().map(([x,v])=>`${v.padEnd(8)} : ${x}`),["","For further help, type the command followed by -?"])); note("부품별 상태입니다. Ok 가 아니면 omreport chassis <부품> 으로 자세히 봅니다. 예) omreport chassis temps"); return; }
    if (/^temps?$/.test(s)){ const S=SENS(), T=[["System Board Inlet Temp",S.inlet+".0",3,42,-7,47],["System Board Exhaust Temp",S.exhaust+".0",8,70,3,75],["CPU1 Temp",S.cpu[0]+".0",8,null,3,null],["CPU2 Temp",S.cpu[1]+".0",8,null,3,null]];
      const tst=i=>i===0&&S.st&&S.st.inlet!=="Ok"?"Non-Critical":"Ok"; printLines(["Temperature Probes Information","",`Main System Chassis Temperatures: ${S.st&&S.st.inlet!=="Ok"?"Non-Critical":"Ok"}`,""].concat(T.flatMap(([n,v,mw,xw,mf,xf],i)=>omKV([["Index",String(i)],["Status",tst(i)],["Probe Name",n],["Reading",v+" C"],["Minimum Warning Threshold",mw+".0 C"],["Maximum Warning Threshold",xw==null?"[N/A]":xw+".0 C"],["Minimum Failure Threshold",mf+".0 C"],["Maximum Failure Threshold",xf==null?"[N/A]":xf+".0 C"]],25).concat([""])))); note("Inlet(흡기) 온도가 경고 기준에 가까우면 서버실 냉방부터 봅니다. 숫자는 연습용 예시입니다."); return; }
    if (/^fans?$/.test(s)){ const FS=SENS(); printLines(["Fan Probes Information","","Fan Redundancy"].concat(omKV([["Redundancy Status",FS.st.fanRed]],25),["","Probe List",""],FS.fans.flatMap((r,i)=>omKV([["Index",String(i)],["Status",FS.st.fans[i]],["Probe Name",`System Board Fan${i+1}`],["Reading",r+" RPM"],["Minimum Warning Threshold","480 RPM"],["Minimum Failure Threshold","360 RPM"]],25).concat([""])))); return; }
    if (/^pwrsuppl(y|ies)$/.test(s)){ const PS=SENS(); printLines(["Power Supplies Information","","Power Supply Redundancy"].concat(omKV([["Redundancy Status",PS.st.psRed]],34),["","Individual Power Supply Elements",""],[1,2].flatMap(i=>omKV([["Index",String(i-1)],["Status",PS.st.ps[i-1]],["Location",`PS${i} Status`],["Type","AC"],["Rated Input Wattage","1400 W (연습 예시)"],["Online Status",PS.st.ps[i-1]==="Critical"?"Presence Detected, AC lost":"Presence Detected"]],34).concat([""])))); note("Redundancy Status 가 Lost 면 파워 하나가 빠졌거나 고장입니다."); return; }
    if (/^processors?$/.test(s)){ printLines(["Processors Information",""].concat(Array.from({length:c.sockets},(x,i)=>omKV([["Index",String(i)],["Status","Ok"],["Connector Name",`CPU${i+1}`],["Processor Brand",c.model],["Core Count",String(c.cores)],["Thread Count",String(c.cores*c.tpc)]],20).concat([""])).flat())); note("Thread Count 가 Core Count 의 2배면 Logical Processor(하이퍼스레딩) 켜짐입니다."); return; }
    if (s==="memory"){ const n=16; printLines(["Memory Information",""].concat(omKV([["Health",SENS().st.mem],["Total Installed Capacity","524288 MB"],["Slots Available",String(n*2)],["Slots Used",String(n)],["Error Correction","Multibit ECC"]],26),["","Details of Memory Array 1",""],["Index  Status  Connector Name  Type   Size"],Array.from({length:n},(x,i)=>`${String(i).padEnd(6)} ${(i===2&&SENS().st.mem!=="Ok"?"Non-Cr":"Ok").padEnd(7)} ${(String.fromCharCode(65+(i>=8?1:0))+((i%8)+1)).padEnd(15)} ${omDDR()}   32768 MB`))); note("슬롯 이름(A1, B1…)은 서버 덮개 안쪽 그림과 같습니다. 메모리 오류 때 어느 슬롯인지 찾는 데 씁니다."); return; }
    if (s==="nics"){ printLines(["Network Interfaces Information",""].concat(omKV([["Index","0"],["Interface Name","eno12399np0"],["Vendor","Broadcom Inc. and subsidiaries"],["Description","BCM57414 NetXtreme-E 10Gb/25Gb"],["Connection Status","Connected"]],18))); return; }
    if (s==="info"){ printLines(["Chassis Information",""].concat(omKV([["Index","0"],["Chassis Name","Main System Chassis"],["Chassis Model",`PowerEdge ${MODEL()}`],["Chassis Service Tag",SVCTAG()],["Chassis Lock","Present"],["Systems Management Firmware",omIdrac()]],27))); return; }
    if (s==="biossetup"){ const short=a.some(x=>/^display=shortnames$/i.test(x));
      printLines(["BIOS Setup",""].concat(OM_BIOS.map(([n,sn])=>[n,sn,omFindBios(sn)]).filter(r=>r[2]).map(([n,sn,obj])=>{ const b=omBiosVal(obj); return `${(short?sn:n).padEnd(26)} : ${b.v}${b.pend?`  (다음 재부팅 후 ${b.pend})`:""}`; })));
      note(short?"이 짧은 이름을 omconfig chassis biossetup attribute=<이름> setting=<값> 에 씁니다.":"display=shortnames 를 붙이면 omconfig 에 쓰는 짧은 이름으로 보입니다."); return; }
    if (s==="remoteaccess"){ printLines(["Remote Access Information",""].concat(omKV([["Remote Access Device",omIdrac()],["IP Address",IDRAC_IP()],["Subnet Mask",racGet("iDRAC.IPv4.Netmask")||"255.255.255.0"],["Gateway",racGet("iDRAC.IPv4.Gateway")||"192.168.0.1"]],21))); return; }
    tprint("사용법: omreport chassis [temps | fans | pwrsupplies | processors | memory | nics | info | biossetup | remoteaccess]","terr"); },
  storage(a){ const s=(a[0]||"").toLowerCase(), ca=a.find(x=>/^controller=/i.test(x)), cid=ca?ca.split("=")[1]:null;
    const ctl=storageRows("controllers"), cname=(ctl.rows[0]?omPd(ctl.rows[0]).g("Name","ProductName","DeviceDescription"):"PERC");
    if (cid!=null && cid!=="0"){ ERRF=true; tprint(`Error! Invalid controller value. (이 서버의 컨트롤러 ID 는 0 하나입니다)`,"terr"); return; }
    if (s==="controller"){ printLines([" Controller  "+cname,""].concat(ctl.rows.flatMap(x=>{ const p=omPd(x); return omKV([["ID","0"],["Status",p.g("Status","PrimaryStatus","RollupStatus")],["Name",cname],["Firmware Version",p.g("FirmwareVersion","ControllerFirmwareVersion")],["Cache Memory Size",p.g("CacheMemorySize","CacheSizeInMB")],["Patrol Read Mode",p.g("PatrolReadMode")],["Current Controller Mode",p.g("CurrentControllerMode")]],24).concat([""]); }))); note((ctl.real?"TSR 의 실제 컨트롤러입니다. ":"연습용 예시 컨트롤러입니다. ")+"ID 0 은 pdisk·vdisk 를 볼 때 controller=0 으로 씁니다."); return; }
    if (s==="pdisk"){ if (cid==null){ ERRF=true; tprint("Error! controller= 값이 필요합니다. 예) omreport storage pdisk controller=0","terr"); return; }
      const R=storageRows("pdisks"); printLines([`List of Physical Disks on Controller ${cname}`,"",`Controller ${cname}`].concat(R.rows.flatMap((x,i)=>{ const p=omPd(x), bay=(x.fqdd.match(/Disk\.Bay\.(\d+)/)||[])[1]||i;
        return omKV([["ID",`0:1:${bay}`],["Status",p.g("Status","PrimaryStatus")],["Name",p.g("Name","DeviceDescription")],["State",p.g("State","RaidStatus")],["Bus Protocol",p.g("BusProtocol")],["Media",p.g("MediaType")],["Remaining Rated Write Endurance",p.g("RemainingRatedWriteEndurance")],["Capacity",p.g("Size","SizeInBytes")],["Hot Spare",p.g("HotSpareStatus")]],31).concat([""]); })));
      note((R.real?"TSR 의 실제 디스크입니다. ":"연습용 예시 디스크입니다. ")+"State 가 Online/Ready 가 아니거나 Status 가 Ok 가 아니면 교체 검토 대상입니다. racadm storage get pdisks -o 와 같은 정보입니다."); return; }
    if (s==="vdisk"){ const R=storageRows("vdisks"); printLines([`List of Virtual Disks on Controller ${cname}`,"",`Controller ${cname}`].concat(R.rows.flatMap((x,i)=>{ const p=omPd(x); return omKV([["ID",String(i)],["Status",p.g("Status","PrimaryStatus")],["Name",p.g("Name")],["State",p.g("State","RAIDStatus","RaidStatus")],["Layout",p.g("Layout","RAIDTypes")],["Size",p.g("Size","SizeInBytes")],["Read Policy",p.g("ReadCachePolicy")],["Write Policy",p.g("WriteCachePolicy")],["Media",p.g("MediaType")]],13).concat([""]); }))); note("Layout 이 RAID 레벨, State 가 Degraded 면 디스크 하나가 빠진 상태입니다."); return; }
    if (s==="battery"){ printLines(["List of Batteries in the System",""].concat(omKV([["ID","0"],["Status","Ok"],["Name","Battery 0"],["State","Ready"]],6))); return; }
    if (!s){ printLines(["List of Controllers in the system",""].concat(omKV([["ID","0"],["Status","Ok"],["Name",cname]],6),["","For further help, type the command followed by -?"])); return; }
    tprint("사용법: omreport storage [controller | pdisk controller=0 | vdisk | battery]","terr"); },
};
const OM_HELP=["omreport <영역> [항목] [이름=값]","","  omreport about                         OMSA 버전","  omreport system [summary|version|esmlog|alertlog|cmdlog]","  omreport chassis [temps|fans|pwrsupplies|processors|memory|nics|info|biossetup|remoteaccess]","  omreport storage [controller|pdisk controller=0|vdisk|battery]"];
CMDS.omreport=function(a){
  if (!omReady("omreport")) return;
  const area=(a[0]||"").toLowerCase();
  if (!area || area==="-?" || area==="help"){ printLines(OM_HELP); return; }
  const f=OMREPORT[area]; if (!f){ ERRF=true; tprint(`Error! Invalid command: ${esc(a[0])}`,"terr"); printLines(OM_HELP); return; }
  if (a[1]==="-?"){ printLines(OM_HELP.filter(l=>l.includes("omreport "+area)||!l.trim()||/^omreport </.test(l))); return; }
  f(a.slice(1));
};
/* omconfig: BIOS 값 바꾸기 → racadm 과 같은 대기값 + 작업 예약 (다음 재부팅에 적용) */
function omCapture(fn){ const sv=CAP; CAP=[]; let out; try{ fn(); } finally { out=CAP; CAP=sv; } return out.map(h=>htmlToLines(h).join("\n")).join("\n"); }
CMDS.omconfig=function(a){
  if (!omReady("omconfig")) return;
  const kv=Object.fromEntries(a.filter(x=>x.includes("=")).map(x=>{ const i=x.indexOf("="); return [x.slice(0,i).toLowerCase(), x.slice(i+1)]; }));
  if ((a[0]||"").toLowerCase()!=="chassis" || (a[1]||"").toLowerCase()!=="biossetup" || !kv.attribute || !kv.setting){
    printLines(["사용법: omconfig chassis biossetup attribute=<짧은이름> setting=<값>","  예) omconfig chassis biossetup attribute=LogicalProc setting=Disabled","  짧은 이름 확인: omreport chassis biossetup display=shortnames"]); return; }
  const obj=omFindBios(kv.attribute);
  if (!obj){ ERRF=true; tprint(`Error! Invalid BIOS attribute: ${esc(kv.attribute)}`,"terr"); omHint("omreport chassis biossetup display=shortnames 로 이름을 확인하세요."); return; }
  const r=omCapture(()=>RAC.set([obj, kv.setting]));
  if (!/RAC1017/.test(r)){ ERRF=true; tprint(`Error! ${esc((r.split("\n").find(l=>/ERROR|오류|invalid/i.test(l))||"Invalid setting value").replace(/^\s*ERROR:\s*/i,""))}`,"terr"); omHint("허용 값은 racadm help "+esc(obj)+" 로 볼 수 있습니다."); return; }
  if (!SIM.jobs.some(j=>j.kind==="bios"&&j.status!=="Completed")) omCapture(()=>RAC.jobqueue(["create","BIOS.Setup.1-1"]));
  ERRF=false; tprint("BIOS setup configured successfully. Change will take effect after the next reboot.");
  note(`racadm set ${obj} 과 같은 대기값이 생기고, 작업도 자동으로 예약됐습니다. reboot 하면 적용됩니다. racadm jobqueue view 로 확인해 보세요.`);
};

/* ---- 6. 자동완성 후보 · 설명서 · 도움말 ---- */
Object.assign(MAN,{
  omreport:["omreport <system|chassis|storage|about> [항목]","OMSA(OpenManage Server Administrator)를 설치하면 생기는 명령. 서버 OS 안에서 하드웨어 상태를 봅니다. (16G 이후 서버는 OMSA 미지원)","omreport chassis\nomreport chassis temps\nomreport storage pdisk controller=0\nomreport system esmlog"],
  omconfig:["omconfig chassis biossetup attribute=<이름> setting=<값>","OMSA 로 설정을 바꿉니다. BIOS 값은 다음 재부팅 때 적용됩니다.","omconfig chassis biossetup attribute=LogicalProc setting=Disabled"],
  apt:["apt update · apt install <패키지> · apt list --installed · apt remove <패키지>","Ubuntu 패키지 설치 도구. 이 연습 서버에서는 Dell OMSA(srvadmin-all) 설치를 흉내 냅니다.","apt update\napt install -y srvadmin-all"],
  "add-apt-repository":["add-apt-repository \"deb <주소> <배포판> <구성요소>\"","apt 가 패키지를 찾을 저장소를 추가합니다.",`add-apt-repository "${OMSA_REPO}"`],
  "srvadmin-services.sh":["/opt/dell/srvadmin/sbin/srvadmin-services.sh start|stop|restart|status","OMSA 서비스를 켜고 끕니다. 설치 직후 한 번 start 해야 omreport 가 동작합니다.","/opt/dell/srvadmin/sbin/srvadmin-services.sh start"],
  omsa:["OMSA = OpenManage Server Administrator","서버 OS 에 설치하는 Dell 관리 에이전트. 설치: Dell 저장소 추가 → apt update → apt install srvadmin-all → srvadmin-services.sh start. 14G·15G 까지 지원, 16G 이후는 iDRAC·racadm·iSM 사용.","learn 12"],
});
CMDS.help=(orig=>function(a){ orig(a); if (a&&a[0]) return;
  tprint(`<span class="th">OMSA (서버 OS 에 설치하는 Dell 관리 도구)</span><table class="ttab">${[["add-apt-repository \"deb …linux.dell.com…\"","Dell 저장소 추가"],["apt update · apt install srvadmin-all","OMSA 설치"],["/opt/dell/srvadmin/sbin/srvadmin-services.sh start","OMSA 서비스 켜기"],["omreport chassis · omreport chassis temps","부품 상태 · 온도"],["omreport storage pdisk controller=0","디스크 상태"],["omreport system summary · esmlog","요약 · 하드웨어 로그"],["omconfig chassis biossetup attribute=… setting=…","BIOS 값 바꾸기 (재부팅 후 적용)"]].map(([x,y])=>`<tr><td><code>${esc(x)}</code></td><td>${y}</td></tr>`).join("")}</table>`);
})(CMDS.help);

/* ---- 7. 실습 레슨 12 ---- */
LESSONS.push(
 {t:"OMSA 설치하고 omreport 로 하드웨어 점검", s:[
  {g:"omreport 를 쳐 보세요 — 아직 설치 전이라 없다고 나옵니다", c:"omreport", ok:x=>isCmd(x,"omreport")&&!OM().inst, tip:"omreport 는 리눅스 기본 명령이 아니라 OMSA 를 설치해야 생깁니다. 14G·15G 서버까지 지원하고, 16G 이후는 racadm·iSM 을 씁니다."},
  {g:"Dell OpenManage 저장소를 추가하세요", c:`add-apt-repository "${OMSA_REPO}"`, ok:x=>OM().repo, tip:"Ubuntu 기본 저장소에는 OMSA 가 없어서 Dell 저장소를 먼저 등록합니다. add-apt-repository 는 목록 갱신(apt update)까지 같이 합니다."},
  {g:"패키지 목록을 새로 받으세요", c:"apt update", ok:x=>/^apt(-get)?$/.test(x.tk[0])&&x.tk.includes("update"), tip:"설치 전에 apt update 로 최신 목록을 받는 습관을 들이세요."},
  {g:"OMSA 전체 패키지를 설치하세요", c:"apt install -y srvadmin-all", ok:x=>OM().inst, tip:"srvadmin-all 은 OMSA 의 모든 구성요소(본체·스토리지·웹서버·racadm)를 한 번에 설치하는 묶음 패키지입니다."},
  {g:"OMSA 서비스를 켜세요", c:"/opt/dell/srvadmin/sbin/srvadmin-services.sh start", ok:x=>OM().svc, tip:"설치만 하고 서비스를 안 켜면 omreport 가 정보를 못 가져옵니다. 실제 장비에서는 켠 뒤 1~2분 기다립니다."},
  {g:"서버 요약 정보를 보세요", c:"omreport system summary", ok:x=>isCmd(x,"omreport")&&has(x,"system","summary")&&x.ok, tip:"모델·서비스태그·OS·iDRAC IP 를 한 번에 봅니다."},
  {g:"본체 부품별 상태를 한눈에 보세요", c:"omreport chassis", ok:x=>isCmd(x,"omreport")&&x.tk[1]==="chassis"&&!x.tk[2]&&x.ok, tip:"Ok 가 아닌 줄이 있으면 그 부품 이름으로 자세히 봅니다."},
  {g:"온도 센서를 자세히 보세요", c:"omreport chassis temps", ok:x=>isCmd(x,"omreport")&&/^temps?$/.test(x.tk[2]||"")&&x.ok, tip:"Reading(현재 값)과 Warning Threshold(경고 기준)를 비교합니다."},
  {g:"0번 컨트롤러의 물리 디스크 상태를 보세요", c:"omreport storage pdisk controller=0", ok:x=>isCmd(x,"omreport")&&x.tk.includes("pdisk")&&x.ok, tip:"pdisk 는 controller= 를 꼭 붙여야 합니다. 디스크 교체 전에 State·Status 를 확인합니다."},
  {g:"하드웨어 이벤트 로그를 보세요", c:"omreport system esmlog", ok:x=>isCmd(x,"omreport")&&x.tk.includes("esmlog")&&x.ok, tip:"수료! 저장소 추가 → 설치 → 서비스 시작 → omreport 점검까지 OMSA 를 처음부터 끝까지 다뤄 보셨습니다. omconfig chassis biossetup 으로 BIOS 값도 바꿔 볼 수 있습니다."},
 ]}
);
