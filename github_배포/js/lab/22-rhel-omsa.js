/* ===================== 터미널 실습 10: RHEL 모드 · OMSA 오프라인 설치 (USB · setup.sh · 의존성) ===================== */
/* 신입 교육용: 인터넷이 막힌(폐쇄망) RHEL 9 최소 설치 서버에 USB 로 OMSA 를 설치하는 현장 흐름.
   근거: Dell OpenManage 설치 가이드(Linux) — srvadmin-install.sh 구성요소 메뉴(번호 선택 · c/i/r/q),
   RHEL 9 는 srvadmin-omilcore 에 chkconfig, RHEL 8 이상은 srvadmin-selinux 에 ipa-selinux 의존성 필요,
   원격 관리(srvadmin-itunnelprovider)는 libcmpiCppImpl0 · openwsman-server · sblim-sfcb 필요.
   메뉴 화면은 OMSA 9.x 설치 화면 기준(11.x 는 항목이 조금 다를 수 있음). 파일 이름의 XXXX 빌드 번호와 패키지 버전은 연습용. */
const OMR_V = "11.1.0.0-XXXX", OMR_TGZ = "OM-SrvAdmin-Dell-Web-LX-11.1.0.0-XXXX.RHEL9.x86_64_A00.tar.gz";
const ISRH = () => typeof SIM!=="undefined" && SIM && SIM.os==="rhel";
const RH = () => { const r = SIM.rh || (SIM.rh={usb:null, iso:null, repos:[], dep:{}, sel:[], fail:0, done:false}); r.repos=r.repos||[]; r.dep=r.dep||{}; r.sel=r.sel||[]; return r; };
const RH_OS = `NAME="Red Hat Enterprise Linux"\nVERSION="9.4 (Plow)"\nID="rhel"\nID_LIKE="fedora"\nVERSION_ID="9.4"\nPRETTY_NAME="Red Hat Enterprise Linux 9.4 (Plow)"\n# 연습용 가상 서버입니다 (최소 설치 · 인터넷 안 됨)`;
const RH_K = "5.14.0-427.13.1.el9_4.x86_64";

