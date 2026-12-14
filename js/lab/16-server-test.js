/* ===================== 터미널 실습 4: 서버 테스트(진단·부하·디스크·네트워크) · 레슨 초기화 · 심화 레슨 ===================== */

/* ---- 1. 레슨 초기화 ---- */
function labResetLesson(li){ Object.keys(LAB.done).forEach(k=>{ if (k.startsWith(li+"-")) delete LAB.done[k]; }); if (LAB.cur && LAB.cur[0]===li) LAB.cur=null; labSave(); renderMission(); }
function simFresh(){ return {set:{}, pend:{}, jobs:[], power:"ON", lc:[], selClr:false, seq:0, msgs:[], bootAt:Date.now()-(2*86400+3*3600)*1000, omsa:{repo:false,upd:false,inst:false,svc:false}}; }
CMDS.learn=(orig=>function(args){
  const a=(args[0]||"").toLowerCase(), b=(args[1]||"").toLowerCase();
  if (a==="reset"){
    if (!b){ tprint(`<span class="th">무엇을 처음으로 돌릴까요?</span>`
      + `<div><span class="tlink" data-run="learn reset all">learn reset all</span>  모든 레슨 진행 기록 + 가상 서버 상태(BIOS 값·작업·OMSA 설치)를 처음으로</div>`
      + `<div><span class="tlink" data-run="learn reset progress">learn reset progress</span>  레슨 진행 기록만 지우기 (서버 상태는 그대로)</div>`
      + `<div><span class="tlink" data-run="learn reset server">learn reset server</span>  가상 서버 상태만 처음으로 (진행 기록은 그대로)</div>`
      + `<div><span class="tdim">learn reset 번호</span>  그 레슨만 처음부터. 예) learn reset 12</div>`
      + `<div class="tdim">내가 만든 파일·폴더는 지우지 않습니다. 필요하면 rm -r 로 지우세요.</div>`); return; }
    if (b==="all"){ LAB.done={}; LAB.cur=null; labSave(); SIM=simFresh(); simSave(); renderMission(); tprint("모든 레슨 진행 기록과 가상 서버 상태를 처음으로 돌렸습니다. learn 으로 다시 시작하세요."); return; }
    if (b==="progress"){ LAB.done={}; LAB.cur=null; labSave(); renderMission(); tprint("레슨 진행 기록을 모두 지웠습니다. 가상 서버 상태는 그대로입니다."); return; }
    if (b==="server"){ SIM=simFresh(); simSave(); tprint("가상 서버 상태(BIOS 값·작업 큐·로그·OMSA)를 처음으로 돌렸습니다."); return; }
    if (/^\d+$/.test(b)){ const li=+b-1; if (!LESSONS[li]){ tprint(`learn: 레슨은 1~${LESSONS.length} 입니다`,"terr"); return; }
      labResetLesson(li); tprint(`레슨 ${li+1} 「${esc(LESSONS[li].t)}」 기록을 지웠습니다. <span class="tlink" data-run="learn ${li+1}">learn ${li+1}</span> 로 처음부터 하세요.`); return; }
    tprint("사용법: learn reset [all | progress | server | 번호]","terr"); return; }
  if (a==="restart"){ if (!LAB.cur){ tprint("진행 중인 레슨이 없습니다. learn 번호 로 시작하세요.","terr"); return; }
    const li=LAB.cur[0]; labResetLesson(li); return orig([String(li+1)]); }
  const r=orig(args);
  if (!a){ tprint(`<div class="tdim">초기화: <span class="tlink" data-run="learn reset">learn reset</span> (전체·레슨별 선택) · 진행 중 레슨 처음부터: learn restart</div>`); }
  return r;
})(CMDS.learn);
renderMission=(orig=>function(){ orig(); const m=document.getElementById("termMission"); const act=m&&m.querySelector(".tm-act");
  if (act && !act.querySelector("[data-run='learn restart']")){ const btn=document.createElement("button"); btn.className="tchip"; btn.dataset.run="learn restart"; btn.textContent="처음부터"; act.insertBefore(btn, act.lastElementChild); } })(renderMission);

