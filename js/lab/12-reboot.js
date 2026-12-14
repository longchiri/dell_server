/* ---- 6. 재부팅 · 전원 끄기 연출 ---- */
var REBOOTING=false, REBOOT_SKIP=null, LAST_SUC=null;
function applyJobs(){ const done=[]; SIM.jobs.forEach(j=>{ if (j.status==="Completed") return;
  if (j.kind==="bios"){ j.status="Completed"; j.pct=100; j.msg="PR19: Job completed successfully."; j.start=j.start||nowStr(); j.end=nowStr();
    Object.entries(j.changes).forEach(([k,v])=>{ SIM.set[k]=v; delete SIM.pend[k]; }); lcAdd("-","Configuration","Informational",`(연습) ${j.id} BIOS 설정 작업 완료: ${Object.keys(j.changes).map(k=>k.split(".").pop()).join(", ")}`); done.push(j); }
  else if (j.kind==="reboot"){ j.status="Completed"; j.pct=100; j.msg="Reboot is complete."; j.start=j.start||nowStr(); j.end=nowStr(); } }); simSave(); return done; }
function playLines(L, finish){
  const out=term(); let i=0, fin=false, timer=null;
  document.body.classList.add("rebooting");
  const end=()=>{ if (fin) return; fin=true; clearTimeout(timer); document.removeEventListener("keydown", skip, true); REBOOT_SKIP=null; document.body.classList.remove("rebooting");
    for (; i<L.length; i++) if (L[i][2]) L[i][2](); finish(); };
  const skip=e=>{ if (e.target && e.target.id==="termIn" || e.key===" "||e.key==="Escape"||e.key==="Enter"){ e.preventDefault(); end(); } };
  REBOOT_SKIP=end; document.addEventListener("keydown", skip, true);
  const tick=()=>{ if (fin) return; if (i>=L.length){ end(); return; } const [h,dl,fn]=L[i++];
    if (h==="__CLEAR__") out.innerHTML=""; else if (h!=null) tprint(h,"tboot"); if (fn) fn(); scrollEnd(); timer=setTimeout(tick, (L[i]&&L[i][1])||120); };
  timer=setTimeout(tick, (L[0]&&L[0][1])||0);
}
const OKL=t=>`[<span class="tok">  OK  </span>] ${t}`;
function postLines(L){ const m=MODEL();
  L.push([`<span class="th">Dell PowerEdge ${esc(m)}</span>`,0],[`<span class="tdim">BIOS Version: ${esc((typeof TSR!=="undefined"&&TSR&&typeof sysv==="function"&&sysv("BIOSVersionString"))||"x.x.x")}   iDRAC IP: ${esc(IDRAC_IP())}   Service Tag: ${esc(SVCTAG())}</span>`,180],
    ["Initializing memory ... done",450],["Initializing iDRAC ... done",350],[`<span class="tdim">F2 = System Setup   F10 = Lifecycle Controller   F11 = Boot Manager   F12 = PXE Boot</span>`,400]); }
