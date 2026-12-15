/* ===================== 터미널 실습 3: OMSA 설치 · omreport · omconfig ===================== */
/* 상태: SIM.omsa = {repo, upd, inst, svc, web}  ·  SIM.apt = {src, key, kf, ok, pk}  (sessionStorage dellSim 에 함께 저장)
   설치 화면은 Dell 저장소(linux.dell.com, OMSA 11.1.0.0 · iSM 6.1/5.4)와 Ubuntu 24.04 저장소의 실제 패키지 목록·크기·의존 관계로 만든다(2026-12 확인). */
SIM.omsa = SIM.omsa || {repo:false, upd:false, inst:false, svc:false};
const OM = () => SIM.omsa || (SIM.omsa={repo:false, upd:false, inst:false, svc:false});
const OMSA_VER = "11.1.0.0";
const OMSA_URL = "http://linux.dell.com/repo/community/openmanage/11100/jammy";
const OMSA_REPO = `deb ${OMSA_URL} jammy main`;
const DELL_KEYID = "1285491434D8786F", DELL_KEY = "0x1285491434D8786F.asc", DELL_KEY_URL = "https://linux.dell.com/repo/pgp_pubkeys/0x1285491434D8786F.asc";
const DELL_LIST = "/etc/apt/sources.list.d/linux.dell.com.sources.list";
const OMSA_CLI = ["srvadmin-base","srvadmin-server-cli","srvadmin-storageservices"];
const OMSA_ADD = `echo '${OMSA_REPO}' | sudo tee -a ${DELL_LIST}`;
const OMSA_KEY1 = `wget ${DELL_KEY_URL}`, OMSA_KEY2 = `sudo apt-key add ${DELL_KEY}`;
const OMSA_ONE = `${OMSA_ADD} && wget -qO - ${DELL_KEY_URL} | sudo apt-key add - && sudo apt update && sudo apt install -y ${OMSA_CLI.join(" ")} && sudo /opt/dell/srvadmin/sbin/srvadmin-services.sh start && source /etc/profile.d/srvadmin-path.sh`;
const OM_GENWARN = () => SRV && SRV.gen>=17;
let OM_WARNED = false, OM_OSWARNED = false;
function omGenWarn(force){
  if (!OM_GENWARN() || (OM_WARNED && !force)) return; OM_WARNED = true;
  tprint(`※ 지금 고른 모델(${esc(SRV.m)}, ${SRV.gen}G)은 실제로는 OMSA 를 지원하지 않습니다. OMSA 11.1.0.0 은 14G·15G·16G 까지 지원하고, 17G 는 iDRAC·racadm·iSM(iDRAC Service Module)을 씁니다. 아래 화면은 14G~16G 서버 기준 연습으로 보세요.`, "twarn");
}
function omOsWarn(){ if (OM_OSWARNED) return; OM_OSWARNED = true;
  tprint(`※ OMSA 11.1.0.0 의 Ubuntu 공식 지원 OS 는 22.04(jammy)뿐입니다. 이 연습 서버는 24.04(noble)라 실제로는 지원 범위 밖입니다. 실무에서는 22.04 서버에서 같은 순서로 설치합니다. (Dell 은 OMSA 지원을 2027년에 끝내고 iDRAC + iSM 사용을 권장합니다)`, "twarn"); }
const omHint = t => tprint(`<span class="tnote"># ${t}</span>`);   // 해설 끔(explain off)이어도 꼭 보여 줄 안내