/* ---- 2. racadm: 센서 · 하드웨어 목록 · 원격 진단 ---- */
RAC.getsensorinfo=function(){
  const S=SENS(), row=(n,st,rd,ex)=>`${n.padEnd(30)}${st.padEnd(16)}${rd.padEnd(12)}${ex||""}`, hd=(...c)=>row("<Sensor Name>",...c);
  pre(["Sensor Type : POWER",hd("<Status>","<Type>"),row("PS1 Status","Present","AC"),row("PS2 Status",S.st.ps[1]==="Critical"?"Failed":"Present","AC"),"",
    "Sensor Type : TEMPERATURE",hd("<Status>","<Reading>","<lc>   <uc>"),row("System Board Inlet Temp",S.st.inlet,S.inlet+"C","-7C    47C"),row("System Board Exhaust Temp","Ok",S.exhaust+"C","3C     75C"),row("CPU1 Temp","Ok",S.cpu[0]+"C","3C     NA"),row("CPU2 Temp","Ok",S.cpu[1]+"C","3C     NA"),"",
    "Sensor Type : FAN",hd("<Status>","<Reading>"),...S.fans.map((f,i)=>row(`System Board Fan${i+1}`,S.st.fans[i],f+" RPM")),"",
    "Sensor Type : POWER CONSUMPTION",hd("<Status>","<Reading>"),row("System Board Pwr Consumption","Ok",S.watt+" Watts"),"",
    "Sensor Type : REDUNDANCY",hd("<Status>","<Type>"),row("System Board PS Redundancy",S.st.psRed==="Full"?"Full Redundant":"Lost","PSU"),row("System Board Fan Redundancy",S.st.fanRed==="Full"?"Full Redundant":"Lost","Fan"),"","Sensor Type : INTRUSION",hd("<Intrusion>",""),row("System Board Intrusion",S.st.door==="Critical"?"Open":"Closed","")]);
  note(loadOn()?"부하 테스트 중이라 CPU 온도·팬·전력이 올라가 있습니다. 경고 기준(uc)에 닿지 않으면 냉각이 정상입니다.":"iDRAC 이 읽는 센서 전체입니다. OS 가 죽어 있어도 볼 수 있습니다. 숫자는 연습용 예시입니다.");
};
RAC.hwinventory=function(a){
  if ((a[0]||"").toLowerCase()==="export"){ tprint("ERROR: (연습) export 는 네트워크 공유 폴더가 필요해 여기서는 지원하지 않습니다.","terr"); return; }
  const c=cpuInfo(), ctl=storageRows("controllers"), pd=storageRows("pdisks");
  const L=["--------------------------HARDWARE INVENTORY------------------------"];
  for (let i=1;i<=c.sockets;i++) L.push(`[InstanceID: CPU.Socket.${i}]`,`Device Type = CPU`,`Model = ${c.model}`,`NumberOfEnabledCores = ${c.cores}`,"");
  for (let i=0;i<16;i++){ const s=String.fromCharCode(65+(i>=8?1:0))+((i%8)+1); L.push(`[InstanceID: DIMM.Socket.${s}]`,`Device Type = Memory`,`Size = 32768 MB`,`MemoryType = ${SRV&&SRV.gen>=16?"DDR-5":"DDR-4"}`,""); }
  ctl.rows.forEach(x=>L.push(`[InstanceID: ${x.fqdd}]`,"Device Type = Controller",""));
  pd.rows.forEach(x=>L.push(`[InstanceID: ${x.fqdd}]`,"Device Type = PhysicalDisk",""));
  ["NIC.Integrated.1-1-1","NIC.Integrated.1-2-1"].forEach(n=>L.push(`[InstanceID: ${n}]`,"Device Type = NIC",""));
  ["PSU.Slot.1","PSU.Slot.2"].forEach(n=>L.push(`[InstanceID: ${n}]`,"Device Type = PowerSupply",""));
  L.push("--------------------------------------------------------------------");
  pre(L); note("서버에 꽂힌 부품 목록입니다. 입고 검수 때 주문서와 CPU·메모리·디스크 개수를 맞춰 봅니다. 예) racadm hwinventory | grep -c DIMM");
};
const DIAG_MODES={"0":"Express","1":"Extended","2":"Express and Extended"};
RAC.diagnostics=function(a){
  const sub=(a[0]||"").toLowerCase(), opt=f=>{ const i=a.indexOf(f); return i>=0?a[i+1]:null; };
  if (sub==="run"){ const m=opt("-m")||"0", r=(opt("-r")||"").toLowerCase();
    if (!DIAG_MODES[m] || !/^(pwrcycle|forced|graceful)$/.test(r)){ tprint("ERROR: 사용법 racadm diagnostics run -m <0|1|2> -r <pwrcycle|forced|graceful>","terr"); note("-m 0 = 빠른 검사(Express), 1 = 정밀 검사(Extended, 몇 시간), 2 = 둘 다. -r 은 진단하려고 재부팅하는 방식입니다."); return; }
    if (SIM.power!=="ON"){ tprint("ERROR: 서버 전원이 꺼져 있습니다. 먼저 켜세요.","terr"); return; }
    const id="JID_"+newJid();
    SIM.jobs.push({id, kind:"diag", name:"Remote Diagnostics", status:"Completed", pct:100, msg:`(연습) Remote Diagnostics (${DIAG_MODES[m]}) 완료 — 모든 항목 통과`, start:nowStr(), end:nowStr()});
    SIM.diag={id, mode:DIAG_MODES[m], at:nowStr()}; lcAdd(id,"Diagnostics","Informational",`(연습) Remote Diagnostics ${DIAG_MODES[m]} 완료`); simSave();
    pre([`Remote Diagnostics job created. JID = ${id}  (연습 화면)`]);
    note(`실제 장비에서는 서버가 재부팅돼 진단 프로그램(ePSA)이 돌고, 끝나면 다시 OS 로 부팅됩니다. Express 는 수십 분, Extended 는 몇 시간 걸립니다. 연습에서는 바로 끝난 것으로 처리했습니다. racadm jobqueue view 로 결과를 보세요.`); return; }
  if (sub==="export"){ const f=opt("-f");
    if (!SIM.diag){ tprint("ERROR: 내보낼 진단 결과가 없습니다. 먼저 racadm diagnostics run 을 하세요.","terr"); return; }
    if (!f){ tprint("ERROR: 사용법 racadm diagnostics export -f <파일이름>","terr"); return; }
    const abs=normPath(f), body=[`Remote Diagnostics Report (연습용 예시)`,`Service Tag : ${SVCTAG()}`,`Model       : PowerEdge ${MODEL()}`,`Mode        : ${SIM.diag.mode}`,`Run Time    : ${SIM.diag.at}`,"",
      ...["Processor","Memory","PCIe","PERC / Storage","Hard Drives","Network","Fans","Power Supply","Thermal","Event Log"].map(t=>`${t.padEnd(16)}: PASS`),"","Result      : PASS (오류 코드 없음)"].join("\n");
    const e=ufsWrite(abs, body, false); if (e){ tprint("ERROR: "+esc(e),"terr"); return; } ufsSave();
    pre([`Diagnostics results exported to ${abs}  (연습: 실제로는 -l 로 지정한 네트워크 공유 폴더에 저장)`]); note(`cat ${esc(f)} 로 결과를 보세요. 실제 진단에서 FAIL 이 나오면 오류 코드(예: 2000-xxxx)를 Dell 기술지원에 전달합니다.`); return; }
  tprint("사용법: racadm diagnostics run -m <0|1|2> -r <pwrcycle|forced|graceful> · racadm diagnostics export -f <파일>","terr");
};
Object.assign(MAN,{
  getsensorinfo:["racadm getsensorinfo","iDRAC 이 읽는 온도·팬·전원·전력 센서를 한 번에 봅니다.","racadm getsensorinfo\nracadm getsensorinfo | grep -i temp"],
  hwinventory:["racadm hwinventory","CPU·메모리·디스크·NIC·파워 등 장착된 부품 목록.","racadm hwinventory | grep -c DIMM"],
  diagnostics:["racadm diagnostics run -m <0|1|2> -r <pwrcycle|forced|graceful>\nracadm diagnostics export -f <파일>","원격으로 하드웨어 진단(ePSA)을 돌리고 결과를 받습니다.","racadm diagnostics run -m 0 -r forced\nracadm diagnostics export -f diag.txt"],
});