/* ---- 화면 글자 바꾸기 (Ubuntu → RHEL) ---- */
tprint=(orig=>function(h, cls){
  if (ISRH() && typeof h==="string") h=h.replace(/Ubuntu 24\.04\.1 LTS/g,"Red Hat Enterprise Linux 9.4 (Plow)").replace(/6\.8\.0-49-generic/g,RH_K).replace(/#49-Ubuntu SMP/g,"#1 SMP PREEMPT_DYNAMIC").replace(/UEFI: ubuntu/g,"UEFI: Red Hat Enterprise Linux");
  return orig(h, cls); })(tprint);

/* ---- 대화형 입력(설치 프로그램 질문) ---- */
var TTY=null;
function ttyAsk(k, ps, fn){ TTY={k, ps, fn}; if (typeof updPrompt==="function") updPrompt(); }
function ttyEnd(){ TTY=null; if (typeof updPrompt==="function") updPrompt(); }
runCmd=(orig=>function(line, echo=true){
  if (!TTY || /^\s*(learn|hint|skip|clear)\b/.test(line)) return orig(line, echo);
  const raw=String(line).trim(); tprint(esc(TTY.ps)+esc(raw),"tin");
  const out=term(), before=out.children.length; ERRF=false;
  try{ TTY.fn(raw); }catch(e){ console.error(e); ttyEnd(); }
  if (typeof updPrompt==="function") updPrompt();
  if (typeof labAfter==="function"){ const txt=[...out.children].slice(before).map(d=>d.textContent).join("\n"); labAfter(raw||"(Enter)", txt, !ERRF); }
  scrollEnd(); })(runCmd);
promptStr=(orig=>function(){
  if (TTY) return esc(TTY.ps);
  if (!ISRH() || (typeof SSH!=="undefined" && SSH)) return orig();
  const who=document.body.classList.contains("newbie")?"newbie":"engineer", p=nodePath(CWD), b=p==="/"?"~":baseOf(p);
  return `${SRV?`<span class="pm">[${esc(SRV.m)}]</span>`:""}[<span class="pu">${who}@dell-server</span> <span class="pp">${esc(b)}</span>]$ `; })(promptStr);

/* ---- OS 바꾸기 ---- */
CMDS.setos=function(a){
  const t=(a[0]||"").toLowerCase();
  if (!t){ tprint(`지금 연습 서버 OS: ${ISRH()?"Red Hat Enterprise Linux 9.4 (최소 설치 · 폐쇄망)":"Ubuntu 24.04.1 LTS"}`); note("바꾸려면 setos rhel 또는 setos ubuntu"); return; }
  if (!/^(rhel|ubuntu)$/.test(t)){ ERRF=true; tprint("사용법: setos rhel | setos ubuntu","terr"); return; }
  if ((t==="rhel")===ISRH()){ note(`이미 ${t==="rhel"?"RHEL":"Ubuntu"} 입니다.`); return; }
  SIM.os = t==="rhel" ? "rhel" : undefined; delete SIM.apt; delete SIM.omsa; delete SIM.ism; delete SIM.rh; ttyEnd(); simSave(); buildFS(); updPrompt();
  tprint(`<span class="tok">연습 서버를 ${t==="rhel"?"Red Hat Enterprise Linux 9.4 (최소 설치 · 인터넷 안 되는 폐쇄망)":"Ubuntu 24.04.1 LTS"} 로 바꿨습니다.</span>`);
  note(t==="rhel" ? "프롬프트가 [사용자@서버 폴더]$ 모양으로 바뀝니다(RHEL 기본). 패키지 도구는 apt 대신 dnf(yum) · rpm 입니다. OMSA·iSM 설치 상태는 새 서버라 초기화했습니다."
                  : "Ubuntu 로 돌아왔습니다. OMSA·iSM 설치 상태는 초기화했습니다."); };
if (typeof OFF_OK!=="undefined") OFF_OK.push("setos","theme");
if (typeof MAN==="object") MAN.theme=["theme light | theme dark","화면을 밝은 모드·어두운 모드로 바꿉니다. 오른쪽 위 ☾ 다크 · ☀ 라이트 버튼과 같습니다. 선택은 이 브라우저에 저장됩니다.","theme light\ntheme dark"];
CMDS.learn=(orig=>function(a){ orig(a); const n=+(a&&a[0]); if (ISRH() && n && n!==RH_LESSON+1 && LESSONS[n-1]) note("지금 연습 서버가 RHEL 모드입니다. 이 레슨은 Ubuntu 기준이라 막히면 setos ubuntu 로 돌아가세요."); })(CMDS.learn);

/* ---- 파일 트리: /etc/os-release, USB·ISO 내용 ---- */
isWritableDir=(orig=>function(p){ return orig(p) || (ISRH() && p==="/mnt"); })(isWritableDir);
addSysFS=(orig=>function(root){ orig(root);
  const osr=walkAbs("/etc/os-release", root); if (osr && !osr.rhw){ const t0=osr.text; osr.text=()=>ISRH()?RH_OS:t0(); osr.rhw=true; }
  const pv=walkAbs("/proc/version", root); if (pv && !pv.rhw){ const t0=pv.text; pv.text=()=>ISRH()?`Linux version ${RH_K} (mockbuild@x86-vm-07.build.eng.bos.redhat.com) #1 SMP PREEMPT_DYNAMIC`:t0(); pv.rhw=true; }
  // /mnt 는 다른 확장(iSM)이 나중에 만들어서, /mnt 아래 사용자 폴더·파일을 여기서 한 번 더 붙인다
  [...UFS.d].filter(d=>d.startsWith("/mnt/")).sort((a,b)=>a.split("/").length-b.split("/").length).forEach(d=>{ const par=walkAbs(parentOf(d), root); if(!par||par.file||par.kids.some(k=>k.name===baseOf(d))) return; const n=mkNode(baseOf(d), baseOf(d)); n.udir=true; n.parent=par; par.kids.push(n); });
  Object.keys(UFS.f).filter(f=>f.startsWith("/mnt/")).forEach(f=>{ const par=walkAbs(parentOf(f), root); if(!par||par.file||par.kids.some(k=>k.name===baseOf(f))) return; mkTxt(par, baseOf(f), ()=>UFS.f[f]||"", {ufile:true}); });
  if (!ISRH() || !SIM.rh) return; const R=RH();
  const u=R.usb && walkAbs(R.usb, root); if (u && !u.file && !u.kids.some(k=>k.name===OMR_TGZ)) mkTxt(u, OMR_TGZ, ()=>"(연습) OMSA 설치 파일(압축). tar -xzf 로 풉니다.", {tgz:"omsa"});
  const i=R.iso && walkAbs(R.iso, root);
  if (i && !i.file && !i.kids.some(k=>k.name==="BaseOS")){
    ["BaseOS","AppStream"].forEach(n=>{ const d=addKid(i, mkNode(n, n+" 저장소 (RHEL 설치 ISO 안의 패키지 모음)")); addKid(d, mkNode("Packages","rpm 파일들")); addKid(d, mkNode("repodata","저장소 목록(dnf 가 읽음)")); });
    addKid(i, mkNode("EFI","부팅 파일")); addKid(i, mkNode("images","설치 이미지"));
    mkTxt(i,"media.repo",()=>"[InstallMedia]\nname=Red Hat Enterprise Linux 9.4.0\nmediaid=None\nmetadata_expire=-1\ngpgcheck=0\ncost=500");
    mkTxt(i,"EULA",()=>"(연습) Red Hat 사용권 계약 전문"); mkTxt(i,"RPM-GPG-KEY-redhat-release",()=>"(연습) Red Hat 패키지 서명 키");
  } })(addSysFS);

/* ---- lsblk · mount · umount ---- */
CMDS.lsblk=(orig=>function(a){ if (!ISRH()) return orig(a); const R=RH();
  printLines(["NAME          MAJ:MIN RM   SIZE RO TYPE MOUNTPOINTS","sda             8:0    0 893.8G  0 disk","├─sda1          8:1    0   600M  0 part /boot/efi","├─sda2          8:2    0     1G  0 part /boot","└─sda3          8:3    0 892.2G  0 part",
    "  ├─rhel-root 253:0    0    70G  0 lvm  /","  ├─rhel-swap 253:1    0     4G  0 lvm  [SWAP]","  └─rhel-home 253:2    0 818.2G  0 lvm  /home",
    "sdb             8:16   1  28.7G  0 disk","└─sdb1          8:17   1  28.7G  0 part "+(R.usb||""),"sr0            11:0    1   9.8G  0 rom  "+(R.iso||"")]);
  note("sdb = 꽂은 USB 메모리(RM 1 = 빼는 장치), 실제 파일은 첫 번째 파티션 sdb1 에 있습니다. sr0 = iDRAC 가상 미디어로 연결한 RHEL 설치 ISO(TYPE rom). MOUNTPOINTS 가 비어 있으면 아직 연결(mount) 전입니다."); })(CMDS.lsblk);
CMDS.mount=(orig=>function(a){ if (!ISRH()) return orig(a); const R=RH();
  if (!a.length){ printLines(["/dev/mapper/rhel-root on / type xfs (rw,relatime,seclabel,attr2,inode64,noquota)","/dev/sda2 on /boot type xfs (rw,relatime,seclabel)","/dev/sda1 on /boot/efi type vfat (rw,relatime)"]
    .concat(R.usb?[`/dev/sdb1 on ${R.usb} type vfat (rw,relatime)`]:[], R.iso?[`/dev/sr0 on ${R.iso} type iso9660 (ro,relatime,nojoliet,check=relaxed,map=n,blocksize=2048)`]:[])); return; }
  const dev=a.find(x=>/^\/dev\//.test(x)), dir=a.filter(x=>!/^-/.test(x)).find(x=>x!==dev);
  if (!dev || !dir){ ERRF=true; printLines(["mount: bad usage","Try 'mount --help' for more information."]); note("모양: mount 장치 폴더 — 예) mount /dev/sdb1 /mnt/usb"); return; }
  const abs=normPath(dir), n=walkAbs(abs);
  if (!n || n.file){ ERRF=true; tprint(`mount: ${esc(dir)}: mount point does not exist.`,"terr"); omHint(`연결할 빈 폴더부터 만드세요 → mkdir ${esc(abs)}`); return; }
  if (dev==="/dev/sdb"){ ERRF=true; tprint(`mount: ${esc(dir)}: wrong fs type, bad option, bad superblock on /dev/sdb, missing codepage or helper program, or other error.`,"terr"); omHint("디스크 전체(sdb)가 아니라 파티션(sdb1)을 연결해야 합니다 → mount /dev/sdb1 "+esc(abs)); return; }
  const usb=dev==="/dev/sdb1", iso=/^\/dev\/(sr0|cdrom)$/.test(dev);
  if (!usb && !iso){ ERRF=true; tprint(`mount: ${esc(dir)}: special device ${esc(dev)} does not exist.`,"terr"); omHint("lsblk 로 장치 이름을 먼저 확인하세요 (USB = sdb1, ISO = sr0)."); return; }
  if ((usb&&R.usb)||(iso&&R.iso)){ ERRF=true; tprint(`mount: ${esc(dir)}: ${esc(dev)} already mounted on ${esc(usb?R.usb:R.iso)}.`,"terr"); return; }
  if (abs===R.usb||abs===R.iso){ ERRF=true; tprint(`mount: ${esc(dir)}: (연습) 이미 다른 장치가 연결된 폴더입니다.`,"terr"); return; }
  if (usb) R.usb=abs; else { R.iso=abs; tprint(`mount: ${esc(dir)}: WARNING: source write-protected, mounted read-only.`); }
  simSave(); buildFS();
  note(usb ? `아무것도 안 나오면 성공입니다. ls ${esc(abs)} 로 USB 안의 파일을 보세요.` : "ISO 는 읽기 전용이라 이 경고가 나오는 게 정상입니다(오류 아님)."); })(CMDS.mount);
CMDS.umount=(orig=>function(a){ if (!ISRH()) return orig(a); const R=RH(), t=a.find(x=>!/^-/.test(x))||"";
  const abs=/^\/dev\//.test(t)?t:normPath(t);
  if (abs===R.usb||t==="/dev/sdb1"){ if (CWD && nodePath(CWD).startsWith(R.usb)){ ERRF=true; tprint(`umount: ${esc(R.usb)}: target is busy.`,"terr"); omHint("지금 그 폴더 안에 있어서 뺄 수 없습니다. cd ~ 로 나온 뒤 다시 하세요."); return; } R.usb=null; }
  else if (abs===R.iso||/^\/dev\/(sr0|cdrom)$/.test(t)) R.iso=null;
  else { ERRF=true; tprint(`umount: ${esc(t||"?")}: not mounted.`,"terr"); return; }
  simSave(); buildFS(); })(CMDS.umount);

/* ---- tar ---- */
const OMR_TREE = {d:["docs","linux","linux/RPMS","linux/RPMS/supportRPMS","linux/supportscripts"],
  f:{"setup.sh":"#!/bin/bash\n# (연습) OMSA 설치 스크립트 — ./setup.sh 로 실행합니다.\n# 내부에서 linux/supportscripts/srvadmin-install.sh 를 부릅니다.",
     "license.txt":"(연습) Dell 소프트웨어 사용권 계약(EULA) 전문이 들어 있습니다.",
     "linux/supportscripts/srvadmin-install.sh":"#!/bin/bash\n# (연습) OMSA 설치 스크립트 — 구성요소를 번호로 골라 설치합니다.",
     "docs/readme.txt":"(연습) 지원 OS · 설치 방법 안내. 설치 전에 지원 OS 를 꼭 확인하세요."}};
const TGZ_TREE={omsa:OMR_TREE};
CMDS.tar=function(a){
  const fl=a.filter((x,i)=>(/^-[a-zA-Z]+$/.test(x)&&x!=="-C")||(i===0&&/^[a-zA-Z]+$/.test(x))).join("").replace(/-/g,""), ci=a.indexOf("-C"), C=ci>=0?a[ci+1]:null;
  const arc=a.find((x,i)=>i!==ci+1 && /\.(tar\.gz|tgz|tar)$/.test(x));
  if (!/[xtc]/.test(fl)){ ERRF=true; printLines(["tar: You must specify one of the '-Acdtrux', '--delete' or '--test-label' options","Try 'tar --help' or 'tar --usage' for more information."]); note("풀기: tar -xzf 파일.tar.gz [-C 풀 폴더]  (x 풀기 · z gzip · f 파일 · v 목록 보기)"); return; }
  if (!arc){ ERRF=true; tprint("tar: Refusing to read archive contents from terminal (missing -f option?)","terr"); tprint("tar: Error is not recoverable: exiting now","terr"); return; }
  const n=resolvePath(arc);
  if (!n || !n.file){ ERRF=true; tprint(`tar: ${esc(arc)}: Cannot open: No such file or directory`,"terr"); tprint("tar: Error is not recoverable: exiting now","terr"); omHint("파일 경로를 확인하세요. 긴 파일 이름은 앞 몇 글자만 치고 Tab 으로 채웁니다."); return; }
  const kind=(n.tgz===true?"omsa":n.tgz) || (String(textOf(n)).match(/^#tgz:(\w+)/)||[])[1], T=TGZ_TREE[kind];
  if (!T){ ERRF=true; tprint(`tar: ${esc(arc)}: (연습) 이 실습에서 풀 수 있는 압축 파일은 OMSA · PERCCLI 설치 파일뿐입니다.`,"terr"); return; }
  const dest=C?normPath(C):nodePath(CWD), dn=walkAbs(dest);
  if (!dn || dn.file){ ERRF=true; tprint(`tar: ${esc(C||dest)}: Cannot open: No such file or directory`,"terr"); tprint("tar: Error is not recoverable: exiting now","terr"); omHint(`풀 폴더가 없습니다. 먼저 mkdir ${esc(C||dest)}`); return; }
  if (!isWritableDir(dest)){ ERRF=true; tprint("tar: docs: Cannot mkdir: Permission denied","terr"); tprint("tar: Exiting with failure status due to previous errors","terr"); omHint("홈(~)이나 /tmp 아래에 폴더를 만들어 그 안에 푸세요. USB 안에 바로 풀지 않습니다."); return; }
  const J=p=>(dest==="/"?"":dest)+"/"+p;
  if (/t/.test(fl)){ printLines(T.d.map(d=>d+"/").concat(Object.keys(T.f))); return; }
  T.d.forEach(d=>{ if (!UFS.d.includes(J(d))) UFS.d.push(J(d)); }); Object.entries(T.f).forEach(([p,t])=>UFS.f[J(p)]=t); ufsSave(); buildFS();
  if (/v/.test(fl)) printLines(T.d.map(d=>d+"/").concat(Object.keys(T.f)).sort());
  else note(`아무것도 안 나오면 성공입니다. ls ${esc(C||".")} 로 풀린 파일을 보세요. (v 를 붙이면 푸는 파일 목록이 나옵니다)`); };

/* ---- setup.sh / srvadmin-install.sh ---- */
const OMR_COMP=["Server Instrumentation","Storage Management","Remote Access Core Component","Remote Access SA Plugin Component","Remote Enablement Interface","Server Administrator Web Server Interface","Server Administrator CLI Interface","Server Administrator SNMP Interface","Server Administrator Operating System Log Interface","All"];
const OMR_PK={1:["srvadmin-omilcore","srvadmin-selinux","srvadmin-base","srvadmin-hapi","srvadmin-deng","srvadmin-isvc","srvadmin-omcommon","srvadmin-xmlsup","srvadmin-smcommon","srvadmin-omacore"],
  2:["srvadmin-storelib","srvadmin-sysfsutils","srvadmin-storage","srvadmin-storageservices"],3:["srvadmin-argtable2","srvadmin-idracadm8"],4:["srvadmin-rac-components"],5:["srvadmin-itunnelprovider"],
  6:["srvadmin-jre","srvadmin-tomcat","srvadmin-webserver"],7:["srvadmin-server-cli","srvadmin-storage-cli"],8:["srvadmin-deng-snmp","srvadmin-isvc-snmp","srvadmin-server-snmp"],9:["srvadmin-oslog"]};
const OMR_NEED={2:[1],4:[1,3],5:[1],6:[1],7:[1],8:[1],9:[1]};
function omrMenu(){ const S=RH().sel;
  printLines(["","##############################################","","  Server Administrator Custom Install Utility","","##############################################","","  Components for Server Administrator Managed Node Software:",""]
    .concat(OMR_COMP.map((c,i)=>`    [${S.includes(i+1)||(i===9&&S.length===9)?"x":" "}] ${i+1}. ${c}`),["","  Enter the number to select a component from the above list.","  Enter c to copy selected components to destination folder.","  Enter i to install the selected components.","  Enter r to reset selection and start over.","  Enter q to quit.",""])); }
function omrSetup(){ const R=RH(); R.sel=[];
  if (R.done){ printLines(["","  All Server Administrator components are currently installed.",""]); note("이미 설치됐습니다. 지우려면 linux/supportscripts/srvadmin-uninstall.sh 를 씁니다(이 실습에서는 setos 로 서버를 바꾸면 초기화)."); return; }
  if (!ISRH()) note("(연습) 이 설치 파일은 RHEL 9 용입니다. Ubuntu 에서는 apt 로 설치합니다(learn 12).");
  printLines(["(연습) 여기에 Dell 소프트웨어 사용권 계약(EULA) 전문이 나옵니다.","       실제 화면은 한 쪽씩 넘어갑니다: Space = 다음 쪽, q = 끝으로.",""]);
  ttyAsk("lic","Do you agree to the above license terms? ('y' for yes | 'Enter' to exit): ", a=>{
    if (!/^y/i.test(a)){ ttyEnd(); note("동의하지 않으면 설치가 끝납니다. 다시 하려면 ./setup.sh"); return; }
    omrMenu(); note("번호 뜻: 1 서버 계측(센서·하드웨어 정보 — 필수 기반) · 2 스토리지 관리(RAID·디스크) · 3·4 iDRAC 연동(racadm) · 5 원격 관리(OME 같은 관리 서버용, 추가 패키지 많음) · 6 웹 화면(https://서버:1311) · 7 명령어 도구(omreport·omconfig) · 8 SNMP(모니터링 서버 연동) · 9 OS 로그 기록 · 10 전부. 현장 기본은 1 · 2 · 7 입니다. 한 번에 번호 하나씩 입력하세요.");
    ttyAsk("menu","  Enter : ", omrPick); }); }
function omrPick(a){ const R=RH(), S=R.sel, k=a.toLowerCase();
  if (/^\d+$/.test(k)){ const n=+k;
    if (n<1||n>10){ note("(연습) 1~10 사이 번호를 입력하세요."); return; }
    if (n===10){ R.sel=[1,2,3,4,5,6,7,8,9]; }
    else if (S.includes(n)){ if (Object.entries(OMR_NEED).some(([x,d])=>S.includes(+x)&&d.includes(n))){ omrMenu(); note(`${n} 번은 이미 고른 다른 항목이 필요로 해서 뺄 수 없습니다. 처음부터 다시 고르려면 r`); return; } R.sel=S.filter(x=>x!==n); }
    else { R.sel=[...new Set(S.concat([n],OMR_NEED[n]||[]))].sort((x,y)=>x-y); }
    simSave(); omrMenu(); if ((OMR_NEED[n]||[]).some(d=>!S.includes(d))&&n!==10) note(`${n} 번에 필요한 ${OMR_NEED[n].filter(d=>!S.includes(d)).join(", ")} 번이 자동으로 같이 선택됐습니다.`); return; }
  if (k==="r"){ R.sel=[]; simSave(); omrMenu(); return; }
  if (k==="q"){ ttyEnd(); return; }
  if (k==="c"){ note("(연습) c 는 고른 구성요소의 rpm 파일을 다른 폴더로 복사만 하는 기능입니다(다른 서버에 옮길 때). 이 실습에서는 생략합니다."); return; }
  if (k==="i"){ if (!S.length){ note("(연습) 먼저 번호로 설치할 구성요소를 고르세요."); return; } omrInstall(); return; }
  if (!k){ omrMenu(); return; }
  note("(연습) 번호(1~10) 또는 c · i · r · q 중 하나를 입력하세요."); }
function omrInstall(){ const R=RH(), S=R.sel.slice(), need=[];
  printLines(["","  Installing the selected packages.",""]);
  if (!R.dep.chkconfig) need.push(["chkconfig","srvadmin-omilcore"]);
  if (!R.dep["ipa-selinux"]) need.push(["ipa-selinux","srvadmin-selinux"]);
  if (S.includes(5)) need.push(["libcmpiCppImpl0","srvadmin-itunnelprovider"],["openwsman-server","srvadmin-itunnelprovider"],["sblim-sfcb","srvadmin-itunnelprovider"]);
  if (need.length){ ERRF=true; R.fail++; simSave(); ttyEnd();
    tprint("error: Failed dependencies:","terr"); printLines(need.map(([d,p])=>`\t${d} is needed by ${p}-${OMR_V}.el9.x86_64`));
    omHint(`설치가 멈췄습니다. 'A is needed by B' = B 를 설치하려면 A 가 먼저 있어야 한다는 뜻입니다. ${need.some(x=>/chkconfig|ipa/.test(x[0]))?"chkconfig · ipa-selinux 는 RHEL 설치 ISO 에 들어 있는 OS 패키지라 dnf 로 먼저 설치합니다(RHEL 9 최소 설치에서 자주 빠져 있음). ":""}${S.includes(5)?"5번(원격 관리)은 추가 패키지가 많이 필요합니다. 관리 서버에서 원격으로 볼 일이 없으면 빼고 설치하세요(신입 실습은 1·2·7). ":""}의존성을 채운 뒤 ./setup.sh 를 다시 실행합니다.`); return; }
  const pk=[...new Set(S.flatMap(n=>OMR_PK[n]||[]))];
  printLines(["Verifying...                          ################################# [100%]","Preparing...                          ################################# [100%]","Updating / installing..."]
    .concat(pk.map((p,i)=>`  ${String(i+1).padStart(2)}:${(p+"-"+OMR_V+".el9").padEnd(46)} ################################# [${String(Math.round((i+1)/pk.length*100)).padStart(3)}%]`)));
  const A=APT(); pk.forEach(n=>{ A.pk[n]={v:OMR_V, auto:false, d:[], sz:0, dist:"el9", arch:"x86_64"}; }); if (typeof aptSync==="function") aptSync();
  R.done=true; simSave();
  printLines(["","  After the install process completes, you may need to log out and then log in again to reset the PATH variable.",""]);
  ttyAsk("emf","Do you want to set the messaging preference to Enhanced Message format? Press ('y' for yes | 'Enter' to exit): ", a=>{
    R.emf=/^y/i.test(a); simSave(); note(R.emf?"경고 메시지를 새 형식(메시지 ID 포함 — iDRAC 과 같은 형식)으로 남깁니다. 보통 y.":"기존 형식으로 남깁니다.");
    ttyAsk("svc","Do you want the Server Administrator services to be started? Press ('y' for yes | 'Enter' to exit): ", b=>{ ttyEnd();
      if (/^y/i.test(b)) CMDS["srvadmin-services.sh"](["start"]); else note("나중에 /opt/dell/srvadmin/sbin/srvadmin-services.sh start 로 켭니다.");
      omHint("설치 끝. 안내문대로 PATH 가 아직 옛날 값이라 omreport 가 바로 안 될 수 있습니다 → 다시 로그인하거나 source /etc/profile.d/srvadmin-path.sh"); }); }); }
exec1=(orig=>function(str){
  const s=str.trim().replace(/^sudo\s+/,""), m=s.match(/^((?:sh|bash)\s+)?(\S*?(?:setup\.sh|srvadmin-install\.sh))\s*$/); if (!m) return orig(str);
  const p=m[2]; if (!m[1] && !p.includes("/")){ const n0=resolvePath(p); if (n0&&n0.file&&/\(연습\) OMSA/.test(textOf(n0))){ ERRF=true; tprint(`bash: ${esc(p)}: command not found`,"terr"); note("지금 폴더에 있는 스크립트는 ./setup.sh 처럼 앞에 ./ 를 붙여 실행합니다. 리눅스는 보안상 지금 폴더를 자동으로 찾지 않습니다."); return false; } return orig(str); }
  const n=resolvePath(p); if (!n || !n.file || !/\(연습\) OMSA/.test(textOf(n))) return orig(str);
  ERRF=false; omrSetup(); return !ERRF; })(exec1);

/* ---- dnf / yum / rpm / apt (RHEL 모드) ---- */
const RH_PKGS={chkconfig:["x86_64","BaseOS"],"ipa-selinux":["noarch","AppStream"],"net-tools":["x86_64","BaseOS"],"tar":["x86_64","BaseOS"],"pciutils":["x86_64","BaseOS"]};
const RH_HAVE=["tar","pciutils"];
const RH_SUB=["Updating Subscription Management repositories.","Unable to read consumer identity","","This system is not registered with an entitlement server. You can use subscription-manager to register.",""];
const rhRepoId = u => u.replace(/^file:\/\//,"").replace(/^\/+/,"").replace(/\/+$/,"").replace(/\//g,"_");
function rhDnf(a, name){ const R=RH(), y=a.includes("-y")||a.includes("--assumeyes"), w=a.filter(x=>!/^-/.test(x)), sub=(w[0]||"").toLowerCase();
  if (sub==="config-manager"){ const i=a.indexOf("--add-repo"), u=i>=0?a[i+1]:null;
    if (!u){ ERRF=true; tprint("(연습) 사용법: dnf config-manager --add-repo file:///mnt/iso/BaseOS","terr"); return; }
    printLines(RH_SUB.concat([`Adding repo from: ${u}`])); if (!R.repos.includes(u)) R.repos.push(u); simSave();
    note(`저장소 설정 파일이 /etc/yum.repos.d/${rhRepoId(u)}.repo 로 만들어졌습니다. RHEL ISO 에는 BaseOS · AppStream 두 저장소가 있어서 보통 둘 다 추가합니다.`); return; }
  if (sub==="repolist"){ printLines(R.repos.length?["repo id                          repo name"].concat(R.repos.map(u=>`${rhRepoId(u).padEnd(32)} created by dnf config-manager from ${u}`)):RH_SUB.concat(["No repositories available"])); return; }
  if (sub==="clean"){ printLines(RH_SUB.concat(["0 files removed"])); return; }
  if (!/^(install|localinstall)$/.test(sub)){ ERRF=true; tprint(`(연습) 이 실습의 ${name} 는 install · repolist · config-manager --add-repo · clean all 만 다룹니다.`,"terr"); return; }
  const want=w.slice(1); if (!want.length){ ERRF=true; printLines(RH_SUB.concat(["Error: Need to pass a list of pkgs to install"])); return; }
  if (!R.repos.length){ ERRF=true; printLines(RH_SUB.concat([`Error: There are no enabled repositories in "/etc/yum.repos.d", "/etc/yum/repos.d", "/etc/distro.repos.d".`]));
    omHint("폐쇄망이라 Red Hat 인터넷 저장소에 못 붙고, 등록된 저장소도 없습니다. 현장 해결법: iDRAC 가상 미디어로 RHEL 설치 ISO 를 연결 → mount /dev/sr0 /mnt/iso → dnf config-manager --add-repo file:///mnt/iso/BaseOS (AppStream 도) → 다시 dnf install"); return; }
  const good=[], bad=[];
  R.repos.forEach(u=>{ const p=u.replace(/^file:\/\//,"").replace(/\/+$/,""), m=R.iso && p.match(new RegExp("^"+R.iso.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"/(BaseOS|AppStream)$")); (m?good:bad).push([u,p,m&&m[1]]); });
  if (bad.length){ ERRF=true; const [u,p]=bad[0], id=rhRepoId(u);
    printLines([`Errors during downloading metadata for repository '${id}':`,`  - Curl error (37): Couldn't read a file:// file for file://${p}/repodata/repomd.xml [Couldn't open file ${p}/repodata/repomd.xml]`,`Error: Failed to download metadata for repo '${id}': Cannot download repomd.xml: Curl error (37): Couldn't read a file:// file for file://${p}/repodata/repomd.xml [Couldn't open file ${p}/repodata/repomd.xml]`]);
    omHint(R.iso?`저장소 주소 ${esc(u)} 에 repodata 가 없습니다. ls ${esc(R.iso)} 로 BaseOS · AppStream 위치를 확인하세요.`:"저장소가 가리키는 ISO 가 아직 연결(mount)되지 않았습니다 → mount /dev/sr0 /mnt/iso"); return; }
  const have=new Set(good.map(g=>g[2])), miss=want.filter(p=>!RH_PKGS[p]||!have.has(RH_PKGS[p][1]));
  const L=good.map(g=>`${("created by dnf config-manager from "+g[0]).slice(0,52).padEnd(52)}  98 MB/s | 2.6 MB     00:00`);
  if (miss.length){ ERRF=true; printLines(L.concat(miss.map(p=>`No match for argument: ${p}`),[`Error: Unable to find a match: ${miss.join(" ")}`]));
    omHint(miss.some(p=>RH_PKGS[p]&&!have.has(RH_PKGS[p][1])) ? `${esc(miss.join(", "))} 는 ${[...new Set(miss.map(p=>RH_PKGS[p]&&RH_PKGS[p][1]).filter(Boolean))].join(" · ")} 저장소에 있습니다. 그 저장소도 추가하세요 → dnf config-manager --add-repo file://${esc(R.iso||"/mnt/iso")}/AppStream` : "(연습) 이 실습 ISO 에는 일부 패키지만 들어 있습니다."); return; }
  const todo=want.filter(p=>!R.dep[p]&&!RH_HAVE.includes(p)), done=want.filter(p=>R.dep[p]||RH_HAVE.includes(p));
  const head=L.concat(done.map(p=>`Package ${p}-(ISO 버전).el9.${RH_PKGS[p][0]} is already installed.`));
  if (!todo.length){ printLines(head.concat(["Dependencies resolved.","Nothing to do.","Complete!"])); return; }
  printLines(head.concat(["Dependencies resolved.","================================================================================"," Package            Arch       Version            Repository                Size","================================================================================","Installing:"],
    todo.map(p=>` ${p.padEnd(18)} ${RH_PKGS[p][0].padEnd(10)} (ISO 버전)         ${rhRepoId(good.find(g=>g[2]===RH_PKGS[p][1])[0]).padEnd(24)} 0.1 M`),["","Transaction Summary","================================================================================",`Install  ${todo.length} Package${todo.length>1?"s":""}`,""]));
  const fin=()=>{ printLines(["Downloading Packages:","Running transaction check","Transaction check succeeded.","Running transaction test","Transaction test succeeded.","Running transaction"].concat(todo.map((p,i)=>`  Installing       : ${p.padEnd(40)} ${i+1}/${todo.length}`),["","Installed:","  "+todo.join("  "),"","Complete!"]));
    todo.forEach(p=>R.dep[p]=1); simSave(); note("Complete! = 설치 성공."+(R.dep.chkconfig&&R.dep["ipa-selinux"]&&!R.done?" 이제 OMSA 설치(./setup.sh)를 다시 실행합니다.":"")); };
  if (y) fin(); else ttyAsk("dnfok","Is this ok [y/N]: ", b=>{ ttyEnd(); if (/^y/i.test(b)) fin(); else { ERRF=true; tprint("Operation aborted.","terr"); } });
}
CMDS.dnf=(orig=>function(a,raw){ if (!ISRH()) return orig(a,raw); rhDnf(a,"dnf"); })(CMDS.dnf);
CMDS.yum=(orig=>function(a,raw){ if (!ISRH()) return orig(a,raw); rhDnf(a,"yum"); })(CMDS.yum);
CMDS.rpm=function(a){
  if (!ISRH()){ ERRF=true; tprint("bash: rpm: command not found","terr"); note("Ubuntu 는 rpm 대신 dpkg · apt 를 씁니다. RHEL 실습은 setos rhel"); return; }
  const R=RH(), f=a.filter(x=>/^-/.test(x)).join(""), w=a.filter(x=>!/^-/.test(x));
  const inst=()=>["bash-5.1.8-9.el9.x86_64","kernel-"+RH_K,"tar-(ISO 버전).el9.x86_64","pciutils-(ISO 버전).el9.x86_64"].concat(Object.keys(R.dep).map(p=>`${p}-(ISO 버전).el9.${(RH_PKGS[p]||["x86_64"])[0]}`), Object.keys(APT().pk).filter(n=>/^srvadmin-/.test(n)).map(n=>`${n}-${OMR_V}.el9.x86_64`));
  if (/q/.test(f) && /a/.test(f)){ printLines(inst()); return; }
  if (/q/.test(f)){ if (!w.length){ ERRF=true; tprint("rpm: no arguments given for query","terr"); return; } w.forEach(p=>{ const h=inst().find(x=>x.startsWith(p+"-")); if (h) tprint(esc(h)); else { ERRF=true; tprint(`package ${esc(p)} is not installed`,"terr"); } }); return; }
  if (/[iU]/.test(f)){ ERRF=true; tprint("(연습) rpm -ivh 는 의존성을 스스로 찾아 주지 않습니다. OS 패키지는 dnf install, OMSA 는 ./setup.sh 로 설치하세요.","terr"); return; }
  ERRF=true; tprint("(연습) 이 실습의 rpm 은 -qa (전체 목록) · -q 이름 (설치 여부) 만 다룹니다. 예) rpm -qa | grep srvadmin","terr"); };
["apt","apt-get","add-apt-repository","dpkg"].forEach(c=>{ if (!CMDS[c]) return; CMDS[c]=(orig=>function(a,raw){ if (!ISRH()) return orig(a,raw); ERRF=true; tprint(`bash: ${c}: command not found`,"terr"); note("RHEL 계열은 apt 대신 dnf(yum) · rpm 을 씁니다. Ubuntu 로 돌아가려면 setos ubuntu"); })(CMDS[c]); });
if (typeof MAN==="object") Object.assign(MAN,{
  setos:["setos [rhel|ubuntu]","연습 서버 OS 를 바꿉니다. rhel = Red Hat Enterprise Linux 9.4 최소 설치 · 폐쇄망(USB 로 OMSA 설치 실습), ubuntu = 기본. 바꾸면 OMSA·iSM 설치 상태는 초기화됩니다.","setos\nsetos rhel\nsetos ubuntu"],
  tar:["tar -xzf <파일.tar.gz> [-C <풀 폴더>]  ·  tar -tzf <파일> (목록만)","압축 파일을 풉니다. x 풀기 · z gzip 압축 · f 파일 지정 · v 푸는 목록 보기 · t 풀지 않고 목록만 · -C 풀 위치.","tar -xzf /mnt/usb/"+OMR_TGZ+" -C omsa"],
  mount:["mount <장치> <폴더>  ·  mount (목록)  ·  umount <폴더>","USB·ISO 같은 장치를 폴더에 연결합니다. 장치 이름은 lsblk 로 확인(USB 는 보통 sdb1, ISO 는 sr0). 연결할 빈 폴더가 먼저 있어야 합니다.","lsblk\nmkdir /mnt/usb\nmount /dev/sdb1 /mnt/usb\numount /mnt/usb"],
  dnf:["dnf install [-y] <패키지>  ·  dnf repolist  ·  dnf config-manager --add-repo <주소>","RHEL 계열 패키지 설치 도구(yum 도 같음). 필요한 패키지를 저장소에서 찾아 의존성까지 함께 설치합니다. 폐쇄망에서는 RHEL 설치 ISO 를 저장소로 씁니다.","dnf config-manager --add-repo file:///mnt/iso/BaseOS\ndnf install -y chkconfig"],
  rpm:["rpm -qa  ·  rpm -q <패키지>","RHEL 계열 패키지 데이터베이스 조회. 설치 여부 확인에 씁니다.","rpm -qa | grep srvadmin\nrpm -q chkconfig"]});

/* ---- 레슨 22 (신입 교육용) ---- */
const RH_LESSON = LESSONS.length;
const rhSel = n => TTY && TTY.k==="menu" && RH().sel.includes(n);
LESSONS.push(
 {t:"OMSA 오프라인 설치 (RHEL · USB · 의존성 해결)", intro:"현장 상황: 인터넷이 막힌(폐쇄망) RHEL 9 최소 설치 서버에, 사무실에서 받아 온 OMSA 설치 파일을 USB 로 옮겨 설치합니다. 중간에 의존성 오류가 일부러 나고, RHEL 설치 ISO 로 해결하는 것까지 해 봅니다. 화면의 XXXX 빌드 번호·패키지 버전은 연습용입니다.", s:[
  {g:"OMSA 를 지원하는 서버(16G)로 바꾸세요", c:"model r750", ok:x=>SRV&&SRV.gen<17, tip:"OMSA 11 은 14G~16G 서버용입니다. 17G 는 OMSA 대신 iDRAC + iSM 을 씁니다. 설치 전에 '이 서버가 지원 대상인가'부터 확인하는 습관."},
  {g:"연습 서버 OS 를 RHEL 로 바꾸세요", c:"setos rhel", ok:x=>ISRH(), tip:"프롬프트가 [사용자@서버 폴더]$ 로 바뀝니다. RHEL 계열 기본 모양입니다."},
  {g:"OS 종류와 버전을 확인하세요", c:"cat /etc/os-release", ok:x=>isCmd(x,"cat")&&/Red Hat/.test(x.out), tip:"설치 파일은 OS 버전에 맞춰 받아야 합니다(RHEL8 용 · RHEL9 용이 따로 있음). 받기 전에 꼭 확인합니다."},
  {g:"USB 를 꽂았습니다. 장치 이름을 확인하세요", c:"lsblk", ok:x=>isCmd(x,"lsblk")&&/sdb1/.test(x.out), tip:"RM 1 = 빼는 장치(USB). 디스크(sdb)가 아니라 그 안의 파티션(sdb1)을 연결합니다."},
  {g:"USB 를 연결할 빈 폴더를 만드세요", c:"mkdir /mnt/usb", ok:x=>UFS.d.includes("/mnt/usb"), tip:"리눅스는 장치를 '폴더에 연결'해서 씁니다. 연결할 자리(마운트 포인트)가 먼저 있어야 합니다."},
  {g:"USB 를 그 폴더에 연결하세요", c:"mount /dev/sdb1 /mnt/usb", ok:x=>!!RH().usb, tip:"아무것도 안 나오면 성공입니다. 리눅스 명령은 성공하면 조용한 경우가 많습니다."},
  {g:"USB 안의 파일을 보세요", c:"ls /mnt/usb", ok:x=>isCmd(x,"ls")&&/OM-SrvAdmin/.test(x.out), tip:"OM-SrvAdmin-Dell-Web-LX-버전.RHEL9.x86_64_A00.tar.gz — 이름에 OS(RHEL9)가 들어 있습니다."},
  {g:"설치 파일을 풀 폴더를 홈에 만드세요", c:"mkdir omsa", ok:x=>UFS.d.some(d=>/\/omsa$/.test(d)), tip:"USB 안에서 바로 풀지 않고 서버 디스크에 풀어서 설치합니다(USB 를 빼도 남도록)."},
  {g:"압축을 그 폴더에 푸세요 (파일 이름은 OM 까지 치고 Tab)", c:`tar -xzf /mnt/usb/${OMR_TGZ} -C omsa`, ok:x=>Object.keys(UFS.f).some(f=>/\/omsa\/setup\.sh$/.test(f)), tip:"x 풀기 · z gzip · f 파일 · -C 풀 위치. 긴 파일 이름은 직접 치지 말고 Tab 으로 채웁니다."},
  {g:"그 폴더로 들어가세요", c:"cd omsa", ok:x=>/\/omsa$/.test(x.cwd), tip:"설치 스크립트는 자기 폴더 기준으로 파일을 찾기 때문에 그 폴더 안에서 실행합니다."},
  {g:"풀린 파일을 보세요", c:"ls", ok:x=>isCmd(x,"ls")&&/setup\.sh/.test(x.out), tip:"setup.sh = 설치 시작 파일, linux/ = rpm 패키지들, docs/ = 설명서."},
  {g:"설치를 시작하세요", c:"./setup.sh", ok:x=>TTY&&TTY.k==="lic", tip:"앞의 ./ 는 '지금 폴더에 있는 이 파일' 이라는 뜻입니다. 빼면 command not found 가 납니다."},
  {g:"사용권 계약에 동의하세요", c:"y", ok:x=>TTY&&TTY.k==="menu", tip:"Enter 만 누르면 설치가 끝나 버립니다."},
  {g:"1번 Server Instrumentation(기반)을 고르세요", c:"1", ok:x=>rhSel(1), tip:"하드웨어 센서·상태를 읽는 핵심입니다. 다른 항목 대부분이 이것을 필요로 합니다."},
  {g:"2번 Storage Management(RAID·디스크)를 고르세요", c:"2", ok:x=>rhSel(2), tip:"omreport storage 로 RAID·디스크 상태를 보려면 필요합니다."},
  {g:"7번 CLI Interface(명령어 도구)를 고르세요", c:"7", ok:x=>rhSel(7), tip:"omreport · omconfig 명령이 여기 들어 있습니다. 현장 기본 조합 = 1 · 2 · 7."},
  {g:"설치하세요 — 의존성 오류가 납니다", c:"i", ok:x=>RH().fail>0&&!TTY, tip:"'chkconfig is needed by srvadmin-omilcore' = OMSA 를 깔려면 OS 패키지 chkconfig 가 먼저 있어야 한다는 뜻. RHEL 9 최소 설치에서 자주 만납니다."},
  {g:"빠진 OS 패키지를 dnf 로 설치해 보세요 — 저장소가 없다고 나옵니다", c:"dnf install -y chkconfig ipa-selinux", ok:x=>/^(dnf|yum)$/.test(x.tk[0])&&/no enabled repositories/.test(x.out), tip:"폐쇄망이라 Red Hat 인터넷 저장소에 못 붙습니다. 이럴 때는 RHEL 설치 ISO 안의 패키지를 저장소로 씁니다."},
  {g:"iDRAC 가상 미디어로 RHEL ISO 를 연결해 두었습니다. 연결할 폴더를 만드세요", c:"mkdir /mnt/iso", ok:x=>UFS.d.includes("/mnt/iso"), tip:"ISO 는 iDRAC 웹 → 가상 콘솔 → Virtual Media 에서 연결합니다. 서버에는 CD(sr0)처럼 보입니다."},
  {g:"ISO 를 연결하세요", c:"mount /dev/sr0 /mnt/iso", ok:x=>!!RH().iso, tip:"WARNING: mounted read-only 는 오류가 아닙니다. ISO 는 원래 읽기 전용입니다."},
  {g:"ISO 안을 보세요", c:"ls /mnt/iso", ok:x=>isCmd(x,"ls")&&/BaseOS/.test(x.out), tip:"BaseOS(기본 OS 패키지) · AppStream(추가 프로그램) 두 저장소가 들어 있습니다."},
  {g:"BaseOS 를 저장소로 추가하세요", c:"dnf config-manager --add-repo file:///mnt/iso/BaseOS", ok:x=>RH().repos.some(u=>/BaseOS\/?$/.test(u)), tip:"file:// 은 '인터넷 주소 대신 이 서버의 폴더' 라는 뜻입니다. 슬래시가 세 개(file:/// )인 것에 주의."},
  {g:"AppStream 도 추가하세요", c:"dnf config-manager --add-repo file:///mnt/iso/AppStream", ok:x=>RH().repos.some(u=>/AppStream\/?$/.test(u)), tip:"ipa-selinux 는 AppStream 쪽에 있습니다. 하나만 추가하면 'No match for argument' 가 납니다."},
  {g:"이제 빠진 패키지를 설치하세요", c:"dnf install -y chkconfig ipa-selinux", ok:x=>RH().dep.chkconfig&&RH().dep["ipa-selinux"], tip:"Complete! 가 나오면 성공입니다. -y 를 빼면 'Is this ok [y/N]' 에 y 를 직접 입력합니다."},
  {g:"OMSA 설치를 다시 시작하세요", c:"./setup.sh", ok:x=>TTY&&TTY.k==="lic", tip:"의존성 오류가 나면 아무것도 설치되지 않은 상태라 처음부터 다시 합니다."},
  {g:"동의하세요", c:"y", ok:x=>TTY&&TTY.k==="menu", tip:"매번 묻습니다."},
  {g:"1번을 고르세요", c:"1", ok:x=>rhSel(1), tip:"Server Instrumentation"},
  {g:"2번을 고르세요", c:"2", ok:x=>rhSel(2), tip:"Storage Management"},
  {g:"7번을 고르세요", c:"7", ok:x=>rhSel(7), tip:"CLI Interface. 웹 화면도 필요하면 6 을 더 고릅니다(포트 1311)."},
  {g:"설치하세요", c:"i", ok:x=>TTY&&TTY.k==="emf", tip:"rpm 패키지가 하나씩 설치됩니다. 이번엔 오류 없이 끝까지 갑니다."},
  {g:"경고 메시지 형식은 새 형식(Enhanced)으로 하세요", c:"y", ok:x=>TTY&&TTY.k==="svc", tip:"Enhanced = iDRAC 과 같은 메시지 ID 형식. 로그를 iDRAC 과 맞춰 보기 쉽습니다."},
  {g:"서비스를 바로 시작하세요", c:"y", ok:x=>OM().svc, tip:"instsvcdrv(드라이버) · dsm_sa_datamgrd(데이터 엔진)가 켜져야 omreport 가 값을 읽습니다."},
  {g:"omreport 를 쳐 보세요 — 아직 없다고 나옵니다", c:"omreport chassis", ok:x=>isCmd(x,"omreport")&&!x.ok&&!OM().path, tip:"설치 안내문대로 PATH(명령 찾는 경로)가 아직 옛날 값입니다. 설치 실패가 아닙니다."},
  {g:"PATH 를 새로 읽으세요", c:"source /etc/profile.d/srvadmin-path.sh", ok:x=>OM().path, tip:"다시 로그인해도 같습니다. 다음 접속부터는 자동으로 읽힙니다."},
  {g:"하드웨어 상태를 확인하세요", c:"omreport chassis", ok:x=>isCmd(x,"omreport")&&x.ok, tip:"수료! USB 연결 → 압축 풀기 → setup.sh(번호 선택) → 의존성 오류 → ISO 로 해결 → 재설치 → 서비스 → PATH 까지 현장 순서 그대로입니다. 끝나면 umount /mnt/usb 로 USB 를 안전하게 빼고, Ubuntu 로 돌아가려면 setos ubuntu."},
 ]});