/* ---- 1. 경로로 부르는 명령 정리: /opt/dell/srvadmin/sbin/srvadmin-services.sh → srvadmin-services.sh ---- */
const PATH_CMDS = {"srvadmin-services.sh":/^\/opt\/dell\/srvadmin\/sbin\//, omreport:/^\/opt\/dell\/srvadmin\/(s?bin)\//, omconfig:/^\/opt\/dell\/srvadmin\/(s?bin)\//, racadm:/^\/opt\/dell\/srvadmin\/(s?bin)\//,
  "Invoke-iDRACHardReset":/^\/opt\/dell\/srvadmin\/iSM\/bin\//, "Invoke-FullPowerCycle":/^\/opt\/dell\/srvadmin\/iSM\/bin\//, "Invoke-SupportAssistCollection":/^\/opt\/dell\/srvadmin\/iSM\/bin\//, dcismcfg:/^\/opt\/dell\/srvadmin\/iSM\/bin\//, "Enable-iDRACAccessHostRoute":/^\/opt\/dell\/srvadmin\/iSM\/bin\//};
exec1=(orig=>function(str){
  const t=str.trim(), m=t.match(/^(sudo\s+)?(\S+)/);
  if (m){ const p=m[2], b=p.split("/").pop();
    if (p.includes("/") && PATH_CMDS[b] && !/^(\.\/|\.\.\/)?ISM_Lx\.sh$/.test(p)){
      const there = /^(srvadmin-services\.sh|omreport|omconfig)$/.test(b) ? OM().inst : /^racadm$/.test(b) ? true : (typeof ISMS==="function" && ISMS().inst);
      if (!PATH_CMDS[b].test(p) || !there){ ERRF=true; tprint(`bash: ${esc(p)}: No such file or directory`,"terr"); if(!there) omHint(/^(srvadmin|om)/.test(b)?"OMSA 가 아직 설치되지 않았습니다. learn 12 로 설치부터 따라 해 보세요.":"iSM 이 아직 설치되지 않았습니다. learn 17 로 설치부터 따라 해 보세요."); return false; }
      return orig((m[1]||"")+b+t.slice(m[0].length)); } }
  return orig(str);
})(exec1);

/* ---- 2. apt 엔진: 저장소 · 서명 키 · 의존성 계산 ---- */
const PKG_U={"srvadmin-all":["11.1.0.0",708,2,["srvadmin-base","srvadmin-storageservices","srvadmin-webserver","srvadmin-standardagent","srvadmin-server-snmp","srvadmin-server-cli","srvadmin-oslog"],"d","amd64","Meta package for installing all Server Administrator features",0],"srvadmin-base":["11.1.0.0",670,2,["srvadmin-omacs","srvadmin-ominst","srvadmin-smcommon","srvadmin-xmlsup"],"d","amd64","Meta package for installing the Server Agent",0],"srvadmin-bossnvmelib":["11.1.0.0",163244,704,[],"d","amd64","This package provides the libraries to manage BOSS-N1 controllers.",0],"srvadmin-broadcomlib":["11.1.0.0",133366,388,[],"d","amd64","This package provides the libraries to manage Broadcomlib.",0],"srvadmin-deng":["11.1.0.0",360944,1284,["srvadmin-omilcore"],"d","amd64","Data Engine",0],"srvadmin-deng-snmp":["11.1.0.0",42166,126,["srvadmin-deng","snmpd","snmp"],"d","amd64","Data Engine SNMP",0],"srvadmin-hapi":["11.1.0.0",331832,1373,[],"d","amd64","Hardware Abstraction Programming Interface",0],"srvadmin-idracadm7":["11.1.0.0",632412,2096,["srvadmin-hapi"],"d","all","Command line user interface to the Remote Access Controller (RAC) idracadm7",0],"srvadmin-idracadm8":["11.1.0.0",1452,5,["libargtable2-0","srvadmin-idracadm7"],"d","amd64","Command line user interface to the Remote Access Controller (RAC) idracadm8",0],"srvadmin-isvc":["11.1.0.0",1391010,7268,["srvadmin-hapi","srvadmin-deng"],"d","amd64","Instrumentation Services",0],"srvadmin-isvc-snmp":["11.1.0.0",85578,340,["srvadmin-isvc"],"d","amd64","Disney SNMP",0],"srvadmin-itunnelprovider":["11.1.0.0",1670018,1988,["sfcb","libcimcclient0","openwsman","libcmpicppimpl0"],"d","amd64","Integrated Tunnel Provider",0],"srvadmin-jre":["11.1.0.0",39670226,148536,["srvadmin-omilcore"],"d","amd64","Eclipse Temurin (OpenJDK from Adoptium)",0],"srvadmin-marvell":["11.1.0.0",91972,306,[],"d","amd64","This package provides the libaries to manage BOSS controllers.",0],"srvadmin-nvme":["11.1.0.0",14868,58,["srvadmin-realssd"],"d","amd64","This package provides the libaries to manage NVMe devices.",0],"srvadmin-omacore":["11.1.0.0",211712,1004,["srvadmin-omilcore","srvadmin-ominst","srvadmin-omacs","srvadmin-xmlsup"],"d","amd64","Server Administrator CLI",0],"srvadmin-omacs":["11.1.0.0",452898,1560,["srvadmin-omilcore"],"d","amd64","Server Administrator Common Services",0],"srvadmin-omaksmig":["11.1.0.0",151536,173,["srvadmin-omcommon"],"d","amd64","Webserver Migrate Support for JRE 1.8",0],"srvadmin-omcommon":["11.1.0.0",709040,9517,["srvadmin-omilcore"],"d","amd64","Server Administrator Common Framework",0],"srvadmin-omilcore":["11.1.0.0",20978,129,[],"d","amd64","Server Administrator Install Core",0],"srvadmin-ominst":["11.1.0.0",289752,994,["srvadmin-deng","srvadmin-isvc","srvadmin-omacs"],"d","amd64","Server Administrator Core",0],"srvadmin-oslog":["11.1.0.0",752,4,["srvadmin-omilcore"],"d","amd64","OS Logging Control",0],"srvadmin-realssd":["11.1.0.0",56418,192,[],"d","amd64","This package provides the libaries to manage Micron devices.",0],"srvadmin-server-cli":["11.1.0.0",680,2,["srvadmin-base","srvadmin-omacore","srvadmin-omcommon"],"d","amd64","Meta package for installing the Server Administrator server cli component",0],"srvadmin-server-snmp":["11.1.0.0",674,2,["srvadmin-base","srvadmin-ominst"],"d","amd64","Meta package for installing the Server Administrator snmp component",0],"srvadmin-smcommon":["11.1.0.0",518390,6714,[],"d","amd64","Storage Management common files for GUI and CLI",0],"srvadmin-smweb":["11.1.0.0",26736608,179670,["srvadmin-omcommon","srvadmin-smcommon"],"d","amd64","Storage Management package for GUI component",0],"srvadmin-standardagent":["11.1.0.0",666,2,["srvadmin-smcommon","srvadmin-itunnelprovider"],"d","amd64","Meta package for installing the Standard Server Agent",0],"srvadmin-storage":["11.1.0.0",1884336,6819,["srvadmin-omilcore","srvadmin-storelib","srvadmin-smcommon","srvadmin-nvme","srvadmin-marvell","srvadmin-broadcomlib","srvadmin-bossnvmelib","srvadmin-omacs","srvadmin-xmlsup"],"d","amd64","Storage Management accessors package",0],"srvadmin-storage-cli":["11.1.0.0",111808,401,["srvadmin-storage","srvadmin-omacore","srvadmin-omacs","srvadmin-xmlsup"],"d","amd64","Storage Management cli component",0],"srvadmin-storage-snmp":["11.1.0.0",83468,530,["srvadmin-storage","srvadmin-deng-snmp","srvadmin-deng","srvadmin-xmlsup"],"d","amd64","Storage Management SNMP component",0],"srvadmin-storageservices":["11.1.0.0",684,2,["srvadmin-storageservices-snmp","srvadmin-storageservices-cli","srvadmin-storelib","srvadmin-storelib-sysfs"],"d","amd64","Meta package for installing the Server Administrator Storage Services feature",0],"srvadmin-storageservices-cli":["11.1.0.0",682,2,["srvadmin-storage","srvadmin-smcommon","srvadmin-storelib","srvadmin-storelib-sysfs","srvadmin-storage-cli"],"d","amd64","Meta package for storageservices-cli",0],"srvadmin-storageservices-snmp":["11.1.0.0",692,2,["srvadmin-storage","srvadmin-smcommon","srvadmin-storelib","srvadmin-storelib-sysfs","srvadmin-storage-snmp","srvadmin-deng-snmp","srvadmin-isvc-snmp"],"d","amd64","Meta package for storageservices-snmp",0],"srvadmin-storelib":["11.1.0.0",355184,1139,["srvadmin-storelib-sysfs"],"d","amd64","StoreLib package for storage management",0],"srvadmin-storelib-sysfs":["11.1.0.0",24602,224,[],"d","amd64","Metapackage for libsysfs2",0],"srvadmin-tomcat":["11.1.0.0",36346116,264972,["srvadmin-omcommon","srvadmin-jre","srvadmin-omilcore","srvadmin-omacs"],"d","amd64","Apache Tomcat Webserver",0],"srvadmin-webserver":["11.1.0.0",672,2,["srvadmin-tomcat","srvadmin-smcommon","srvadmin-smweb"],"d","amd64","Meta package for installing the Server Administrator Web Server feature",0],"srvadmin-xmlsup":["11.1.0.0",16900,52,[],"d","amd64","Server Administrator XML Support SDK",0],"snmpd":["5.9.4+dfsg-1.1ubuntu3",59592,152,["libsnmp40t64","libsnmp-base"],"main","amd64","SNMP (Simple Network Management Protocol) agents",0],"libsnmp40t64":["5.9.4+dfsg-1.1ubuntu3",1065684,3733,["libsnmp-base"],"main","amd64","SNMP (Simple Network Management Protocol) library",1],"libsnmp-base":["5.9.4+dfsg-1.1ubuntu3",206108,654,[],"main","all","SNMP configuration script, MIBs and documentation",0],"snmp":["5.9.4+dfsg-1.1ubuntu3",179998,712,["libsnmp40t64","libsnmp-base"],"main","amd64","SNMP (Simple Network Management Protocol) applications",0],"libargtable2-0":["13-2",14622,49,[],"universe","amd64","Library for parsing GNU style command line arguments",0],"libcimcclient0":["2.2.8-0ubuntu5",64732,200,[],"universe","amd64","small footprint CIM client libraries",0],"openwsman":["2.6.5-0ubuntu15",79314,303,["libcimcclient0","libwsman-server1t64","libwsman1t64"],"universe","amd64","Open Web Services Manager",0],"libwsman-server1t64":["2.6.5-0ubuntu15",8416,40,["libwsman1t64"],"universe","amd64","Open Web Services Manager run-time libraries",1],"libwsman1t64":["2.6.5-0ubuntu15",85464,228,["libwsman-client4t64","libwsman-curl-client-transport1"],"universe","amd64","Open Web Services Manager run-time libraries",1],"libwsman-client4t64":["2.6.5-0ubuntu15",17534,72,["libwsman-curl-client-transport1"],"universe","amd64","Open Web Services Manager run-time libraries",1],"libwsman-curl-client-transport1":["2.6.5-0ubuntu15",12082,45,[],"universe","amd64","Open Web Services Manager run-time libraries",1],"libcmpicppimpl0":["2.0.3-0ubuntu3",28604,121,[],"universe","amd64","CMPI C++ wrapper",0],"sfcb":null};
const PKG_ISM={"6100":{"dcism":["6.1.0.0-4104.ubuntu24",1507966,9428,["dcism-osc"],"i","amd64","iDRAC Service Module (iSM) is a lightweight piece of software that runs on the Server and complements iDRAC with monitoring information from the OS",0],"dcism-osc":["8.1.0.0",6825398,0,[],"i","amd64","Dell iDRAC Service Module OS COLLECTOR is an integral component of the PowerEdge Embedded SupportAssist solution",0]},"5400":{"dcism":["5.4.0.0-3646.ubuntu24",1461184,8676,["dcism-osc"],"i","amd64","iDRAC Service Module (iSM) is a lightweight piece of software that runs on the Server and complements iDRAC with monitoring information from the OS",0],"dcism-osc":["7.4.0.0",9279320,0,[],"i","amd64","Dell iDRAC Service Module OS COLLECTOR is an integral component of the PowerEdge Embedded SupportAssist solution",0]}};
const REPO_SZ = {"11100":[2509,7069], "6100":[2497,1188], "5400":[2497,1186]};
function APT(){ const a = SIM.apt || (SIM.apt={src:[], key:0, kf:false, ok:[], pk:{}}); a.src=a.src||[]; a.ok=a.ok||[]; a.pk=a.pk||{}; return a; }
function repoOf(line){ const m=String(line).match(/linux\.dell\.com\/repo\/community\/openmanage\/((?:iSM\/)?\d+)\/(jammy|noble|focal)\b/i); if (!m) return null;
  const tag=m[1].replace(/^iSM\//i,""), ism=/^iSM/i.test(m[1]); return {tag, ism, dist:m[2].toLowerCase(), url:`http://linux.dell.com/repo/community/openmanage/${ism?"iSM/":""}${tag}/${m[2].toLowerCase()}`, known: ism ? !!PKG_ISM[tag] : tag==="11100"}; }
function aptSz(b){ const u=["B","kB","MB","GB"]; let i=0; while (b>=10000 && i<3){ b/=1000; i++; } return (b<100&&i>0 ? b.toFixed(1) : Math.round(b).toLocaleString("en-US"))+" "+u[i]; }
function aptWrap(ns){ const out=[]; let cur=" "; ns.forEach(n=>{ if ((cur+" "+n).length>79){ out.push(cur); cur=" "; } cur+=" "+n; }); if (cur.trim()) out.push(cur); return out; }
function aptPool(){ const A=APT(), P={};
  Object.entries(PKG_U).forEach(([k,v])=>{ if (v && v[4]!=="d") P[k]={v, src:"u"}; });
  A.ok.forEach(u=>{ const r=repoOf(u); if (!r||!r.known) return;
    const db = r.ism ? PKG_ISM[r.tag] : Object.fromEntries(Object.entries(PKG_U).filter(([k,v])=>v&&v[4]==="d"));
    Object.entries(db).forEach(([k,v])=>{ P[k]={v, src:r.url, dist:r.dist}; }); });
  return P; }
const depVer = d => /^srvadmin-/.test(d) ? ` (>= ${OMSA_VER})` : ({sfcb:" (>= 1.3.7)", libcimcclient0:" (>= 2.2.1)", openwsman:" (>= 2.2.3)", libcmpicppimpl0:" (>= 2.0.0)"}[d]||"");
function aptResolve(req, P){ const A=APT(), add=[], seen=new Set(), bad={};
  const ok=n=>{ if (A.pk[n]) return true; if (seen.has(n)) return !bad[n]; const p=P[n]; if (!p) return false; seen.add(n);
    p.v[3].forEach(d=>{ if (!ok(d)) (bad[n]=bad[n]||[]).push(d); }); if (bad[n]) return false; add.push(n); return true; };
  req.forEach(ok); return {add, bad}; }
const pkName = (n,P) => n+((P[n]||{v:[]}).v[7]?":amd64":"");
function aptSync(){ const A=APT(), o=OM();
  o.repo = A.src.some(u=>{ const r=repoOf(u); return r&&!r.ism; }); o.upd = A.ok.some(u=>{ const r=repoOf(u); return r&&!r.ism; });
  o.inst = !!A.pk["srvadmin-omacore"]; if (!A.pk["srvadmin-deng"]) o.svc=false; if (!A.pk["srvadmin-tomcat"]) o.web=false;
  if (typeof ismSync==="function") ismSync(); simSave(); }

/* 저장소 등록: echo 'deb …' | sudo tee -a /etc/apt/sources.list.d/linux.dell.com.sources.list  (Dell 안내 방식) 또는 add-apt-repository */
function aptAddSrc(line, quiet){
  const r=repoOf(line); if (!r){ ERRF=true; tprint("(연습) 이 서버에서는 linux.dell.com 의 Dell OpenManage·iSM 저장소만 추가할 수 있습니다.","terr"); return false; }
  if (!r.known){ ERRF=true; tprint(`(연습) ${esc(r.url)} 저장소는 흉내 내지 않습니다.`,"terr"); omHint(`이 실습은 OMSA 11.1.0.0 → ${OMSA_URL} · iSM → http://linux.dell.com/repo/community/openmanage/iSM/${ISM_TAG()}/noble 만 다룹니다.`); return false; }
  const A=APT(); if (!A.src.includes(r.url)) A.src.push(r.url); aptSync(); ufsSave();
  if (!quiet) tprint(esc(`deb ${r.url} ${r.dist} main`));
  if (!r.ism) omOsWarn();
  note(`${r.ism?"iSM":"OpenManage"} 저장소 주소를 apt 목록 파일(${DELL_LIST})에 넣었습니다. 다음은 저장소 서명 키 등록 → apt update 입니다.`);
  return true;
}
CMDS["add-apt-repository"]=function(a,raw){
  const line=(raw||"").replace(/^\s*(sudo\s+)?add-apt-repository\s+(-y\s+)?/,"").replace(/^["']|["']$/g,"");
  const r=repoOf(line); if (!r) { ERRF=true; tprint("(연습) 이 서버에서는 linux.dell.com 의 Dell 저장소만 추가할 수 있습니다.","terr"); omHint(`Dell 안내 방식: ${esc(OMSA_ADD)}`); return; }
  printLines([`Repository: 'deb ${r.url} ${r.dist} main'`,"Description:",`Archive for codename: ${r.dist} components: main`,`More info: ${r.url}`,"Adding repository."]);
  tprint(`<span class="tdim">Press [ENTER] to continue or Ctrl-c to cancel.  (연습: 자동으로 Enter)</span>`);
  if (!aptAddSrc(line, true)) return;
  aptUpdate(false);
  omHint("add-apt-repository 는 저장소를 넣고 apt update 까지 한 번에 합니다. Dell 문서는 echo … | sudo tee -a 방식을 안내합니다.");
};
/* 파이프 묶음: 저장소 추가(echo|tee) · 키 받아 등록(wget|apt-key, wget|gpg --dearmor) */
runPipeline=(orig=>function(str){
  if (/^\s*(sudo\s+)?echo\s.*linux\.dell\.com\/repo.*\|\s*(sudo\s+)?tee\b/i.test(str)){ ERRF=false; return aptAddSrc(str.replace(/\|.*$/,"")) && !ERRF; }
  if (/(wget|curl)\b.*pgp_pubkeys\/0x1285491434D8786F\.asc.*\|\s*(sudo\s+)?(apt-key\s+add\s+-|gpg\s+--dearmor)/i.test(str)){ ERRF=false; const A=APT();
    if (/apt-key/.test(str)){ A.key=1; simSave(); printLines(["Warning: apt-key is deprecated. Manage keyring files in trusted.gpg.d instead (see apt-key(8)).","OK"]); }
    else { A.key=2; simSave(); if (!/(-o|tee)\s+\S*\/(trusted\.gpg\.d|keyrings)\//.test(str)) omHint("(연습) 키를 /etc/apt/trusted.gpg.d/ 아래 파일로 저장해야 apt 가 씁니다. 예) … | gpg --dearmor -o /etc/apt/trusted.gpg.d/dell.gpg"); }
    note("Dell 저장소 서명 키(1285491434D8786F)를 등록했습니다. 이제 apt update 가 Dell 저장소를 믿고 목록을 받습니다."); return true; }
  return orig(str);
})(runPipeline);
CMDS.wget=function(a){
  const url=a.find(x=>/^https?:\/\//.test(x)); if (!url){ ERRF=true; tprint("wget: missing URL","terr"); return; }
  if (!/pgp_pubkeys\/0x1285491434D8786F\.asc$/i.test(url)){ ERRF=true; tprint(`(연습) 인터넷에 나가지 않는 연습 서버라 Dell 저장소 키(${esc(DELL_KEY_URL)})만 받을 수 있습니다.`,"terr"); return; }
  const A=APT(); A.kf=true; simSave();
  const abs=normPath(DELL_KEY); if (isWritableDir(parentOf(abs))){ ufsWrite(abs, "-----BEGIN PGP PUBLIC KEY BLOCK-----\n(연습용 자리표시 — 실제 키 아님)\n-----END PGP PUBLIC KEY BLOCK-----"); ufsSave(); }
  if (a.some(x=>/^-q/.test(x))) return;
  const d=new Date(), p=n=>String(n).padStart(2,"0"), ts=`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  printLines([`--${ts}--  ${url}`,"Resolving linux.dell.com (linux.dell.com)... 143.166.49.14","Connecting to linux.dell.com (linux.dell.com)|143.166.49.14|:443... connected.","HTTP request sent, awaiting response... 200 OK","Length: 4250 (4.2K) [text/plain]",`Saving to: ‘${DELL_KEY}’`,"",`${DELL_KEY}  100%[===================>]   4.15K  --.-KB/s    in 0s`,"",`${ts} (41.5 MB/s) - ‘${DELL_KEY}’ saved [4250/4250]`]);
};
CMDS["apt-key"]=function(a){
  if ((a[0]||"")==="list"){ const A=APT(); printLines(["Warning: apt-key is deprecated. Manage keyring files in trusted.gpg.d instead (see apt-key(8))."].concat(A.key===1?["/etc/apt/trusted.gpg","--------------------","pub   rsa4096 2012-03-02","      4255 0ABD 1E80 D7C1 BC0B  AD85 1285 4914 34D8 786F","uid           [ unknown] Dell Inc., PGRE 2012 (PG Release Engineering Build Group 2012) <PG_Release_Engineering@Dell.com>"]:[])); return; }
  if ((a[0]||"")!=="add" || !a[1]){ ERRF=true; tprint("Usage: apt-key [--keyring file] [command] [arguments]","terr"); return; }
  if (a[1]!=="-" && !(APT().kf && a[1].replace(/^.*\//,"")===DELL_KEY)){ ERRF=true; printLines(["Warning: apt-key is deprecated. Manage keyring files in trusted.gpg.d instead (see apt-key(8))."]); tprint(`gpg: can't open '${esc(a[1])}': No such file or directory`,"terr"); omHint(`먼저 키 파일을 받으세요 → ${OMSA_KEY1}`); return; }
  if (a[1]==="-"){ ERRF=true; tprint("gpg: no valid OpenPGP data found.","terr"); return; }
  APT().key=1; simSave(); printLines(["Warning: apt-key is deprecated. Manage keyring files in trusted.gpg.d instead (see apt-key(8)).","OK"]);
  note("Dell 저장소 서명 키를 등록했습니다(Dell 문서 방식). 24.04 에서는 apt-key 가 '곧 없어질 방식' 경고를 내지만 동작은 합니다.");
};

/* ---- 3. apt / apt-get / dpkg ---- */
function aptUpdate(isGet){
  const A=APT(); let n=0, got=0; const L=[`Hit:${++n} http://archive.ubuntu.com/ubuntu noble InRelease`,`Hit:${++n} http://archive.ubuntu.com/ubuntu noble-updates InRelease`,`Hit:${++n} http://archive.ubuntu.com/ubuntu noble-backports InRelease`,`Hit:${++n} http://security.ubuntu.com/ubuntu noble-security InRelease`];
  const W=[], E=[];
  A.src.forEach(u=>{ const r=repoOf(u), sz=REPO_SZ[r.tag]||[2500,1200];
    if (!A.key){ L.push(`Get:${++n} ${u} ${r.dist} InRelease [${aptSz(sz[0])}]`, `Err:${n} ${u} ${r.dist} InRelease`, `  The following signatures couldn't be verified because the public key is not available: NO_PUBKEY ${DELL_KEYID}`); got+=sz[0];
      W.push(`W: GPG error: ${u} ${r.dist} InRelease: The following signatures couldn't be verified because the public key is not available: NO_PUBKEY ${DELL_KEYID}`);
      E.push(`E: The repository '${u} ${r.dist} InRelease' is not signed.`); A.ok=A.ok.filter(x=>x!==u); return; }
    if (A.ok.includes(u)) L.push(`Hit:${++n} ${u} ${r.dist} InRelease`);
    else { L.push(`Get:${++n} ${u} ${r.dist} InRelease [${aptSz(sz[0])}]`, `Get:${++n} ${u} ${r.dist}/main amd64 Packages [${aptSz(sz[1])}]`); got+=sz[0]+sz[1]; A.ok.push(u); }
    if (A.key===1) W.push(`W: ${u}/dists/${r.dist}/InRelease: Key is stored in legacy trusted.gpg keyring (/etc/apt/trusted.gpg), see the DEPRECATION section in apt-key(8) for details.`);
  });
  if (got) L.push(`Fetched ${aptSz(got)} in 1s (${aptSz(Math.round(got*0.8))}/s)`);
  L.push("Reading package lists... Done");
  if (!E.length && !isGet) L.push("Building dependency tree... Done","Reading state information... Done","All packages are up to date.");
  aptSync(); printLines(L);
  if (W.length) printLines(W);
  if (E.length){ ERRF=true; E.forEach(e=>tprint(esc(e),"terr")); printLines(["N: Updating from such a repository can't be done securely, and is therefore disabled by default.","N: See apt-secure(8) manpage for repository creation and user configuration details."]);
    omHint(`Dell 저장소 서명 키가 없어 목록을 못 받았습니다. 키부터 등록하세요 → ${OMSA_KEY1} 다음 ${OMSA_KEY2}`); return; }
  note(A.src.length?"Dell 저장소 목록까지 새로 받았습니다. 이제 apt install 로 설치할 수 있습니다.":"저장소의 패키지 목록을 새로 받아 옵니다. 설치 전에 먼저 하는 명령입니다.");
}
function aptInstall(req, yes){
  const A=APT(), P=aptPool(); req=[...new Set(req)];
  const L0=["Reading package lists... Done","Building dependency tree... Done","Reading state information... Done"];
  const miss=req.find(n=>!P[n] && !A.pk[n]);
  if (miss){ printLines(L0); ERRF=true; tprint(`E: Unable to locate package ${esc(miss)}`,"terr");
    if (/^(srvadmin-|dcism)/.test(miss)){ const ism=/^dcism/.test(miss), r=A.src.map(repoOf).find(x=>x&&x.ism===ism);
      omHint(!r ? (ism?`dcism 은 Ubuntu 기본 저장소에 없습니다. iSM 저장소부터 추가하세요 → learn 17`:`srvadmin 패키지는 Ubuntu 기본 저장소에 없습니다. Dell 저장소부터 추가하세요 → ${OMSA_ADD}`)
        : !A.ok.includes(r.url) ? (A.key?"저장소를 추가한 뒤 apt update 로 목록을 새로 받아야 합니다.":`저장소 서명 키가 없어 목록을 못 받은 상태입니다 → ${OMSA_KEY1} · ${OMSA_KEY2} · apt update`) : "패키지 이름을 확인하세요. apt search srvadmin 으로 목록을 봅니다."); }
    else omHint("(연습) 이 서버에서는 Dell OMSA(srvadmin-*)·iSM(dcism) 패키지 설치만 흉내 냅니다.");
    return false; }
  const todo=req.filter(n=>!A.pk[n]);
  if (!todo.length){ printLines(L0.concat(req.map(n=>`${n} is already the newest version (${(P[n]||{v:[A.pk[n].v]}).v[0]}).`),["0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded."])); return true; }
  const {add, bad}=aptResolve(todo, P);
  if (Object.keys(bad).length){
    const top=todo.filter(n=>bad[n]); printLines(L0.concat(["Some packages could not be installed. This may mean that you have","requested an impossible situation or if you are using the unstable","distribution that some required packages have not yet been created","or been moved out of Incoming.","The following information may help to resolve the situation:","","The following packages have unmet dependencies:"],
      top.flatMap(n=>bad[n].map((d,i)=>`${i?" ".repeat(n.length+2):" "+n} : Depends: ${d}${depVer(d)} but it is ${P[d]?"not going to be installed":"not installable"}`))));
    ERRF=true; tprint("E: Unable to correct problems, you have held broken packages.","terr");
    const chain=[]; let c=top[0]; for (let i=0;i<6&&c&&bad[c];i++){ const d=bad[c][0]; chain.push(d); c=d; }
    omHint(`원인 따라가기: ${esc(top[0])} → ${chain.map(esc).join(" → ")}. ${chain.includes("sfcb")?"sfcb 는 Ubuntu 22.04·24.04 저장소 모두에 없는 패키지라 srvadmin-all 이 실제 서버에서도 이렇게 실패합니다(Dell 저장소·Ubuntu 저장소 목록 대조 결과). 원격 관리용 묶음(standardagent)을 빼고 명령어 도구만 설치하세요 → apt install -y "+OMSA_CLI.join(" "):""}`);
    return false; }
  const extra=add.filter(n=>!todo.includes(n)).sort(), all=add.slice().sort();
  const dl=add.reduce((s,n)=>s+P[n].v[1],0), isz=add.reduce((s,n)=>s+P[n].v[2],0)*1024;
  const L=L0.slice();
  if (extra.length) L.push("The following additional packages will be installed:", ...aptWrap(extra.map(n=>pkName(n,P))));
  L.push("The following NEW packages will be installed:", ...aptWrap(all.map(n=>pkName(n,P))), `0 upgraded, ${add.length} newly installed, 0 to remove and 0 not upgraded.`, `Need to get ${aptSz(dl)} of archives.`, `After this operation, ${aptSz(isz)} of additional disk space will be used.`);
  printLines(L);
  if (!yes) tprint(`<span class="tdim">Do you want to continue? [Y/n] Y  (연습: 자동으로 Y. 실제로는 -y 를 붙이면 묻지 않습니다)</span>`);
  const G=add.map((n,i)=>{ const p=P[n], [v,sz,,,comp,arch]=p.v; return p.src==="u" ? `Get:${i+1} http://archive.ubuntu.com/ubuntu noble/${comp} amd64 ${n} ${arch} ${v} [${aptSz(sz)}]` : `Get:${i+1} ${p.src} ${p.dist}/main amd64 ${n} ${arch} ${v} [${aptSz(sz)}]`; });
  const secs=Math.max(1,Math.round(dl/11e6)); G.push(`Fetched ${aptSz(dl)} in ${secs}s (${aptSz(Math.round(dl/secs))}/s)`);
  A.db=A.db||123482;
  add.forEach((n,i)=>{ const [v,,,,,arch]=P[n].v; G.push(`Selecting previously unselected package ${pkName(n,P)}.`); if (!i) G.push(`(Reading database ... ${A.db} files and directories currently installed.)`); G.push(add.length>1?`Preparing to unpack .../${String(i).padStart(2,"0")}-${n}_${v}_${arch}.deb ...`:`Preparing to unpack .../${n}_${v}_${arch}.deb ...`, `Unpacking ${pkName(n,P)} (${v}) ...`); });
  add.forEach(n=>G.push(`Setting up ${pkName(n,P)} (${P[n].v[0]}) ...`));
  if (add.some(n=>P[n].src==="u")) G.push("Processing triggers for man-db (2.12.0-4build2) ...");
  G.push("Processing triggers for libc-bin (2.39-0ubuntu8.4) ...");
  printLines(G);
  add.forEach(n=>{ A.pk[n]={v:P[n].v[0], auto:!todo.includes(n), d:P[n].v[3], sz:P[n].v[2], dist:P[n].dist||"noble", arch:P[n].v[5]}; });
  A.db+=add.length*37; aptSync();
  sysLog(`(연습) dpkg: ${todo.join(" ")} 설치`);
  return true;
}
function aptNeeded(A){ const need=new Set(); const walk=n=>{ if (need.has(n)||!A.pk[n]) return; need.add(n); (A.pk[n].d||[]).forEach(walk); }; Object.keys(A.pk).filter(n=>!A.pk[n].auto).forEach(walk); return need; }
function aptRemove(req, purge){
  const A=APT(), L0=["Reading package lists... Done","Building dependency tree... Done","Reading state information... Done"];
  const rx=s=>new RegExp("^"+s.replace(/[.+^${}()|[\]\\]/g,"\\$&").replace(/\*/g,".*")+"$");
  let tgt=[]; for (const q of req){ const m=Object.keys(A.pk).filter(n=>rx(q).test(n)); if (!m.length && !/\*/.test(q)){ printLines(L0); if (!PKG_U[q] && !(PKG_ISM["6100"]||{})[q]){ ERRF=true; tprint(`E: Unable to locate package ${esc(q)}`,"terr"); return; } printLines([`Package '${q}' is not installed, so not removed`,"0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded."]); return; } tgt.push(...m); }
  let grow=true; while (grow){ grow=false; Object.keys(A.pk).forEach(n=>{ if (!tgt.includes(n) && (A.pk[n].d||[]).some(d=>tgt.includes(d))){ tgt.push(n); grow=true; } }); }
  tgt=[...new Set(tgt)].sort(); if (!tgt.length){ printLines(L0.concat(["0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded."])); return; }
  const rest={...A.pk}; tgt.forEach(n=>delete rest[n]); const left=Object.keys(rest).filter(n=>rest[n].auto && !aptNeeded({pk:rest}).has(n)).sort();
  const L=L0.slice(); if (left.length) L.push("The following packages were automatically installed and are no longer required:", ...aptWrap(left), "Use 'sudo apt autoremove' to remove them.");
  L.push("The following packages will be REMOVED:", ...aptWrap(tgt.map(n=>n+(purge?"*":""))), `0 upgraded, 0 newly installed, ${tgt.length} to remove and 0 not upgraded.`, `After this operation, ${aptSz(tgt.reduce((s,n)=>s+(A.pk[n].sz||0),0)*1024)} disk space will be freed.`, `(Reading database ... ${A.db||123482} files and directories currently installed.)`);
  tgt.forEach(n=>L.push(`Removing ${n} (${A.pk[n].v}) ...`)); if (purge) tgt.forEach(n=>L.push(`Purging configuration files for ${n} (${A.pk[n].v}) ...`));
  tgt.forEach(n=>delete A.pk[n]); A.db=Math.max(123482,(A.db||123482)-tgt.length*37); printLines(L); aptSync();
  if (!OM().inst && tgt.some(n=>/^srvadmin-/.test(n))) note("OMSA 명령어 도구를 지웠습니다. omreport 도 더 이상 없습니다.");
}
function aptAutoremove(){ const A=APT(), need=aptNeeded(A), left=Object.keys(A.pk).filter(n=>!need.has(n)).sort();
  if (!left.length){ printLines(["Reading package lists... Done","Building dependency tree... Done","Reading state information... Done","0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded."]); return; }
  const L=["Reading package lists... Done","Building dependency tree... Done","Reading state information... Done","The following packages will be REMOVED:",...aptWrap(left),`0 upgraded, 0 newly installed, ${left.length} to remove and 0 not upgraded.`,`After this operation, ${aptSz(left.reduce((s,n)=>s+(A.pk[n].sz||0),0)*1024)} disk space will be freed.`];
  left.forEach(n=>{ L.push(`Removing ${n} (${A.pk[n].v}) ...`); delete A.pk[n]; }); printLines(L); aptSync(); }
CMDS.apt=function(a, raw){
  const isGet=/^\s*(sudo\s+)?apt-get\b/.test(raw||""), args=a.filter(x=>!/^-/.test(x)), sub=(args[0]||"").toLowerCase(), pk=args.slice(1).map(x=>x.toLowerCase().replace(/^['"]|['"]$/g,"")), A=APT(), P=aptPool();
  const yes=a.some(x=>/^(-y|--yes|--assume-yes|-qy|-yq)$/.test(x));
  if (sub==="update"){ aptUpdate(isGet); return; }
  if (sub==="install" || sub==="reinstall"){
    if (!pk.length){ ERRF=true; tprint("E: 설치할 패키지 이름을 적어 주세요","terr"); return; }
    if (pk.some(p=>/\.deb$/.test(p))){ ERRF=true; tprint(`E: Unsupported file ${esc(pk.find(p=>/\.deb$/.test(p)))} given on commandline`,"terr"); omHint("(연습) .deb 파일 설치는 흉내 내지 않습니다. 저장소 방법(apt install …)을 쓰세요."); return; }
    if (pk.some(p=>/^srvadmin-/.test(p))){ omGenWarn(true); }
    const ok=aptInstall(pk, yes); if (!ok) return;
    if (pk.some(p=>/^srvadmin-/.test(p)) && OM().inst && !OM().svc) tprint(`<span class="tok">OMSA ${OMSA_VER} 명령어 도구 설치 완료.</span> 다음 단계: <span class="tlink" data-run="/opt/dell/srvadmin/sbin/srvadmin-services.sh start">/opt/dell/srvadmin/sbin/srvadmin-services.sh start</span>`);
    if (pk.includes("srvadmin-webserver")) note("웹 화면(포트 1311)은 sudo service dsm_om_connsvc start 로 켜고, 로그인할 계정을 /opt/dell/srvadmin/etc/omarolemap 에 넣은 뒤 https://서버IP:1311 로 접속합니다.");
    if (pk.includes("dcism") && typeof ismAfterInstall==="function") ismAfterInstall();
    return; }
  if (sub==="remove"||sub==="purge"){ if (!pk.length){ ERRF=true; tprint("E: 지울 패키지 이름을 적어 주세요","terr"); return; } aptRemove(pk, sub==="purge"||a.includes("--purge")); if (a.includes("--auto-remove")) aptAutoremove(); return; }
  if (sub==="autoremove"){ aptAutoremove(); return; }
  if (sub==="list"){ const inst=a.includes("--installed"), q=pk[0]?new RegExp("^"+pk[0].replace(/[.+^${}()|[\]\\]/g,"\\$&").replace(/\*/g,".*")+"$"):null;
    const names=inst?Object.keys(A.pk):Object.keys(P); const L=names.filter(n=>!q||q.test(n)).sort().map(n=>{ const x=A.pk[n], p=P[n];
      return x?`${n}/${x.dist},now ${x.v} ${x.arch} [installed${x.auto?",automatic":""}]`:`${n}/${p.dist||"noble"} ${p.v[0]} ${p.v[5]}`; });
    printLines(["Listing... Done"].concat(L)); if (inst && !L.length) note("(연습) 이 목록은 이 실습에서 설치한 패키지만 보여 줍니다."); return; }
  if (sub==="search"){ const q=(pk[0]||"").toLowerCase(); const L=Object.keys(P).filter(n=>P[n].src!=="u"||n.includes(q)).filter(n=>n.includes(q)||(P[n].v[6]||"").toLowerCase().includes(q)).sort().flatMap(n=>[`${n}/${P[n].dist||"noble"} ${P[n].v[0]} ${P[n].v[5]}${A.pk[n]?" [installed]":""}`,`  ${P[n].v[6]}`,""]);
    printLines(["Sorting... Done","Full Text Search... Done"].concat(L)); if (!L.length && /srvadmin|dcism/.test(q)) note("Dell 저장소를 추가하고 키 등록 → apt update 를 해야 검색됩니다."); return; }
  if (sub==="show"){ const n=pk[0], p=P[n]; if (!p){ ERRF=true; tprint(`N: Unable to locate package ${esc(n||"")}`,"terr"); tprint("E: No packages found","terr"); return; }
    printLines([`Package: ${n}`,`Version: ${p.v[0]}`,`Depends: ${p.v[3].map(d=>d+depVer(d)).join(", ")||"(없음)"}`,`Download-Size: ${aptSz(p.v[1])}`,`APT-Sources: ${p.src==="u"?"http://archive.ubuntu.com/ubuntu noble/"+p.v[4]:p.src+" "+p.dist+"/main"} amd64 Packages`,`Description: ${p.v[6]}`]); return; }
  if (sub==="policy"){ const n=pk[0]; if (!n){ printLines(["Package files:"," 100 /var/lib/dpkg/status"].concat(A.ok.map(u=>{ const r=repoOf(u); return ` 500 ${u} ${r.dist}/main amd64 Packages`; }))); return; }
    const p=P[n], x=A.pk[n]; printLines([`${n}:`,`  Installed: ${x?x.v:"(none)"}`,`  Candidate: ${p?p.v[0]:"(none)"}`]); return; }
  tprint("사용법: apt update · apt install <패키지> · apt list --installed · apt search <단어> · apt show <패키지> · apt remove <패키지> · apt autoremove","terr");
};
CMDS["apt-get"]=CMDS.apt;
CMDS.dpkg=function(a){
  const A=APT(), flag=a[0]||"";
  if (flag==="-l"||flag==="--list"){ const q=a[1]?new RegExp("^"+a[1].replace(/[.+^${}()|[\]\\]/g,"\\$&").replace(/\*/g,".*")+"$"):null, P=aptPool();
    const rows=Object.keys(A.pk).filter(n=>!q||q.test(n)).sort(), w=Math.max(14,...rows.map(n=>pkName(n,P).length)), vw=Math.max(12,...rows.map(n=>A.pk[n].v.length));
    printLines(["Desired=Unknown/Install/Remove/Purge/Hold","| Status=Not/Inst/Conf-files/Unpacked/halF-conf/Half-inst/trig-aWait/Trig-pend","|/ Err?=(none)/Reinst-required (Status,Err: uppercase=bad)",`||/ ${"Name".padEnd(w)} ${"Version".padEnd(vw)} Architecture Description`,`+++-${"=".repeat(w)}-${"=".repeat(vw)}-============-${"=".repeat(40)}`]
      .concat(rows.map(n=>`ii  ${pkName(n,P).padEnd(w)} ${A.pk[n].v.padEnd(vw)} ${(A.pk[n].arch||"amd64").padEnd(12)} ${((P[n]||{v:[]}).v[6]||"").slice(0,40)}`)));
    if (!rows.length) note("(연습) 이 목록은 이 실습에서 설치한 패키지만 보여 줍니다."); return; }
  if (flag==="-i"||flag==="--install"){ ERRF=true; tprint(`dpkg: error: cannot access archive '${esc(a[1]||"")}': No such file or directory`,"terr"); omHint("(연습) .deb 파일 설치는 흉내 내지 않습니다. 저장소에서 apt install 로 설치하거나, iSM 은 racadm exposeisminstallertohost 로 iDRAC 안의 설치 파일을 쓰세요."); return; }
  if (flag==="-L"&&a[1]){ if (!A.pk[a[1]]){ ERRF=true; tprint(`dpkg-query: package '${esc(a[1])}' is not installed`,"terr"); return; }
    if (a[1]==="dcism"){ printLines(["/usr/lib/systemd/system/dcismeng.service","/opt/dell/srvadmin/iSM/bin/Invoke-iDRACHardReset","/opt/dell/srvadmin/iSM/bin/Invoke-FullPowerCycle","/opt/dell/srvadmin/iSM/bin/Invoke-SupportAssistCollection","/opt/dell/srvadmin/iSM/bin/Enable-iDRACAccessHostRoute","/opt/dell/srvadmin/iSM/bin/dcismcfg","/opt/dell/srvadmin/iSM/sbin/dsm_ism_srvmgrd","… (일부만 표시)"]); return; }
    if (a[1]==="srvadmin-omacore"){ printLines(["/opt/dell/srvadmin/bin/omreport","/opt/dell/srvadmin/bin/omconfig","/opt/dell/srvadmin/bin/omhelp","… (일부만 표시)"]); return; }
    printLines(["(연습) 파일 목록은 dcism · srvadmin-omacore 만 보여 줍니다."]); return; }
  tprint("사용법: dpkg -l [패턴]   (설치된 패키지 목록. 예: dpkg -l | grep srvadmin)  ·  dpkg -L <패키지>","terr");
};
CMDS.dnf=CMDS.yum=function(){ ERRF=true; tprint("bash: dnf: command not found","terr");
  omHint("이 연습 서버는 Ubuntu 라 apt 를 씁니다. RHEL·Rocky 계열에서는 Dell 저장소 등록 스크립트(bootstrap.cgi)를 실행한 뒤 dnf install srvadmin-all 로 설치합니다."); };
/* /etc/apt/sources.list.d/linux.dell.com.sources.list 를 cat 으로 볼 수 있게 */
addSysFS=(orig=>function(root){ orig(root);
  const A=SIM.apt; if (!A||!A.src||!A.src.length) return; const etc=root.kids.find(k=>k.name==="etc"); if (!etc) return;
  const ap=addKid(etc, mkNode("apt","apt 설정")), sl=addKid(ap, mkNode("sources.list.d","추가 저장소 목록"));
  if (!sl.kids.some(k=>k.name==="linux.dell.com.sources.list")) mkTxt(sl,"linux.dell.com.sources.list",()=>(SIM.apt.src||[]).map(u=>{ const r=repoOf(u); return `deb ${u} ${r.dist} main`; }).join("\n"));
})(addSysFS);

/* ---- 4. 서비스 (srvadmin-services.sh 는 systemd 서버에서 systemctl start 를 차례로 부르기만 해서, 성공하면 아무것도 출력하지 않음) ---- */
const OM_SVCS=[["instsvcdrv","Systems Management Device Drivers","srvadmin-hapi"],["dsm_sa_eventmgrd","Systems Management Event Management","srvadmin-deng"],["dsm_sa_datamgrd","Systems Management Data Engine","srvadmin-deng"],["dsm_sa_snmpd","Systems Management SNMP Agent (연습 표기)","srvadmin-deng-snmp"],["dsm_om_connsvc","Server Administrator Web Server (연습 표기)","srvadmin-tomcat"]];
const omSvcOn = s => s==="dsm_om_connsvc" ? !!OM().web : !!OM().svc;
const omSvcHas = s => { const r=OM_SVCS.find(x=>x[0]===s); return !!(r && SIM.apt && SIM.apt.pk && SIM.apt.pk[r[2]]); };
function omSvcStatus(s){ const r=OM_SVCS.find(x=>x[0]===s), on=omSvcOn(s);
  return [`${on?'<span class="tok">●</span>':"○"} ${s}.service - ${esc(r[1])}`,`     Loaded: loaded (/usr/lib/systemd/system/${s}.service; enabled; preset: enabled)`,`     Active: ${on?'<span class="tok">active (running)</span> since '+esc(new Date(SIM.omsa.at||Date.now()).toString().slice(0,24)):"inactive (dead)"}`]; }
CMDS["srvadmin-services.sh"]=function(a){
  const o=OM(), sub=(a[0]||"").toLowerCase();
  if (!SIM.apt || !SIM.apt.pk || !SIM.apt.pk["srvadmin-omilcore"]){ ERRF=true; tprint("bash: srvadmin-services.sh: command not found","terr"); omHint(`먼저 OMSA 를 설치하세요 → apt install -y ${OMSA_CLI.join(" ")}`); return; }
  const have=OM_SVCS.map(x=>x[0]).filter(omSvcHas);
  if (sub==="start"||sub==="restart"){
    if (SRV && SRV.gen>=17){ ERRF=true; tprint("Unsupported Server... Server Administrator Services not started","terr"); omHint(`${esc(SRV.m)}(${SRV.gen}G)는 OMSA 지원 목록에 없어 서비스가 시작되지 않습니다. 14G~16G 모델로 바꾸려면 model r750 처럼 입력하세요.`); return; }
    o.svc=true; o.web=have.includes("dsm_om_connsvc"); o.at=Date.now(); simSave(); sysLog("(연습) systemd[1]: Started dsm_sa_datamgrd.service - Systems Management Data Engine.");
    note(`출력이 없으면 성공입니다. 이 스크립트는 ${have.join(" · ")} 서비스를 systemctl start 로 차례로 켭니다. 실제 장비에서는 하드웨어 정보를 모으는 데 1~2분 걸립니다. 상태는 srvadmin-services.sh status 로 봅니다.`); return; }
  if (sub==="stop"){ o.svc=false; o.web=false; simSave(); return; }
  if (sub==="status"){ have.slice().sort((x,y)=>["instsvcdrv","dsm_sa_datamgrd","dsm_sa_eventmgrd","dsm_sa_snmpd","dsm_om_connsvc"].indexOf(x)-["instsvcdrv","dsm_sa_datamgrd","dsm_sa_eventmgrd","dsm_sa_snmpd","dsm_om_connsvc"].indexOf(y)).forEach(s=>tprint(omSvcStatus(s).join("<br>"))); if (!o.svc) ERRF=true; return; }
  if (sub==="is-enabled"){ printLines(have.map(s=>`${s}: enabled`)); return; }
  if (sub==="enable"||sub==="disable") return;
  printLines(["Usage: srvadmin-services.sh {start|stop|status|restart|enable|disable|is-enabled|help}","Options:","start      : starts Server Administrator services","stop       : stops Server Administrator services","status     : display status of Server Administrator services","restart    : restart Server Administrator services","enable     : enable Server Administrator services in runlevels 2, 3 and 5","disable    : disable Server Administrator services in runlevels 2, 3 and 5","is-enabled : checks whether Server Administrator services is enabled or not","help       : displays this help text"]);
  if (sub && sub!=="help") ERRF=true;
};
OM_SVCS.forEach(([s,d])=>{ SVCS[s]=d; }); SVCS.dataeng="Systems Management Data Engine";
CMDS.systemctl=(orig=>function(a){ let svc=(a[1]||"").replace(/\.service$/,"").toLowerCase(); if (svc==="dataeng") svc="dsm_sa_datamgrd";
  if (OM_SVCS.some(([s])=>s===svc)){ const o=OM(), sub=(a[0]||"").toLowerCase();
    if (!omSvcHas(svc)){ ERRF=true; tprint(sub==="status"?`Unit ${esc(svc)}.service could not be found.`:`Failed to ${esc(sub)} ${esc(svc)}.service: Unit ${esc(svc)}.service not found.`,"terr"); return; }
    if (sub==="status"){ tprint(omSvcStatus(svc).join("<br>")); if (!omSvcOn(svc)) ERRF=true; return; }
    if (/^(start|restart)$/.test(sub)){ if (svc==="dsm_om_connsvc") o.web=true; else { o.svc=true; o.at=Date.now(); } simSave(); return; }
    if (sub==="stop"){ if (svc==="dsm_om_connsvc") o.web=false; else o.svc=false; simSave(); return; }
    if (/^(enable|disable|is-enabled|is-active)$/.test(sub)){ if (sub==="is-active") tprint(omSvcOn(svc)?"active":"inactive"); if (sub==="is-enabled") tprint("enabled"); return; } }
  return orig(a); })(CMDS.systemctl);
/* 설치 직후에는 /etc/profile.d/srvadmin-path.sh 가 아직 안 읽혀서 omreport 가 PATH 에 없음 → source 하거나 다시 로그인 */
CMDS.source=CMDS["."]=function(a){ const f=(a[0]||"");
  if (/srvadmin-path\.sh$/.test(f)){ if (!SIM.apt||!SIM.apt.pk||!SIM.apt.pk["srvadmin-omilcore"]){ ERRF=true; tprint(`bash: ${esc(f)}: No such file or directory`,"terr"); return; } OM().path=true; simSave(); note("이제 이 셸에서 omreport · omconfig 를 경로 없이 쓸 수 있습니다(PATH 에 /opt/dell/srvadmin/bin 추가)."); return; }
  if (/(\.bashrc|\.profile|\/etc\/profile)$/.test(f)){ if (OM().inst) OM().path=true; simSave(); return; }
  ERRF=true; tprint(`bash: ${esc(f||"source")}: ${f?"No such file or directory":"filename argument required"}`,"terr"); };

/* ---- 5. omreport ---- */
function omKV(rows, w){ w=w||Math.max(...rows.filter(r=>Array.isArray(r)).map(r=>r[0].length)); return rows.map(r=>Array.isArray(r)?`${r[0].padEnd(w)} : ${r[1]}`:r); }
let OM_FP=false;   // 전체 경로(/opt/dell/srvadmin/bin/omreport)로 불렀는지
exec1=(orig=>function(str){ const m=str.trim().match(/^(sudo\s+)?(\/opt\/dell\/srvadmin\/s?bin\/)(omreport|omconfig)\b/); if (!m) return orig(str); OM_FP=true; try{ return orig(str); } finally { OM_FP=false; } })(exec1);
function omReady(cmd){
  const o=OM();
  if (!o.inst){ ERRF=true; tprint(`${cmd}: command not found`,"terr"); omHint("omreport 는 OMSA(OpenManage Server Administrator)를 설치해야 생깁니다. learn 12 에서 설치부터 따라 해 보세요."); return false; }
  if (!o.path && !OM_FP){ ERRF=true; tprint(`${cmd}: command not found`,"terr"); omHint(`설치는 됐지만 이 셸의 PATH 에 /opt/dell/srvadmin/bin 이 아직 없습니다 → source /etc/profile.d/srvadmin-path.sh (또는 /opt/dell/srvadmin/bin/${cmd} 처럼 전체 경로, 또는 다시 로그인)`); return false; }
  if (!o.svc){ ERRF=true; tprint(`${cmd}: (연습) OMSA 서비스가 실행 중이 아니라 하드웨어 정보를 가져올 수 없습니다.`,"terr"); omHint("서비스를 먼저 켜세요 → sudo /opt/dell/srvadmin/sbin/srvadmin-services.sh start"); return false; }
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
  omreport:["omreport <system|chassis|storage|about> [항목]","OMSA(OpenManage Server Administrator)를 설치하면 생기는 명령. 서버 OS 안에서 하드웨어 상태를 봅니다. (OMSA 11.1 은 14G~16G 지원, 17G 미지원)","omreport chassis\nomreport chassis temps\nomreport storage pdisk controller=0\nomreport system esmlog"],
  omconfig:["omconfig chassis biossetup attribute=<이름> setting=<값>","OMSA 로 설정을 바꿉니다. BIOS 값은 다음 재부팅 때 적용됩니다.","omconfig chassis biossetup attribute=LogicalProc setting=Disabled"],
  apt:["apt update · apt install <패키지> · apt list --installed · apt search <단어> · apt show <패키지> · apt remove <패키지> · apt autoremove","Ubuntu 패키지 설치 도구. 이 연습 서버에서는 Dell 저장소(OMSA 11.1.0.0 · iSM)의 실제 패키지 목록·의존 관계로 설치를 흉내 냅니다.","apt update\napt install -y srvadmin-base srvadmin-server-cli srvadmin-storageservices\napt install -y dcism"],
  "add-apt-repository":["add-apt-repository \"deb <주소> <배포판> <구성요소>\"","apt 가 패키지를 찾을 저장소를 추가합니다.",`add-apt-repository "${OMSA_REPO}"`],
  wget:["wget <URL>","인터넷에서 파일을 받습니다. (연습: Dell 저장소 서명 키만 받을 수 있음)",OMSA_KEY1],
  "apt-key":["apt-key add <키파일> · apt-key list","apt 저장소 서명 키를 등록합니다(24.04 에서는 곧 없어질 방식이라 경고가 나옴).",OMSA_KEY2],
  source:["source <파일>  (또는 . <파일>)","파일에 적힌 셸 설정을 지금 셸에 바로 읽어 들입니다.","source /etc/profile.d/srvadmin-path.sh"],
  "srvadmin-services.sh":["/opt/dell/srvadmin/sbin/srvadmin-services.sh start|stop|restart|status","OMSA 서비스(instsvcdrv · dsm_sa_eventmgrd · dsm_sa_datamgrd …)를 systemctl 로 켜고 끕니다. 성공하면 아무것도 출력하지 않습니다. 설치 직후 한 번 start 해야 omreport 가 동작합니다.","/opt/dell/srvadmin/sbin/srvadmin-services.sh start"],
  omsa:["OMSA = OpenManage Server Administrator","서버 OS 에 설치하는 Dell 관리 에이전트. 설치: Dell 저장소 추가 → 서명 키 등록 → apt update → apt install srvadmin-base srvadmin-server-cli srvadmin-storageservices → srvadmin-services.sh start → source /etc/profile.d/srvadmin-path.sh. 11.1 은 Ubuntu 22.04 · 14G~16G 지원. Dell 은 2027년 지원 종료 예정이라 iDRAC + iSM 사용을 권장.","learn 12"],
});
CMDS.help=(orig=>function(a){ orig(a); if (a&&a[0]) return;
  tprint(`<span class="th">OMSA (서버 OS 에 설치하는 Dell 관리 도구)</span><table class="ttab">${[["echo 'deb …linux.dell.com…' | sudo tee -a …","Dell 저장소 추가"],["wget …0x1285491434D8786F.asc · apt-key add …","Dell 저장소 서명 키 등록"],["apt update · apt install srvadmin-base srvadmin-server-cli srvadmin-storageservices","OMSA 명령어 도구 설치"],["/opt/dell/srvadmin/sbin/srvadmin-services.sh start","OMSA 서비스 켜기"],["omreport chassis · omreport chassis temps","부품 상태 · 온도"],["omreport storage pdisk controller=0","디스크 상태"],["omreport system summary · esmlog","요약 · 하드웨어 로그"],["omconfig chassis biossetup attribute=… setting=…","BIOS 값 바꾸기 (재부팅 후 적용)"]].map(([x,y])=>`<tr><td><code>${esc(x)}</code></td><td>${y}</td></tr>`).join("")}</table>`);
})(CMDS.help);


/* ---- 7. 실습 레슨 12 (Dell 문서 순서 그대로: 저장소 → 키 → update → 설치 → 서비스 → PATH) ---- */
doReboot=(orig=>function(kind, quiet){ if (OM().inst){ OM().path=true; simSave(); } return orig(kind, quiet); })(doReboot);
LESSONS.push(
 {t:"OMSA 설치하고 omreport 로 하드웨어 점검", intro:"Dell 문서에 나온 순서 그대로 설치합니다. 중간에 실제 서버에서도 똑같이 나는 오류 두 가지(서명 키 없음 · srvadmin-all 의존성)를 일부러 겪고 해결합니다.", s:[
  {g:"omreport 를 쳐 보세요 — 아직 설치 전이라 없다고 나옵니다", c:"omreport", ok:x=>isCmd(x,"omreport")&&!OM().inst, tip:"omreport 는 리눅스 기본 명령이 아니라 OMSA 를 설치해야 생깁니다. OMSA 11.1 은 14G·15G·16G 서버를 지원하고, 17G 는 racadm·iSM 을 씁니다."},
  {g:"Dell OpenManage 저장소를 apt 목록에 추가하세요 (Dell 문서 방식)", c:OMSA_ADD, ok:x=>OM().repo, tip:"Ubuntu 기본 저장소에는 OMSA 가 없어서 Dell 저장소를 등록합니다. 11100 = OMSA 11.1.0.0, jammy = Ubuntu 22.04 용이라는 뜻입니다."},
  {g:"목록을 새로 받아 보세요 — 서명 키가 없다는 오류가 납니다", c:"sudo apt update", ok:x=>/^apt(-get)?$/.test(x.tk[0])&&x.tk.includes("update")&&OM().repo, tip:"NO_PUBKEY 1285491434D8786F = 이 저장소를 서명한 Dell 키가 서버에 없다는 뜻입니다. apt 는 서명을 확인할 수 없는 저장소를 쓰지 않습니다."},
  {g:"Dell 저장소 서명 키 파일을 받으세요", c:OMSA_KEY1, ok:x=>APT().kf||APT().key>0, tip:"wget 은 인터넷에서 파일을 받는 명령입니다. 지금 폴더에 0x1285491434D8786F.asc 파일이 생깁니다."},
  {g:"받은 키를 apt 에 등록하세요", c:OMSA_KEY2, ok:x=>APT().key>0, tip:"24.04 에서는 'apt-key is deprecated(곧 없어질 방식)' 경고가 나오지만 OK 가 나오면 등록된 것입니다. 요즘 방식은 gpg --dearmor 로 /etc/apt/trusted.gpg.d/ 에 넣는 것입니다."},
  {g:"다시 목록을 받으세요 — 이번에는 Dell 저장소까지 받아집니다", c:"sudo apt update", ok:x=>OM().upd, tip:"Get: … 11100/jammy … Packages 줄이 보이면 성공입니다. 끝의 W:(경고) 줄은 apt-key 로 넣은 키라서 나오는 안내이고 설치에는 지장이 없습니다."},
  {g:"OMSA 전체 묶음(srvadmin-all)을 설치해 보세요 — 의존성 오류가 납니다", c:"sudo apt install -y srvadmin-all", ok:x=>/^apt(-get)?$/.test(x.tk[0])&&x.tk.includes("srvadmin-all")&&OM().upd, tip:"srvadmin-all → srvadmin-standardagent → srvadmin-itunnelprovider → sfcb 로 이어지는데, sfcb 가 Ubuntu 22.04·24.04 저장소에 없어서 실제 서버에서도 이렇게 실패합니다. apt install srvadmin-standardagent 처럼 한 단계씩 내려가면 원인을 찾을 수 있습니다."},
  {g:"명령어 도구 묶음만 골라 설치하세요", c:`sudo apt install -y ${OMSA_CLI.join(" ")}`, ok:x=>OM().inst, tip:"srvadmin-base(핵심) + srvadmin-server-cli(omreport·omconfig) + srvadmin-storageservices(RAID·디스크) 만 설치합니다. 원격 관리용 묶음(standardagent)과 웹 화면(webserver)을 빼면 sfcb 가 필요 없습니다."},
  {g:"OMSA 서비스를 켜세요", c:"sudo /opt/dell/srvadmin/sbin/srvadmin-services.sh start", ok:x=>OM().svc, tip:"systemd 서버에서는 성공해도 아무것도 출력하지 않습니다. srvadmin-services.sh status 로 active (running) 을 확인할 수 있습니다."},
  {g:"omreport 가 바로 안 되는 이유 — PATH 를 다시 읽으세요", c:"source /etc/profile.d/srvadmin-path.sh", ok:x=>OM().path, tip:"OMSA 는 /opt/dell/srvadmin/bin 에 설치되고, 그 경로를 PATH 에 넣는 파일(/etc/profile.d/srvadmin-path.sh)은 다음 로그인 때 읽힙니다. 지금 셸에서 바로 쓰려면 source 로 읽거나, /opt/dell/srvadmin/bin/omreport 처럼 전체 경로로 부릅니다."},
  {g:"서버 요약 정보를 보세요", c:"omreport system summary", ok:x=>isCmd(x,"omreport")&&has(x,"system","summary")&&x.ok, tip:"모델·서비스태그·OS·iDRAC IP 를 한 번에 봅니다."},
  {g:"본체 부품별 상태를 한눈에 보세요", c:"omreport chassis", ok:x=>isCmd(x,"omreport")&&x.tk[1]==="chassis"&&!x.tk[2]&&x.ok, tip:"Ok 가 아닌 줄이 있으면 그 부품 이름으로 자세히 봅니다. 예) omreport chassis temps"},
  {g:"0번 컨트롤러의 물리 디스크 상태를 보세요", c:"omreport storage pdisk controller=0", ok:x=>isCmd(x,"omreport")&&x.tk.includes("pdisk")&&x.ok, tip:"pdisk 는 controller= 를 꼭 붙여야 합니다. 디스크 교체 전에 State·Status 를 확인합니다."},
  {g:"하드웨어 이벤트 로그를 보세요", c:"omreport system esmlog", ok:x=>isCmd(x,"omreport")&&x.tk.includes("esmlog")&&x.ok, tip:"수료! 저장소 → 키 → update → (의존성 오류 해결) → 설치 → 서비스 → PATH → omreport 까지 실제 서버와 같은 순서로 해 보셨습니다. 다음은 learn 14(omreport 심화), learn 17(iSM)."},
 ]}
);