/* ---- 3. 리눅스 테스트 도구 ---- */
function ttHint(t){ tprint(`<span class="tnote"># ${t}</span>`); }
exec1=(orig=>function(str){            // stress-ng 가 끝났으면 다음 명령 때 완료 메시지
  if (SIM.load && !SIM.load.said && Date.now()>=SIM.load.until){ SIM.load.said=true; simSave(); tprint(`<span class="tdim">[1]+  Done                    stress-ng ${esc(SIM.load.args)}\nstress-ng: info:  [${SIM.load.pid}] successful run completed in ${SIM.load.secs}.00s</span>`.replace("\n","<br>")); }
  return orig(str);
})(exec1);
CMDS["stress-ng"]=function(a){
  const opt=f=>{ const i=a.indexOf(f); return i>=0?a[i+1]:null; };
  if (!a.length || a.includes("--help")){ printLines(["사용법: stress-ng --cpu 0 --timeout 60s   (CPU 전체에 부하)","        stress-ng --vm 2 --vm-bytes 80% --timeout 60s   (메모리 부하)"]); return; }
  if (loadOn()){ tprint(`stress-ng: 이미 부하 테스트가 돌고 있습니다 (남은 시간 ${Math.ceil((SIM.load.until-Date.now())/1000)}초)`,"terr"); return; }
  const to=String(opt("--timeout")||opt("-t")||"60s"), m=to.match(/^(\d+)(s|m)?$/), secs=m?Math.min(300,Math.max(10,(+m[1])*(m[2]==="m"?60:1))):60;
  const c=cpuInfo(), nthreads=c.sockets*c.cores*c.tpc, cpuN=opt("--cpu"), vm=opt("--vm"), pid=3100+(SIM.seq||0)%800;
  const hogs=[]; if (cpuN!=null) hogs.push(`${cpuN==="0"?nthreads:cpuN} cpu`); if (vm!=null) hogs.push(`${vm} vm`); if (!hogs.length){ tprint("stress-ng: --cpu 또는 --vm 을 지정하세요. 예) stress-ng --cpu 0 --timeout 60s","terr"); return; }
  SIM.load={until:Date.now()+secs*1000, secs, pid, args:a.join(" "), said:false}; sysLog(`(연습) stress-ng 부하 테스트 시작 (${secs}초)`); simSave();
  printLines([`[1] ${pid}`,`stress-ng: info:  [${pid}] setting to a ${secs} secs run per stressor`,`stress-ng: info:  [${pid}] dispatching hogs: ${hogs.join(", ")}`]);
  ttHint(`연습에서는 백그라운드로 돌리고 바로 프롬프트로 돌아옵니다. ${secs}초 동안 racadm getsensorinfo · ipmitool sdr · top 으로 온도·팬·전력 변화를 보세요.${cpuN==="0"?" --cpu 0 은 모든 CPU 스레드를 쓴다는 뜻입니다.":""}`);
};
CMDS.pkill=CMDS.killall=function(a){ const n=a.find(x=>!/^-/.test(x));
  if (/^stress/.test(n||"") && loadOn()){ SIM.load.until=Date.now(); SIM.load.said=true; simSave(); printLines([`[1]+  Terminated              stress-ng ${SIM.load.args}`]); note("부하 테스트를 중간에 멈췄습니다. 센서 값이 평소로 돌아옵니다."); return; }
  ERRF=true; tprint(n?`(연습) ${esc(n)} 프로세스가 없습니다`:"사용법: pkill <프로세스 이름>   예) pkill stress-ng","terr"); };