function doReboot(kind, quiet){
  if (REBOOTING) return; REBOOTING=true;
  const inp=document.getElementById("termIn"); if (inp){ inp.value=""; }
  const t0=Date.now(), jobs=SIM.jobs.filter(j=>j.kind==="bios"&&j.status!=="Completed"), before={...SIM.set};
  const pendN=Object.keys(SIM.pend).filter(k=>!jobs.some(j=>k in j.changes)).length;
  const L=[]; SIM.power="ON";
  if (kind==="reboot"){ L.push([`<span class="twarn">Broadcast message from engineer@dell-server (pts/0):</span>`,0],["The system is going down for reboot NOW!",250]);
    ["Stopped target multi-user.target.","Stopping ssh.service - OpenSSH server daemon...","Stopped chrony.service - chrony, an NTP client/server.","Unmounted /boot/efi.","Reached target reboot.target - System Reboot."].forEach(t=>L.push([OKL(t),160])); L.push(["reboot: Restarting system",350]); }
  else if (kind==="hard") L.push([`<span class="twarn">(전원 리셋 — OS 정상 종료 없이 바로 재시작)</span>`,0]);
  else if (kind==="job") L.push([`<span class="twarn">iDRAC: 재부팅 작업(RID) 실행 — 서버 전원을 껐다 켭니다</span>`,0],["reboot: Restarting system",500]);
  L.push(["__CLEAR__",600]);
  postLines(L);
  if (jobs.length){
    L.push([`<span class="twarn">Lifecycle Controller: 예약된 작업 ${jobs.length}개를 실행합니다</span>`,500],["Collecting System Inventory ...",500]);
    jobs.forEach(j=>{ L.push([`Applying ${esc(j.name)} (${esc(j.id)})`,350]); [20,55,85,100].forEach(p=>L.push([`  [${"#".repeat(p/5).padEnd(20,".")}] ${p}%`,380]));
      Object.entries(j.changes).forEach(([k,v])=>L.push([`<span class="tkv">  ${esc(k.split(".").pop())} → ${esc(v)}</span>`,120])); });
    L.push([OKL("설정 적용 완료 — 바뀐 설정으로 부팅하려고 한 번 더 재시작합니다"),400,()=>applyJobs()],["__CLEAR__",700]); postLines(L); }
  if (pendN) L.push([`<span class="twarn"># 대기(Pending) 값 ${pendN}개가 있지만 작업(job)이 없어 이번 부팅에 적용되지 않았습니다 → racadm jobqueue create BIOS.Setup.1-1</span>`,300]);
  L.push(["Booting from RAID.Integrated.1-1 (UEFI: ubuntu) ...",450],["Loading Linux 6.8.0-49-generic ...",350]);
  ["Started systemd-journald.service - Journal Service.","Reached target local-fs.target - Local File Systems.","Started NetworkManager.service - Network Manager.","Started chrony.service - chrony, an NTP client/server.","Started ssh.service - OpenSSH server daemon.","Reached target multi-user.target - Multi-User System."].forEach(x=>L.push([OKL(x),130]));
  L.push(["",250],[`Ubuntu 24.04.1 LTS dell-server tty1 <span class="tdim">(연습용 가상 서버)</span>`,0],[`dell-server login: engineer <span class="tdim">(자동 로그인)</span>`,450],[`Last login: ${new Date().toString().slice(0,24)} from 192.168.0.10`,200]);
  playLines(L, ()=>{
    applyJobs(); SIM.power="ON"; SIM.bootAt=Date.now(); sysLog("kernel: Linux version 6.8.0-49-generic (재부팅)"); if (jobs.length) sysLog(`(연습) BIOS 작업 ${jobs.map(j=>j.id).join(", ")} 적용 후 부팅`); simSave();
    const changed=Object.keys(SIM.set).filter(k=>SIM.set[k]!==before[k]);
    if (!/Last login/.test(term().textContent)) tprint(`<span class="tdim">… (재부팅 화면을 건너뛰었습니다)</span>`);
    tprint(`<div class="tsuc">재부팅 완료 — ${changed.length?`바뀐 BIOS 값 ${changed.length}개가 적용되었습니다: ${changed.map(k=>`<b>${esc(k.split(".").pop())}=${esc(SIM.set[k])}</b>`).join(", ")}`:"적용된 BIOS 변경은 없습니다."}</div>`);
    if (changed.some(k=>/LogicalProc|NumaNodesPerSocket|SubNumaCluster/.test(k))) tprint(`<span class="tnote"># OS 에서도 확인해 보세요: <span class="tlink" data-run="lscpu">lscpu</span></span>`);
    if (LAST_SUC && LAST_SUC.t>=t0-1500) tprint(LAST_SUC.h);
    REBOOTING=false; buildFS(); updPrompt(); if (LAB.cur) labShowStep(); scrollEnd(); focusTerm();
  });
}
function doHalt(graceful){
  if (REBOOTING) return; REBOOTING=true; const L=[];
  if (graceful!==false){ L.push([`<span class="twarn">Broadcast message from engineer@dell-server (pts/0):</span>`,0],["The system is going down for poweroff NOW!",250]); ["Stopped target multi-user.target.","Stopped ssh.service - OpenSSH server daemon.","Reached target poweroff.target - System Power Off."].forEach(t=>L.push([OKL(t),160])); }
  L.push(["reboot: Power down",400],["__CLEAR__",500]);
  playLines(L, ()=>{ SIM.power="OFF"; sysLog("systemd-shutdown[1]: Powering off."); simSave(); REBOOTING=false;
    tprint(`<div class="tles"><span class="th">서버 전원이 꺼졌습니다.</span><div class="tdim">OS 명령은 응답하지 않지만 iDRAC 은 살아 있습니다. 원격으로 켜 보세요:</div><div><span class="tlink" data-run="racadm serveraction powerup">racadm serveraction powerup</span> · <span class="tlink" data-run="ipmitool power on">ipmitool power on</span></div></div>`);
    updPrompt(); scrollEnd(); focusTerm(); });
}
CMDS.reboot=function(a){ if (SIM.power==="OFF"){ tprint("reboot: 서버가 꺼져 있습니다","terr"); return; } const jobs=SIM.jobs.filter(j=>j.kind==="bios"&&j.status!=="Completed").length;
  tprint(`<span class="tnote"># 재부팅합니다${jobs?` — 예약된 BIOS 작업 ${jobs}개가 부팅 중에 적용됩니다`:""}. (아무 키나 누르면 건너뜀)</span>`); setTimeout(()=>doReboot("reboot"), 400); };
CMDS.poweroff=function(){ if (SIM.power==="OFF"){ tprint("이미 꺼져 있습니다","terr"); return; } setTimeout(()=>doHalt(true), 300); };
CMDS.halt=CMDS.poweroff;
CMDS.shutdown=function(a){ const f=a.join(" ");
  if (/-c/.test(f)){ tprint("예약된 종료를 취소했습니다"); return; }
  if (/-r/.test(f)) return CMDS.reboot([]); if (/-h|-P|now/.test(f)) return CMDS.poweroff([]);
  tprint(`Shutdown scheduled for ${new Date(Date.now()+60000).toString().slice(0,24)}, use 'shutdown -c' to cancel.`); note("연습 셸은 예약 종료를 흉내만 냅니다. 바로 하려면 shutdown -r now (재부팅) · shutdown -h now (끄기)."); };
CMDS.init=a=>a[0]==="6"?CMDS.reboot([]):a[0]==="0"?CMDS.poweroff([]):tprint("init 6 (재부팅) · init 0 (끄기)","terr");
CMDS.exit=(orig=>function(a){ return orig(a); })(CMDS.exit);
CMDS.logout=CMDS.exit;