CMDS.top=(orig=>function(a){ if (!loadOn()) return orig(a); CMDS.uptime([]); const c=cpuInfo(), n=c.sockets*c.cores*c.tpc;
  printLines(["Tasks: 412 total, "+n+" running, 411 sleeping,   0 stopped,   0 zombie","%Cpu(s): 99.8 us,  0.2 sy,  0.0 ni,  0.0 id,  0.0 wa","MiB Mem : 515444.0 total, 480120.3 free,  21360.7 used,  11353.9 buff/cache","","    PID USER      PR  NI    VIRT    RES  %CPU  %MEM     TIME+ COMMAND",...[0,1,2,3].map(i=>`   ${SIM.load.pid+1+i} root      20   0   52344   6144 100.0   0.0   0:${String(12+i).padStart(2,"0")}.31 stress-ng-cpu`),"    ... (이하 stress-ng-cpu "+(n-4)+"개)"]);
  note("모든 CPU 가 100% 입니다. 이 상태로 일정 시간 버티는지(재부팅·멈춤·온도 경고 없음) 보는 것이 번인(burn-in) 테스트입니다."); })(CMDS.top);
CMDS.memtester=function(a){
  const sz=a[0], loops=Math.min(3, parseInt(a[1])||1);
  if (!sz){ tprint("사용법: memtester <크기> [반복횟수]   예) memtester 1G 1","terr"); return; }
  const tests=["Stuck Address","Random Value","Compare XOR","Compare SUB","Compare MUL","Compare DIV","Compare OR","Compare AND","Sequential Increment","Solid Bits","Block Sequential","Checkerboard","Bit Spread","Bit Flip","Walking Ones","Walking Zeroes"];
  const L=["memtester version 4.6.0 (64-bit)","Copyright (C) 2001-2020 Charles Cazabon.","Licensed under the GNU General Public License version 2 (only).","",`pagesize is 4096`,`want ${sz}`,"got it, locked."];
  for (let i=1;i<=loops;i++){ L.push(`Loop ${i}/${loops}:`); tests.forEach(t=>L.push(`  ${(t+":").padEnd(22)}ok`)); L.push(""); }
  L.push("Done."); printLines(L); sysLog(`(연습) memtester ${sz} ${loops}회 통과`);
  note("OS 안에서 메모리 일부를 반복해 쓰고 읽어 검사합니다. 하나라도 FAILURE 가 나오면 해당 DIMM 을 의심하고 omreport chassis memory · racadm getsel 로 슬롯을 확인합니다. 전체 메모리 정밀 검사는 racadm diagnostics(ePSA)가 더 정확합니다.");
};
CMDS.smartctl=function(a){
  const dev=a.find(x=>/^\/dev\//.test(x)), di=a.indexOf("-d"), dt=di>=0?(a[di+1]||""):"", m=dt.match(/^megaraid,(\d+)$/i);
  if (!dev){ tprint("사용법: smartctl -a -d megaraid,<번호> /dev/sda","terr"); return; }
  if (!m){ printLines(["smartctl 7.4 2023-08-01 r5530 [x86_64-linux-6.8.0-49-generic] (local build)","",`Smartctl open device: ${dev} failed: DELL or MegaRaid controller, please try adding '-d megaraid,N'`]);
    ttHint("이 서버의 디스크는 PERC(RAID 컨트롤러) 뒤에 있어서 /dev/sda 는 실제 디스크가 아니라 가상 디스크입니다. 개별 디스크는 -d megaraid,번호 로 봅니다. 예) smartctl -a -d megaraid,0 /dev/sda"); ERRF=true; return; }
  const n=+m[1], pd=storageRows("pdisks").rows; if (n>=pd.length){ ERRF=true; tprint(`Smartctl open device: ${esc(dev)} [megaraid_disk_${String(n).padStart(2,"0")}] failed: INQUIRY failed`,"terr"); ttHint(`이 서버의 디스크 번호는 0~${pd.length-1} 입니다.`); return; }
  const P=omPdSafe(pd[n]), H=a.some(x=>/^-\w*H/.test(x))&&!a.some(x=>/^-\w*a/.test(x));
  const head=["smartctl 7.4 2023-08-01 r5530 [x86_64-linux-6.8.0-49-generic] (local build)",""];
  const health=["=== START OF READ SMART DATA SECTION ===","SMART overall-health self-assessment test result: PASSED"];
  if (H){ printLines(head.concat(health)); return; }
  printLines(head.concat(["=== START OF INFORMATION SECTION ===",`Device Model:     ${P("Model")!=="-"?P("Model"):"Dell Enterprise "+(/HDD/i.test(P("MediaType"))?"HDD":"SSD")+" (연습용 예시)"}`,`Serial Number:    (연습용 예시)`,`User Capacity:    ${P("Size")}`,`Rotation Rate:    ${/HDD/i.test(P("MediaType"))?"7200 rpm":"Solid State Device"}`,"SMART support is: Enabled",""],health,["","ID# ATTRIBUTE_NAME          VALUE WORST THRESH RAW_VALUE","  5 Reallocated_Sector_Ct   100   100   010    0","  9 Power_On_Hours          099   099   000    "+(1200+n*37),"194 Temperature_Celsius     069   060   000    31","199 UDMA_CRC_Error_Count    100   100   000    0","233 Media_Wearout_Indicator "+String(P("RemainingRatedWriteEndurance")).replace(/\D/g,"").padStart(3,"0")+"   "+String(P("RemainingRatedWriteEndurance")).replace(/\D/g,"").padStart(3,"0")+"   000    0"]));
  note("PASSED 인지, Reallocated_Sector_Ct(교체된 불량 섹터)와 CRC 오류가 0 인지 봅니다. 숫자가 늘고 있으면 교체를 준비합니다.");
};
function omPdSafe(row){ const P=Object.fromEntries(row.props.map(([k,v])=>[k,v])); return (...k)=>{ for (const n of k) if (P[n]!=null && P[n]!=="") return P[n]; return "-"; }; }
CMDS.fio=function(a){
  const kv={}; a.forEach(x=>{ const m=x.match(/^--([\w-]+)=(.*)$/); if (m) kv[m[1]]=m[2]; });
  if (!kv.rw){ printLines(["사용법: fio --name=test --rw=randread --bs=4k --size=1G --runtime=30 --filename=/tmp/fio.test","  --rw: read(순차 읽기) write(순차 쓰기) randread(랜덤 읽기) randwrite(랜덤 쓰기)"]); return; }
  if (kv.filename && /^\/dev\/sd/.test(kv.filename) && /write/.test(kv.rw)){ ERRF=true; tprint("(연습) 거부: 디스크 장치(/dev/sdX)에 직접 쓰기 테스트를 하면 그 디스크의 데이터가 지워집니다.","terr"); ttHint("쓰기 테스트는 반드시 빈 디스크나 --filename=/tmp/fio.test 같은 파일로 하세요."); return; }
  const rnd=/rand/.test(kv.rw), wr=/write/.test(kv.rw), bs=kv.bs||"4k";
  const iops=rnd?(wr?"61.4k":"88.2k"):(wr?"1820":"2950"), bw=rnd?(wr?"240MiB/s (252MB/s)":"345MiB/s (361MB/s)"):(wr?"1820MiB/s (1908MB/s)":"2950MiB/s (3093MB/s)"), lat=rnd?(wr?"518":"361"):"21";
  printLines([`${kv.name||"test"}: (g=0): rw=${kv.rw}, bs=(R) ${bs}-${bs}, (W) ${bs}-${bs}, ioengine=psync, iodepth=1`,"fio-3.36","Starting 1 process","",`${kv.name||"test"}: (groupid=0, jobs=1): err= 0`,`  ${wr?"write":"read"}: IOPS=${iops}, BW=${bw}(${kv.runtime||30}s)`,`    clat (usec): min=12, max=2810, avg=${lat}`,"",`Run status group 0 (all jobs):`,`   ${wr?"WRITE":"READ"}: bw=${bw.split(" ")[0]}, io=${kv.size||"1G"}`,"","Disk stats (read/write):","  dm-0: ios=... util=97.80%"]);
  note("IOPS(초당 처리 횟수)는 작은 랜덤 I/O 성능, BW(대역폭)는 큰 순차 I/O 성능입니다. 같은 모델끼리 비교해 유난히 낮은 서버가 있으면 RAID 캐시 정책·디스크 상태를 봅니다. 숫자는 연습용 예시입니다.");
};
CMDS.iperf3=function(a){
  if (a.includes("-s")){ printLines(["-----------------------------------------------------------","Server listening on 5201 (test #1)","-----------------------------------------------------------"]); ttHint("실제로는 이 상태로 기다립니다. 상대 서버에서 iperf3 -c <이 서버 IP> 를 실행합니다."); return; }
  const ci=a.indexOf("-c"), host=ci>=0?a[ci+1]:null;
  if (!host){ tprint("사용법: iperf3 -c <상대 서버 IP>  (상대 서버는 iperf3 -s 로 대기)","terr"); return; }
  const rows=[...Array(5)].map((_,i)=>`[  5]   ${(i+".00").padStart(5)}-${((i+1)+".00").padEnd(5)} sec  2.73 GBytes  23.5 Gbits/sec    0`);
  printLines([`Connecting to host ${host}, port 5201`,`[  5] local 192.168.0.50 port 41822 connected to ${host} port 5201`,"[ ID] Interval           Transfer     Bitrate         Retr",...rows,"- - - - - - - - - - - - - - - - - - - - - - - - -","[  5]   0.00-10.00  sec  27.3 GBytes  23.5 Gbits/sec    0             sender","[  5]   0.00-10.00  sec  27.3 GBytes  23.5 Gbits/sec                  receiver","","iperf Done."]);
  note("25GbE 포트에서 23~24 Gbits/sec 가 나오면 정상입니다. 크게 낮거나 Retr(재전송)가 많으면 케이블·SFP·스위치 포트·MTU 를 점검합니다. 숫자는 연습용 예시입니다.");
};
CMDS.ethtool=function(a){
  const nic=a.find(x=>!/^-/.test(x)); if (!nic){ tprint("사용법: ethtool <인터페이스>   예) ethtool eno12399np0","terr"); return; }
  if (!/^eno12399np0$|^eno12409np1$/.test(nic)){ ERRF=true; tprint(`netlink error: no device matches name (offset 24)\nnetlink error: No such device`.replace("\n","<br>"),"terr"); ttHint("ip a 로 인터페이스 이름을 먼저 확인하세요. 이 서버는 eno12399np0 입니다."); return; }
  if (a.includes("-i")){ printLines(["driver: bnxt_en","version: 6.8.0-49-generic","firmware-version: (연습용 예시)",`bus-info: 0000:31:00.${nic.endsWith("1")?1:0}`]); return; }
  printLines([`Settings for ${nic}:`,"	Supported ports: [ FIBRE ]","	Supported link modes:   10000baseCR/Full 25000baseCR/Full","	Speed: 25000Mb/s","	Duplex: Full","	Auto-negotiation: off","	Port: Direct Attach Copper","	Link detected: yes"]);
  note("Speed 가 기대값(25000Mb/s)보다 낮게 붙었거나 Link detected: no 면 케이블·SFP·스위치 설정을 봅니다. ethtool -i 는 드라이버·펌웨어 버전.");
};
CMDS["edac-util"]=function(){ const bad=SENS().st.mem!=="Ok"||selRows().some(r=>/Correctable memory error/.test(r.msg)); printLines(bad?["mc0: 0 Uncorrected Errors with no DIMM info","mc0: csrow2: 0 Uncorrected Errors","mc0: csrow2: ch0: 37 Corrected Errors on DIMM_A3 (연습 예시)"]:["edac-util: No errors to report."]); note("메모리 ECC 오류 수를 봅니다. 정정 가능한 오류(CE)가 계속 늘면 그 DIMM 을 교체 대상으로 봅니다."); };
Object.assign(MAN,{
  "stress-ng":["stress-ng --cpu 0 --timeout 60s · stress-ng --vm 2 --vm-bytes 80% --timeout 60s","CPU·메모리에 일부러 부하를 줘서 발열·안정성을 시험합니다 (번인 테스트).","stress-ng --cpu 0 --timeout 120s"],
  memtester:["memtester <크기> [반복]","OS 안에서 메모리 일부를 검사합니다.","memtester 1G 1"],
  smartctl:["smartctl -a -d megaraid,<번호> /dev/sda · smartctl -H ...","디스크 자체 진단(SMART) 정보를 봅니다. PERC 뒤 디스크는 -d megaraid,번호 가 필요합니다.","smartctl -a -d megaraid,0 /dev/sda"],
  fio:["fio --name=이름 --rw=randread|randwrite|read|write --bs=4k --size=1G --runtime=30 --filename=/tmp/fio.test","디스크 성능(IOPS·대역폭)을 잽니다. 쓰기 테스트를 /dev/sdX 에 직접 하면 데이터가 지워집니다.","fio --name=rr --rw=randread --bs=4k --size=1G --runtime=30 --filename=/tmp/fio.test"],
  iperf3:["iperf3 -s (받는 쪽) · iperf3 -c <IP> (보내는 쪽)","두 서버 사이 네트워크 속도를 잽니다.","iperf3 -c 192.168.0.60"],
  ethtool:["ethtool <인터페이스> · ethtool -i <인터페이스>","NIC 링크 속도·연결 상태·드라이버를 봅니다.","ethtool eno12399np0 | grep -i speed"],
  "edac-util":["edac-util -v","메모리 ECC 오류 수.","edac-util -v"],
});
CMDS.help=(orig=>function(a){ orig(a); if (a&&a[0]) return;
  tprint(`<span class="th">서버 테스트 (입고 검수·번인·장애 확인)</span><table class="ttab">${[["racadm diagnostics run -m 0 -r forced","원격 하드웨어 진단(ePSA)"],["racadm diagnostics export -f diag.txt","진단 결과 받기"],["racadm getsensorinfo · racadm hwinventory","센서 전체 · 부품 목록"],["stress-ng --cpu 0 --timeout 120s","CPU 부하(번인) — 그동안 센서·top 확인"],["memtester 1G 1 · edac-util -v","메모리 검사 · ECC 오류"],["smartctl -a -d megaraid,0 /dev/sda","디스크 SMART (PERC 뒤 디스크)"],["fio --name=t --rw=randread --bs=4k --size=1G --filename=/tmp/fio.test","디스크 성능"],["ethtool eno12399np0 · iperf3 -c IP","NIC 링크 속도 · 네트워크 속도"]].map(([x,y])=>`<tr><td><code>${esc(x)}</code></td><td>${y}</td></tr>`).join("")}</table><div class="tdim">레슨 초기화: learn reset</div>`);
})(CMDS.help);

/* ---- 4. 레슨 13~15 ---- */
const OMSA_ONE=`add-apt-repository "${OMSA_REPO}" && apt install -y srvadmin-all && /opt/dell/srvadmin/sbin/srvadmin-services.sh start`;
const rebootStep=(g,tip)=>({g, c:"reboot", ok:x=>/^(reboot|shutdown|init|systemctl)$/.test(x.tk[0])&&/reboot|-r|6/.test(x.raw), tip});
LESSONS.push(
 {t:"racadm 심화 — 원격으로 서버 상태 점검하기", intro:"OS 에 들어가지 않고 iDRAC(racadm)만으로 서버 상태를 확인하는 순서입니다.", s:[
  {g:"서버 기본 정보에서 전원 상태 줄만 보세요", c:"racadm getsysinfo | grep -i power", ok:x=>rac(x,"getsysinfo")&&/Power Status/i.test(x.out), tip:"원격지원 때 가장 먼저 보내는 정보가 getsysinfo 입니다."},
  {g:"펌웨어 버전을 보세요", c:"racadm getversion", ok:x=>rac(x,"getversion"), tip:"BIOS·iDRAC 버전이 너무 오래됐으면 업데이트부터 권합니다."},
  {g:"모든 센서를 한 번에 보세요", c:"racadm getsensorinfo", ok:x=>rac(x,"getsensorinfo"), tip:"전원·온도·팬·전력·이중화 상태를 OS 없이 봅니다."},
  {g:"센서 중 온도만 걸러 보세요", c:"racadm getsensorinfo | grep -i temp", ok:x=>rac(x,"getsensorinfo")&&/\|\s*grep/.test(x.raw), tip:"Inlet(흡기)은 서버실 온도, CPU 온도는 부하·냉각 상태를 보여 줍니다."},
  {g:"메모리(DIMM)가 몇 개 꽂혀 있는지 세어 보세요", c:"racadm hwinventory | grep -c DIMM.Socket", ok:x=>rac(x,"hwinventory")&&/grep/.test(x.raw), tip:"입고 검수 때 주문서와 수량을 맞춰 봅니다. grep -c 는 줄 수를 셉니다."},
  {g:"물리 디스크 상태(State) 줄만 보세요", c:"racadm storage get pdisks -o | grep -i state", ok:x=>rac(x,"storage","get")&&/pdisks/i.test(x.raw)&&/grep/.test(x.raw), tip:"Online(RAID 사용 중)·Ready(대기) 외의 값이면 점검합니다."},
  {g:"하드웨어 로그에서 Critical 만 찾으세요", c:"racadm getsel | grep -i -A1 critical", ok:x=>rac(x,"getsel")&&/critical/i.test(x.raw), tip:"Critical 이 있으면 시간과 내용을 보고, 이미 복구됐는지(다음 줄) 확인합니다."},
  {g:"Lifecycle 로그 최근 5개를 보세요", c:"racadm lclog view -n 5", ok:x=>rac(x,"lclog","view"), tip:"누가 언제 설정·펌웨어를 바꿨는지 남는 기록입니다."},
  {g:"iDRAC 2번 사용자 설정을 보세요", c:"racadm get iDRAC.Users.2", ok:x=>rac(x,"get")&&/users\.2/i.test(x.raw), tip:"기본 계정(root) 비밀번호를 바꿨는지, 권한이 맞는지 봅니다."},
  {g:"iDRAC 네트워크 설정을 보세요", c:"racadm getniccfg", ok:x=>rac(x,"getniccfg"), tip:"수료! getsysinfo → 센서 → 부품 → 디스크 → 로그 → 계정 → 네트워크까지, 원격 점검의 기본 순서를 익혔습니다."},
 ]},
 {t:"omreport 심화 — OS 안에서 부품별 점검하고 omconfig 로 바꾸기", intro:"OMSA 가 설치돼 있어야 합니다. 레슨 12 를 안 했다면 첫 단계의 한 줄로 설치하세요. (16G 이후 서버는 실제로는 OMSA 미지원)", s:[
  {g:"OMSA 준비 — 설치·서비스가 안 돼 있으면 이 한 줄로 (이미 됐으면 omreport about)", c:()=>OM().svc?"omreport about":OMSA_ONE, ok:x=>OM().svc, tip:"&& 로 이으면 앞 명령이 성공했을 때만 다음 명령이 실행됩니다."},
  {g:"OMSA 버전을 보세요", c:"omreport about", ok:x=>isCmd(x,"omreport")&&x.tk[1]==="about"&&x.ok, tip:"OMSA 버전은 지원 OS·서버 세대와 맞아야 합니다."},
  {g:"팬 상태와 이중화를 보세요", c:"omreport chassis fans", ok:x=>isCmd(x,"omreport")&&/^fans?$/.test(x.tk[2]||"")&&x.ok, tip:"Redundancy Status 가 Full 이 아니면 팬 하나가 빠졌거나 고장입니다."},
  {g:"파워서플라이 상태를 보세요", c:"omreport chassis pwrsupplies", ok:x=>isCmd(x,"omreport")&&/^pwrsuppl/.test(x.tk[2]||"")&&x.ok, tip:"파워 이중화 테스트 때 한쪽 전원을 뽑고 이 화면에서 Lost 로 바뀌는지 확인합니다."},
  {g:"메모리 개수를 세어 보세요", c:"omreport chassis memory | grep -c DDR", ok:x=>isCmd(x,"omreport")&&x.tk[2]==="memory"&&x.ok, tip:"omreport 출력도 파이프로 grep 할 수 있습니다."},
  {g:"RAID 컨트롤러 정보를 보세요", c:"omreport storage controller", ok:x=>isCmd(x,"omreport")&&x.tk[2]==="controller"&&x.ok, tip:"컨트롤러 펌웨어·캐시 크기·Patrol Read 설정을 봅니다."},
  {g:"가상 디스크(RAID 볼륨) 상태를 보세요", c:"omreport storage vdisk", ok:x=>isCmd(x,"omreport")&&x.tk[2]==="vdisk"&&x.ok, tip:"State 가 Degraded 면 디스크 하나가 빠진 상태라 바로 교체합니다."},
  {g:"BIOS 값을 omconfig 용 짧은 이름으로 보세요", c:"omreport chassis biossetup display=shortnames", ok:x=>isCmd(x,"omreport")&&/shortnames/i.test(x.raw)&&x.ok, tip:"이 이름을 omconfig 의 attribute= 에 씁니다."},
  {g:"System Profile 을 성능 우선(PerfOptimized)으로 바꾸세요", c:"omconfig chassis biossetup attribute=SysProfile setting=PerfOptimized", ok:x=>isCmd(x,"omconfig")&&/configured successfully/.test(x.out), tip:"OMSA 도 racadm 처럼 대기값 + 작업 예약을 만듭니다."},
  {g:"작업 큐에서 예약된 작업을 확인하세요", c:"racadm jobqueue view", ok:x=>rac(x,"jobqueue","view")&&/Scheduled/.test(x.out), tip:"OMSA 로 바꿔도 결국 iDRAC 작업 큐에 쌓입니다. 도구만 다를 뿐 같은 흐름입니다."},
  rebootStep("재부팅해서 적용하세요","부팅 중에 BIOS 작업이 적용됩니다."),
  {g:"바뀐 값을 omreport 로 확인하세요", c:"omreport chassis biossetup", ok:x=>isCmd(x,"omreport")&&/biossetup/.test(x.raw)&&/PerfOptimized/.test(x.out)&&!/다음 재부팅 후/.test(x.out), tip:"수료! omreport 로 부품별 점검 → omconfig 로 변경 → 재부팅 → 확인까지 OS 안에서 끝냈습니다."},
 ]},
 {t:"Dell 서버 테스트 — 입고 검수·번인(부하) 점검 흐름", intro:"새 서버를 받았거나 부품을 교체한 뒤 하는 테스트 순서입니다. 진단 → 부하 → 메모리 → 디스크 → 네트워크 → 로그 확인.", s:[
  {g:"원격 하드웨어 진단(빠른 검사)을 돌리세요", c:"racadm diagnostics run -m 0 -r forced", ok:x=>rac(x,"diagnostics","run")&&/JID_/.test(x.out), tip:"-m 0 은 Express(빠른 검사), -m 1 은 Extended(정밀, 몇 시간)입니다. 진단은 재부팅이 필요하니 업무 시간을 피합니다."},
  {g:"작업 큐에서 진단 결과를 보세요", c:"racadm jobqueue view", ok:x=>rac(x,"jobqueue","view")&&/Diagnostics/.test(x.out), tip:"Remote Diagnostics 작업이 Completed 인지 봅니다."},
  {g:"홈 폴더로 가서 진단 결과를 파일로 내보내세요", c:"cd ~ && racadm diagnostics export -f diag.txt", ok:x=>/diagnostics\s+export/i.test(x.raw)&&x.ok, tip:"실제로는 -l 로 네트워크 공유 폴더를 지정합니다."},
  {g:"결과 파일에서 PASS 가 몇 줄인지 세어 보세요", c:"grep -c PASS diag.txt", ok:x=>/grep/.test(x.raw)&&/diag/.test(x.raw)&&x.ok, tip:"FAIL 이 있으면 오류 코드를 Dell 기술지원에 전달합니다."},
  {g:"CPU 전체에 2분간 부하를 거세요 (번인 테스트)", c:"stress-ng --cpu 0 --timeout 120s", ok:x=>isCmd(x,"stress-ng")&&loadOn(), tip:"부하 중 서버가 멈추거나 재부팅되면 CPU·메모리·전원·냉각 문제를 의심합니다."},
  {g:"부하 중에 온도가 얼마나 올랐는지 보세요", c:"racadm getsensorinfo | grep -i temp", ok:x=>(rac(x,"getsensorinfo")||isCmd(x,"ipmitool")||isCmd(x,"omreport"))&&loadOn()&&/CPU|Temp/i.test(x.out), tip:"CPU 온도가 경고 기준 아래에서 버티면 냉각이 정상입니다. 2분이 지나 부하가 끝났다면 stress-ng 를 다시 실행하세요."},
  {g:"top 으로 CPU 사용률을 보세요", c:"top", ok:x=>isCmd(x,"top"), tip:"부하 중이면 %Cpu 가 거의 100% 입니다."},
  {g:"메모리 1GB 를 한 번 검사하세요", c:"memtester 1G 1", ok:x=>isCmd(x,"memtester")&&/Done\./.test(x.out), tip:"OS 안 메모리 검사는 일부만 봅니다. 전체 정밀 검사는 diagnostics -m 1."},
  {g:"디스크 SMART 를 그냥 보세요 — RAID 컨트롤러 때문에 막힙니다", c:"smartctl -a /dev/sda", ok:x=>isCmd(x,"smartctl")&&/megaraid/.test(x.out), tip:"PERC 뒤 디스크는 OS 에서 직접 안 보입니다. -d megaraid,번호 를 붙여야 합니다."},
  {g:"0번 디스크의 SMART 를 보세요", c:"smartctl -a -d megaraid,0 /dev/sda", ok:x=>isCmd(x,"smartctl")&&/PASSED/.test(x.out), tip:"PASSED 와 Reallocated_Sector_Ct 0 을 확인합니다."},
  {g:"랜덤 읽기 성능을 재 보세요 (파일로 안전하게)", c:"fio --name=rr --rw=randread --bs=4k --size=1G --runtime=30 --filename=/tmp/fio.test", ok:x=>isCmd(x,"fio")&&/IOPS=/.test(x.out), tip:"쓰기 테스트를 /dev/sdX 에 직접 하면 데이터가 지워집니다. 꼭 파일이나 빈 디스크로 하세요."},
  {g:"NIC 링크 속도를 보세요", c:"ethtool eno12399np0 | grep -i speed", ok:x=>isCmd(x,"ethtool")&&/Speed/.test(x.out), tip:"25G 포트가 10G 로 붙어 있으면 케이블·SFP·스위치를 봅니다."},
  {g:"다른 서버까지 네트워크 속도를 재 보세요", c:"iperf3 -c 192.168.0.60", ok:x=>isCmd(x,"iperf3")&&/Gbits/.test(x.out), tip:"상대 서버에서 iperf3 -s 를 먼저 켜 둬야 합니다."},
  {g:"마지막으로 하드웨어 로그에 새 오류가 없는지 보세요", c:"racadm getsel", ok:x=>rac(x,"getsel")||(isCmd(x,"omreport")&&/esmlog/.test(x.raw))||(isCmd(x,"ipmitool")&&/sel/.test(x.raw)), tip:"수료! 진단 → 부하 → 메모리 → 디스크 → 네트워크 → 로그 확인. 이 순서가 새 서버 입고·부품 교체 후 테스트의 기본입니다."},
 ]}
);
