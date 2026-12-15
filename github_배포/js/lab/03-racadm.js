/* ---- 4. racadm 명령 ---- */
const pre = lines => tprint(`<pre class="tpre">${esc(lines.join("\n"))}</pre>`);
const note = t => { if (LAB.explain) tprint(`<span class="tnote"># ${t}</span>`); };
const RHELP = {
  get:["racadm get <FQDD.그룹[.번호][.속성]>","값을 조회합니다. 그룹까지만 주면 그룹 안 모든 속성이 나옵니다.","racadm get BIOS.ProcSettings\nracadm get BIOS.ProcSettings.LogicalProc\nracadm get iDRAC.Users.2"],
  set:["racadm set <FQDD.그룹[.번호].속성> <값>","값을 바꿉니다. BIOS는 대기(Pending) 상태가 되고 jobqueue create + 재부팅으로 적용, iDRAC·System은 즉시 적용됩니다. 값에 띄어쓰기가 있으면 \"따옴표\"로 감쌉니다.","racadm set BIOS.SysProfileSettings.SysProfile PerfOptimized\nracadm set iDRAC.Time.Timezone Asia/Seoul"],
  jobqueue:["racadm jobqueue view [-i <JID>]\nracadm jobqueue create <FQDD> [-r pwrcycle|graceful|forced] [-s TIME_NOW] [-e TIME_NA]\nracadm jobqueue delete -i <JID> | --all","설정 작업(job)을 만들고 보고 지웁니다. BIOS 변경은 jobqueue create BIOS.Setup.1-1 로 작업을 만들어야 적용됩니다.","racadm jobqueue create BIOS.Setup.1-1 -r pwrcycle -s TIME_NOW\nracadm jobqueue view"],
  serveraction:["racadm serveraction <powerstatus|powerup|powerdown|powercycle|hardreset|graceshutdown>","서버 전원을 확인·제어합니다. powercycle 은 껐다 켜기, graceshutdown 은 OS에 정상 종료 요청.","racadm serveraction powerstatus"],
  getsysinfo:["racadm getsysinfo","iDRAC·서버 기본 정보(모델·서비스태그·IP·전원 상태)를 보여 줍니다.","racadm getsysinfo"],
  getversion:["racadm getversion","BIOS·iDRAC·Lifecycle Controller 펌웨어 버전을 보여 줍니다.","racadm getversion"],
  getniccfg:["racadm getniccfg","iDRAC 네트워크(IP·DHCP·NIC 선택) 요약을 보여 줍니다.","racadm getniccfg"],
  setniccfg:["racadm setniccfg -s <IP> <서브넷마스크> <게이트웨이>\nracadm setniccfg -d","iDRAC IP를 고정(-s)하거나 DHCP(-d)로 바꿉니다. 원격 접속 중이면 연결이 끊길 수 있습니다.","racadm setniccfg -s 192.168.0.130 255.255.255.0 192.168.0.1"],
  getsel:["racadm getsel [-i]","하드웨어 이벤트 로그(SEL)를 보여 줍니다. -i 는 개수만.","racadm getsel"],
  clrsel:["racadm clrsel","SEL을 지웁니다. 장애 분석 전에는 지우지 말고 먼저 TSR을 받아 두세요.","racadm clrsel"],
  lclog:["racadm lclog view [-n <개수>]","Lifecycle 로그를 봅니다. 설정 변경·펌웨어·로그인 기록이 남습니다.","racadm lclog view -n 5"],
  storage:["racadm storage get <controllers|vdisks|pdisks|enclosures> [-o]","RAID 컨트롤러·가상디스크·물리디스크를 봅니다. -o 는 상세 속성까지.","racadm storage get pdisks -o"],
  racreset:["racadm racreset [soft]","iDRAC만 재시작합니다(서버 OS는 영향 없음). 웹 화면이 멈췄을 때 씁니다.","racadm racreset"],
  techsupreport:["racadm techsupreport collect","TSR(Tech Support Report) 수집 작업을 만듭니다.","racadm techsupreport collect"],
  help:["racadm help [하위명령]","racadm 명령 목록이나 사용법을 봅니다.","racadm help get"],
};
function storageRows(kind){
  const V=(typeof TSR!=="undefined"&&TSR&&TSR.view)?TSR.view:[];
  const cls={controllers:"DCIM_ControllerView",vdisks:"DCIM_VirtualDiskView",pdisks:"DCIM_PhysicalDiskView",enclosures:"DCIM_EnclosureView"}[kind];
  const real=V.filter(v=>v.cls===cls);
  if (real.length) return {real:true, rows:real.map(v=>({fqdd:v.FQDD, props:Object.entries(v).filter(([k,x])=>!/^(cls|InstanceID)$/.test(k) && x!=null && x!=="" && typeof x!=="object").slice(0,14)}))};
  const C="RAID.Integrated.1-1";
  const S={controllers:[{fqdd:C, props:[["Status","Ok"],["Name","PERC H755 Front (Embedded)"],["RollupStatus","Ok"],["FirmwareVersion","(예시)"],["SecurityStatus","Encryption Capable"],["PatrolReadMode","Auto"],["CacheMemorySize","8192 MB"],["CurrentControllerMode","RAID"]]}],
    vdisks:[{fqdd:"Disk.Virtual.0:"+C, props:[["Status","Ok"],["Name","OS"],["State","Online"],["Layout","Raid-1"],["Size","893.75 GB"],["ReadCachePolicy","Read Ahead"],["WriteCachePolicy","Write Back"],["MediaType","SSD"]]}],
    pdisks:[0,1,2,3].map(i=>({fqdd:`Disk.Bay.${i}:Enclosure.Internal.0-1:${C}`, props:[["Status","Ok"],["Name",`Physical Disk 0:1:${i}`],["State",i<2?"Online":"Ready"],["MediaType","SSD"],["BusProtocol","SATA"],["Size","893.75 GB"],["RemainingRatedWriteEndurance",i===1?"92 %":"99 %"],["HotSpareStatus","No"]]})),
    enclosures:[{fqdd:"Enclosure.Internal.0-1:"+C, props:[["Status","Ok"],["Name","BP_PSV 0:1"],["SlotCount","8"]]}]};
  return {real:false, rows:S[kind]};
}
const RAC = {
  help(a){
    if (a[0] && RHELP[a[0].toLowerCase()]){ const h=RHELP[a[0].toLowerCase()]; pre([`${a[0]} -- ${h[1]}`,"","Usage:", ...h[0].split("\n").map(x=>"  "+x),"","Examples:",...h[2].split("\n").map(x=>"  "+x)]); return; }
    pre(["RACADM 하위 명령 (연습용 가상 iDRAC에서 쓸 수 있는 것):",""].concat(Object.entries(RHELP).map(([k,v])=>"  "+k.padEnd(15)+v[1].split(".")[0])).concat(["","racadm help <하위명령> 으로 자세한 사용법을 봅니다."]));
  },
  get(a){
    if (a.includes("-t") || a.includes("-f")){ const j={id:"JID_"+newJid(), kind:"export", name:"Export: System Configuration", status:"Completed", pct:100, msg:"(연습) 설정 내보내기 완료", start:nowStr(), end:nowStr()}; SIM.jobs.push(j); simSave();
      pre([`RAC977: Export configuration XML file operation initiated.`,`Use the "racadm jobqueue view -i ${j.id}" command to view the status of the operation.`]);
      note("SCP(서버 설정 파일) 내보내기입니다. 실제로는 파일이 저장되지만 여기서는 작업만 흉내 냅니다. 이 해설서의 「내 서버 설정 해석기」에 그 파일을 붙여 넣으면 해석해 줍니다."); return; }
    const o=a.find(x=>!x.startsWith("-"));
    if (!o){ tprint("ERROR: 조회할 속성을 적어 주세요. 예) racadm get BIOS.ProcSettings","terr"); return; }
    const P=racParse(o);
    if (P.err){ racErr(P,o); return; }
    if (!P.g){ pre(Object.values(racIndex().groups).filter(g=>g.fq===P.fq).sort((x,y)=>x.base.localeCompare(y.base)).map(g=>g.fq+"."+g.base)); note(`${P.fq} 안의 그룹 목록입니다. 하나를 골라 racadm get ${P.fq}.그룹 으로 내려가세요.`); return; }
    if (P.list){ pre(P.g.idxs.map(i=>gObj(P.g,i))); note(`${P.g.base} 는 번호가 여러 개인 그룹입니다. 예) racadm get ${gObj(P.g,P.g.idxs[1]||P.g.idxs[0])}`); return; }
    if (P.rec){ const na=racNA(P); if (na){ tprint("ERROR: Invalid object name specified.","terr"); note(`${esc(SRV.m)} 에는 이 속성이 없습니다 — ${esc(na.why)}`); return; }
      pre([keyLine(P.g,P.idx), racLine(P,P.rec)]);
      if (P.rec[1]==="E") note(`가능한 값: ${esc((P.rec[3]||[]).join(" | "))}${P.rec[2]?" · # 은 읽기 전용(바꿀 수 없음)":""}`);
      if ((simKey(P) in SIM.pend)) note("Pending Value 는 set 했지만 아직 적용 안 된 값입니다. jobqueue create + 재부팅 후 반영됩니다.");
      return; }
    const recs=P.recs.filter(r=>!racNA({...P,rec:r}));
    pre([keyLine(P.g,P.idx), ...recs.map(r=>racLine(P,r))]);
    note(`${recs.length}개 속성. 줄 앞 # 은 읽기 전용입니다. 하나만 보려면 racadm get ${esc(gObj(P.g,P.idx))}.속성이름`);
  },
  set(a){
    const args=a.filter(x=>!/^--?(nocertwarn)$/i.test(x));
    if (args.length<2){ tprint("ERROR: 사용법 racadm set <속성> <값>  예) racadm set BIOS.ProcSettings.LogicalProc Disabled","terr"); return; }
    const P=racParse(args[0]); let val=args.slice(1).join(" ");
    if (P.err){ racErr(P,args[0]); return; }
    if (!P.rec){ tprint("ERROR: 속성까지 적어야 합니다. 예) racadm set "+esc(args[0])+".속성이름 값","terr"); return; }
    const na=racNA(P); if (na){ tprint("ERROR: Invalid object name specified.","terr"); note(`${esc(SRV.m)} 에는 이 속성이 없습니다`); return; }
    const r=P.rec;
    if (r[2]){ tprint(`ERROR: The object ${esc(objName(P))} is read-only and cannot be modified.`,"terr");
      if (/^iDRAC\.IPv4\.1\.(Address|Netmask|Gateway|DNS\d)$/.test(simKey(P))) note("고정 IP는 iDRAC.IPv4Static 그룹(예: racadm set iDRAC.IPv4Static.Address 192.168.0.130)이나 racadm setniccfg -s 로 바꿉니다.");
      else note("줄 앞에 # 이 붙은 속성은 읽기 전용입니다. 다른 속성이나 화면 설정으로 결정됩니다."); return; }
    if (r[1]==="E"){ const m=(r[3]||[]).find(x=>x.toLowerCase()===val.toLowerCase());
      if (!m){ tprint(`ERROR: Invalid attribute value '${esc(val)}' for ${esc(objName(P))}.`,"terr"); note(`가능한 값: ${esc((r[3]||[]).join(" | "))} — 대소문자까지 정확히 쓰는 습관을 들이세요. Tab 으로 자동완성 됩니다.`); return; }
      if (m!==val) note(`실제 racadm 은 대소문자를 구분합니다. 정확한 값은 ${esc(m)} 입니다.`); val=m; }
    if (r[1]==="I"){ const n=+val, b=r[3]||[]; if (!/^-?\d+$/.test(val) || (b[0]!=null&&n<+b[0]) || (b[1]!=null&&n>+b[1])){ tprint(`ERROR: Invalid attribute value '${esc(val)}'. 범위 ${esc(b[0])}~${esc(b[1])}`,"terr"); return; } }
    const k=simKey(P);
    if (P.fq==="BIOS"){
      SIM.pend[k]=val; simSave();
      pre([keyLine(P.g,P.idx),"Object value modified successfully","",
        "RAC1017: Successfully modified the object value and the change is in",
        "       pending state. To apply modified value, create a configuration",
        "       job and reboot the system. To create the commit and reboot jobs,",
        "       use \"jobqueue\" command. For more information about the \"jobqueue\"",
        "       command, see RACADM help."]);
      note("BIOS 값은 아직 '대기(Pending)'입니다. racadm jobqueue create BIOS.Setup.1-1 -r pwrcycle -s TIME_NOW 로 재부팅해야 적용됩니다.");
    } else {
      SIM.set[k]=val; lcAdd("-","Configuration","Informational",`(연습) ${objName(P)} 값을 ${val} 로 변경`); simSave();
      pre([keyLine(P.g,P.idx),"Object value modified successfully"]);
      note(`${P.fq} 값은 바로 적용됐습니다. racadm get ${esc(objName(P))} 로 확인해 보세요.`);
    }
  },
  jobqueue(a){
    simTick();
    const sub=(a[0]||"view").toLowerCase(), opt=f=>{ const i=a.indexOf(f); return i>=0?a[i+1]:null; };
    if (sub==="view"){
      const id=opt("-i"); const js=id?SIM.jobs.filter(j=>j.id.toLowerCase()===id.toLowerCase()):SIM.jobs;
      if (id && !js.length){ tprint(`ERROR: Invalid Job ID ${esc(id)}.`,"terr"); return; }
      if (!js.length){ pre(["-------------------------JOB QUEUE------------------------","(작업 없음)","----------------------------------------------------------"]); note("아직 만든 작업이 없습니다. BIOS 값을 set 한 뒤 jobqueue create 로 작업을 만듭니다."); return; }
      pre(["-------------------------JOB QUEUE------------------------"].concat(...js.map(j=>[`[Job ID=${j.id}]`,`Job Name=${j.name}`,`Status=${j.status}`,`Scheduled Start Time=[${j.status==="Scheduled"?"Next Reboot":"Now"}]`,`Expiration Time=[Not Applicable]`,`Actual Start Time=[${j.start||"Not Applicable"}]`,`Actual Completion Time=[${j.end||"Not Applicable"}]`,`Message=[${j.msg}]`,`Percent Complete=[${j.pct}]`,"----------------------------------------------------------"])));
      const run=js.find(j=>j.status==="Running"), sch=js.find(j=>j.status==="Scheduled"&&j.kind==="bios");
      if (run) note("아직 Running 입니다. 몇 초 뒤 다시 racadm jobqueue view 를 실행해 보세요 (↑ 키로 이전 명령 불러오기).");
      else if (sch) note("Scheduled = 다음 재부팅을 기다리는 중입니다. reboot (또는 racadm serveraction powercycle) 로 재부팅하면 실행됩니다.");
      return; }
    if (sub==="create"){
      const fq=a[1]; if (!fq || /^-/.test(fq)){ tprint("ERROR: FQDD를 적어 주세요. 예) racadm jobqueue create BIOS.Setup.1-1 -r pwrcycle -s TIME_NOW","terr"); return; }
      if (!/^BIOS\.Setup\.1-1$/i.test(fq)){ tprint(`ERROR: ${esc(fq)}: 연습 환경에서는 BIOS.Setup.1-1 작업만 만들 수 있습니다.`,"terr"); note("RAID·NIC 같은 다른 장치도 실제로는 같은 방식(FQDD)으로 작업을 만듭니다. 예) RAID.Integrated.1-1"); return; }
      const ch={...SIM.pend}; if (!Object.keys(ch).length){ tprint("ERROR: No pending data is present to create a Configuration job.","terr"); note("먼저 racadm set BIOS.… 으로 값을 바꿔 대기(Pending) 값을 만들어야 합니다."); return; }
      if (SIM.jobs.some(j=>j.kind==="bios"&&j.status!=="Completed")){ tprint("ERROR: A configuration job already exists for BIOS.Setup.1-1.","terr"); note("이미 대기 중인 BIOS 작업이 있습니다. jobqueue view 로 확인하거나 jobqueue delete -i JID 로 지운 뒤 다시 만드세요."); return; }
      const r=(opt("-r")||"").toLowerCase(), id="JID_"+newJid();
      if (r && !/^(pwrcycle|graceful|forced)$/.test(r)){ tprint("ERROR: -r 값은 pwrcycle · graceful · forced 중 하나입니다.","terr"); return; }
      const j={id, kind:"bios", name:"Configure: BIOS.Setup.1-1", status:"Scheduled", pct:0, msg:"Task successfully scheduled.", changes:ch, runAt:null};
      SIM.jobs.push(j); const out=["RAC1024: Successfully scheduled a job.",`Verify the job status using "racadm jobqueue view -i ${id}" command.`,`Commit JID = ${id}`];
      if (r){ const rid="RID_"+id.slice(4); SIM.jobs.push({id:rid, kind:"reboot", name:"Reboot: "+(r==="pwrcycle"?"Power cycle":r==="graceful"?"Graceful reboot without forced shutdown":"Graceful reboot with forced shutdown"), status:"Scheduled", pct:0, msg:"Task successfully scheduled."});
        out.push(`Reboot JID = ${rid}`); }
      simSave(); pre(out); if (r) setTimeout(()=>doReboot("job"), 900);
      note(r?"재부팅 작업(RID)이 같이 만들어져 곧 서버가 재시작되고 BIOS 작업이 실행됩니다. jobqueue view 로 Completed 를 확인하세요."
            :"-r 옵션이 없어 작업만 예약(Scheduled)됐습니다. 다음 재부팅 때 적용됩니다. 지금 적용하려면 racadm serveraction powercycle");
      return; }
    if (sub==="delete"){
      const id=opt("-i"); if (a.includes("--all") || (id&&/^JID_CLEARALL/i.test(id))){ const n=SIM.jobs.length; SIM.jobs=[]; SIM.pend={}; simSave(); pre(["RAC1032: Successfully deleted all jobs from the job queue."]); note(`${n}개 작업을 지웠고 대기 중이던 BIOS 변경도 취소됐습니다. JID_CLEARALL 은 꼬인 작업 큐를 정리할 때 씁니다.`); return; }
      if (!id){ tprint("ERROR: -i <JID> 또는 --all 을 적어 주세요","terr"); return; }
      const j=SIM.jobs.find(x=>x.id.toLowerCase()===id.toLowerCase()); if(!j){ tprint(`ERROR: Invalid Job ID ${esc(id)}.`,"terr"); return; }
      SIM.jobs=SIM.jobs.filter(x=>x!==j); simSave(); pre([`RAC1032: ${j.id} job(s) was cancelled by the user.`]); return; }
    tprint(`ERROR: jobqueue 하위 명령은 view · create · delete 입니다.`,"terr");
  },
  serveraction(a){
    const act=(a[0]||"").toLowerCase();
    if (act==="powerstatus"){ pre([`Server Power Status: ${SIM.power}`]); return; }
    if (!/^(powerup|powerdown|powercycle|hardreset|graceshutdown)$/.test(act)){ tprint("ERROR: 사용법 racadm serveraction powerstatus|powerup|powerdown|powercycle|hardreset|graceshutdown","terr"); return; }
    let after=null;
    if (act==="powerup"){ if (SIM.power==="ON"){ tprint("ERROR: Server is already powered ON.","terr"); return; } after=()=>doReboot("poweron"); }
    else if (act==="powerdown"||act==="graceshutdown"){ if (SIM.power==="OFF"){ tprint("ERROR: Server is already powered OFF.","terr"); return; } after=()=>doHalt(act==="graceshutdown"); }
    else { if (SIM.power==="OFF"){ tprint("ERROR: Server is powered OFF. 먼저 powerup 하세요.","terr"); return; } after=()=>doReboot(act==="hardreset"?"hard":"reboot"); }
    lcAdd("-","Audit","Informational",`(연습) serveraction ${act}`); simSave();
    pre(["Server power operation successful"]);
    note({powerup:"전원을 켰습니다.",powerdown:"전원을 강제로 껐습니다(전원 버튼 길게 누름과 같음). OS가 켜져 있으면 데이터가 손상될 수 있어 평소엔 graceshutdown 을 씁니다.",graceshutdown:"OS에 정상 종료를 요청했습니다.",powercycle:"전원을 껐다 켰습니다.",hardreset:"리셋 버튼처럼 즉시 재시작했습니다."}[act]+(SIM.jobs.some(j=>j.kind==="bios"&&j.status!=="Completed")?" 예약된 BIOS 작업이 이번 부팅에서 실행됩니다.":""));
    setTimeout(after, 700);
  },
  getsysinfo(){
    const sv=k=>(typeof TSR!=="undefined"&&TSR&&typeof sysv==="function")?sysv(k):null;
    const v=racGet, dh=v("iDRAC.IPv4.DHCPEnable")==="Enabled"?"1":"0";
    pre(["RAC Information:",`RAC Date/Time           = ${new Date().toString().slice(0,24)}`,`Firmware Version        = ${SRV&&SRV.gen>=17?"1.xx.xx.xx":"7.xx.xx.xx"} (연습용 예시)`,
      `Current IP Address      = ${v("iDRAC.IPv4.Address")}`,`Current IP Gateway      = ${v("iDRAC.IPv4.Gateway")}`,`Current IP Netmask      = ${v("iDRAC.IPv4.Netmask")}`,`DHCP Enabled            = ${dh}`,
      `DNS RAC Name            = ${v("iDRAC.NIC.DNSRacName")}`,"","System Information:",
      `System Model            = PowerEdge ${sv("Model")?String(sv("Model")).replace(/^PowerEdge\s*/,""):(SRV?SRV.m:"R760")}`,
      `System BIOS Version     = ${sv("BIOSVersionString")||"x.x.x (연습용 예시)"}`,`Service Tag             = ${sv("ServiceTag")||"SVCTAG1 (예시)"}`,
      `Host Name               = ${sv("HostName")||""}`,`OS Name                 = ${sv("OSName")||""}`,`Power Status            = ${SIM.power}`]);
    note("모델·서비스태그·iDRAC IP를 한 번에 확인하는 명령입니다. 원격지원 요청 때 가장 먼저 보내는 정보입니다."+(SRV?"":" 모델은 model 명령으로 바꿀 수 있습니다."));
  },
  getversion(){
    const sv=k=>(typeof TSR!=="undefined"&&TSR&&typeof sysv==="function")?sysv(k):null;
    pre([` Bios Version                     = ${sv("BIOSVersionString")||"x.x.x"}`,` iDRAC Version                    = ${sv("LifecycleControllerVersion")||(SRV&&SRV.gen>=17?"1.xx.xx.xx":"7.xx.xx.xx")}`,` Lifecycle Controller Version     = ${sv("LifecycleControllerVersion")||(SRV&&SRV.gen>=17?"1.xx.xx.xx":"7.xx.xx.xx")}`]);
    note(sv("BIOSVersionString")?"TSR에서 읽은 실제 버전입니다.":"연습용 예시 버전입니다. TSR을 넣으면 그 서버의 실제 버전이 나옵니다. 펌웨어 업데이트 전후로 꼭 확인하는 명령입니다.");
  },
  getniccfg(){
    const v=racGet, en=x=>x==="Enabled"?"1":"0";
    pre(["IPv4 settings:",`NIC Enabled        = ${en(v("iDRAC.NIC.Enable"))}`,`IPv4 Enabled       = ${en(v("iDRAC.IPv4.Enable"))}`,`DHCP Enabled       = ${en(v("iDRAC.IPv4.DHCPEnable"))}`,
      `IP Address         = ${v("iDRAC.IPv4.Address")}`,`Subnet Mask        = ${v("iDRAC.IPv4.Netmask")}`,`Gateway            = ${v("iDRAC.IPv4.Gateway")}`,"","LOM Status:",`NIC Selection      = ${v("iDRAC.NIC.Selection")||"Dedicated"}`]);
    note("iDRAC 자체의 네트워크입니다(서버 OS의 IP와 별개). 자세히 보려면 racadm get iDRAC.IPv4");
  },
  setniccfg(a){
    if (a[0]==="-d"){ SIM.set["iDRAC.IPv4.1.DHCPEnable"]="Enabled"; simSave(); pre(["DHCP is now ENABLED"]); note("DHCP로 바뀌면 iDRAC IP가 달라질 수 있어 원격 접속이 끊길 수 있습니다."); return; }
    if (a[0]==="-s" && a.length>=4){ const ip=/^\d{1,3}(\.\d{1,3}){3}$/; if(!a.slice(1,4).every(x=>ip.test(x))){ tprint("ERROR: IP 형식이 올바르지 않습니다. 예) racadm setniccfg -s 192.168.0.130 255.255.255.0 192.168.0.1","terr"); return; }
      Object.assign(SIM.set,{"iDRAC.IPv4.1.DHCPEnable":"Disabled","iDRAC.IPv4Static.1.Address":a[1],"iDRAC.IPv4Static.1.Netmask":a[2],"iDRAC.IPv4Static.1.Gateway":a[3],"iDRAC.IPv4.1.Address":a[1],"iDRAC.IPv4.1.Netmask":a[2],"iDRAC.IPv4.1.Gateway":a[3]}); simSave();
      pre(["Static IP configuration enabled and modified successfully"]); note("실제 장비라면 이 순간 iDRAC 주소가 바뀌어 지금 접속이 끊깁니다. 원격에서 바꿀 땐 새 IP로 다시 접속할 수 있는지 먼저 확인하세요."); return; }
    tprint("ERROR: 사용법 racadm setniccfg -s <IP> <마스크> <게이트웨이> | -d","terr");
  },
  getsel(a){
    let rows = (typeof TSR!=="undefined"&&TSR&&TSR.sel&&TSR.sel.length&&!SIM.selClr) ? TSR.sel.map(x=>({...x})) :
      SIM.selClr ? [{rec:"1",time:nowStr(),src:"system",sev:"Ok",msg:"Log cleared."}] :
      [{rec:"1",time:"2026-12-01 09:12:03",src:"system",sev:"Ok",msg:"Log cleared."},{rec:"2",time:"2026-12-08 02:41:17",src:"system",sev:"Critical",msg:"Power supply redundancy is lost."},{rec:"3",time:"2026-12-08 02:44:50",src:"system",sev:"Ok",msg:"The power supplies are redundant."}];
    if (a.includes("-i")){ pre([`Total Records: ${rows.length}`]); return; }
    pre(rows.flatMap(r=>["-------------------------------------------------------------------------------",`Record:      ${r.rec}`,`Date/Time:   ${r.time}`,`Source:      ${r.src}`,`Severity:    ${r.sev}`,`Description: ${r.msg}`]).concat(["-------------------------------------------------------------------------------"]));
    note((typeof TSR!=="undefined"&&TSR&&TSR.sel&&TSR.sel.length&&!SIM.selClr)?"TSR에서 읽은 실제 SEL입니다.":"연습용 예시 SEL입니다. Severity 가 Critical 인 줄부터 보세요. 예) racadm getsel | grep -i critical");
  },
  clrsel(){ SIM.selClr=true; simSave(); pre(["The SEL was cleared successfully."]); note("실무에서는 장애 원인을 다 확인하고 TSR을 받아 둔 다음에만 지웁니다."); },
  lclog(a){
    if ((a[0]||"").toLowerCase()!=="view"){ tprint("ERROR: 사용법 racadm lclog view [-n 개수]","terr"); return; }
    const i=a.indexOf("-n"), n=i>=0?Math.max(1,parseInt(a[i+1])||10):10;
    const real=(typeof TSR!=="undefined"&&TSR&&TSR.lc)?TSR.lc:[];
    const base=real.length?real:[{seq:"1002",id:"USR0030",cat:"Audit",sev:"Informational",msg:"Successfully logged in using root, from 192.168.0.10 and SSH.",time:"2026-12-14T09:00:12"}];
    const rows=[...SIM.lc, ...base].slice(0,n);
    pre(rows.flatMap(r=>[`SeqNumber       = ${r.seq}`,`Message ID      = ${r.id||"-"}`,`Category        = ${r.cat}`,`Severity        = ${r.sev}`,`Timestamp       = ${r.time}`,`Message         = ${r.msg}`,"--------------------------------------------------------------------------------"]));
    note((real.length?"TSR의 실제 Lifecycle 로그 + ":"")+"이 셸에서 바꾼 설정도 (연습) 표시로 기록됩니다. 누가 언제 무엇을 바꿨는지 추적할 때 봅니다.");
  },
  storage(a){
    if ((a[0]||"").toLowerCase()!=="get" || !/^(controllers|vdisks|pdisks|enclosures)$/i.test(a[1]||"")){ tprint("ERROR: 사용법 racadm storage get controllers|vdisks|pdisks|enclosures [-o]","terr"); return; }
    const kind=a[1].toLowerCase(), r=storageRows(kind), o=a.includes("-o");
    pre(o ? r.rows.flatMap(x=>[x.fqdd, ...x.props.map(([k,v])=>"   "+String(k).padEnd(33)+"= "+v), ""]) : r.rows.map(x=>x.fqdd));
    note((r.real?"TSR의 실제 장치 목록입니다. ":"연습용 예시 장치입니다. ")+(o?"State 가 Online/Ready 가 아니거나 Status 가 Ok 가 아니면 점검 대상입니다.":"-o 를 붙이면 상태·용량 등 상세 속성이 나옵니다."));
  },
  racreset(){ pre(["RAC reset operation initiated successfully. It may take a few","minutes for the RAC to come online again."]); note("iDRAC만 재시작합니다. 서버(OS)는 꺼지지 않습니다. 실제 장비에서는 1~3분 동안 iDRAC 접속이 끊깁니다."); },
  techsupreport(a){ if ((a[0]||"").toLowerCase()!=="collect"){ tprint("ERROR: 사용법 racadm techsupreport collect","terr"); return; }
    const id="JID_"+newJid(); SIM.jobs.push({id, kind:"tsr", name:"SupportAssist Collection", status:"Completed", pct:100, msg:"(연습) The SupportAssist Collection Operation is completed successfully.", start:nowStr(), end:nowStr()}); simSave();
    pre([`RAC1066: Collecting Tech Support Report data. Job ID = ${id}`]); note("실제로는 몇 분 걸리고, 끝나면 techsupreport export 로 파일을 받습니다. 그 zip 을 상단 「내 서버 (TSR)」에 넣으면 이 해설서가 분석합니다."); },
  getconfig(){ tprint("ERROR: getconfig 는 예전 방식입니다. 지금은 racadm get 을 씁니다.","terr"); note("예) racadm get iDRAC.NIC"); },
};
RAC.config=RAC.getconfig;
function racErr(P,o){
  if (P.err==="fq") { tprint(`ERROR: Invalid object name specified: ${esc(o)}`,"terr"); note("맨 앞은 BIOS · iDRAC · System · LifecycleController 중 하나입니다. Tab 으로 자동완성 해 보세요."); }
  else if (P.err==="grp") { tprint(`ERROR: Invalid group name specified: ${esc(o)}`,"terr"); note(`그룹 목록은 racadm get ${esc(P.fq)}`); }
  else if (P.err==="idx") { tprint(`ERROR: Invalid index specified: ${esc(o)}`,"terr"); note(`이 그룹의 번호: ${esc(P.g.idxs.join(", "))}`); }
  else if (P.err==="needidx") { tprint(`ERROR: Index is required for the group ${esc(P.g.base)}.`,"terr"); note(`${esc(P.g.base)} 는 번호가 있는 그룹입니다. 예) racadm get ${esc(gObj(P.g,P.g.idxs[1]||P.g.idxs[0]))}`); }
  else { tprint(`ERROR: Invalid object name specified: ${esc(o)}`,"terr"); note(`속성 목록은 racadm get ${esc(gObj(P.g,P.idx))} — 이름은 Tab 으로 자동완성 됩니다.`); }
}
var RAC_REMOTE_TOLD=false;
CMDS.racadm=function(args){
  simTick();
  let a=args.filter(x=>x!=="--nocertwarn"); const n0=a.length;
  while (/^-(r|u|p|i)$/.test(a[0]||"")){ a.splice(0, a[0]==="-i"?1:2); }
  if (a.length!==n0 && !RAC_REMOTE_TOLD){ RAC_REMOTE_TOLD=true; note("원격 racadm(-r IP -u 사용자 -p 암호) 형식입니다. 연습 환경은 접속 정보를 쓰지 않으니 실제 암호는 입력하지 마세요."); }
  const sub=(a[0]||"help").toLowerCase();
  if (!RAC[sub]){ tprint(`ERROR: Invalid subcommand specified: ${esc(a[0])}`,"terr"); note("racadm help 로 쓸 수 있는 하위 명령을 보세요."); return; }
  RAC[sub](a.slice(1));
};
function racComplete(v, word){
  const tk=tokenize(v.replace(/^\s*sudo\s+/,"")); const endsSp=/\s$/.test(v); const pos=endsSp?tk.length:tk.length-1;
  const subs=Object.keys(RAC);
  if (pos===1) return subs.filter(s=>s.startsWith(word.toLowerCase())).map(s=>({full:s+" ", show:s}));
  const sub=(tk[1]||"").toLowerCase();
  const lst=(arr)=>arr.filter(x=>x.toLowerCase().startsWith(word.toLowerCase())).map(x=>({full:x+" ", show:x}));
  if (sub==="help" && pos===2) return lst(subs);
  if (sub==="jobqueue" && pos===2) return lst(["view","create","delete"]);
  if (sub==="jobqueue" && pos===3 && (tk[2]||"").toLowerCase()==="create") return lst(["BIOS.Setup.1-1"]);
  if (sub==="jobqueue" && /^(-i)$/.test(tk[pos-1]||"")) return lst(SIM.jobs.map(j=>j.id));
  if (sub==="jobqueue" && tk[pos-1]==="-r") return lst(["pwrcycle","graceful","forced"]);
  if (sub==="jobqueue" && tk[pos-1]==="-s") return lst(["TIME_NOW"]);
  if (sub==="serveraction" && pos===2) return lst(["powerstatus","powerup","powerdown","powercycle","hardreset","graceshutdown"]);
  if (sub==="storage" && pos===2) return lst(["get"]);
  if (sub==="storage" && pos===3) return lst(["controllers","vdisks","pdisks","enclosures"]);
  if (sub==="lclog" && pos===2) return lst(["view"]);
  if (sub==="techsupreport" && pos===2) return lst(["collect"]);
  if ((sub==="get"||sub==="set") && pos===2){
    const I=racIndex(), t=word.split("."), fqs=Object.keys(RACSCHEMA);
    if (t.length===1) return fqs.filter(f=>f.toLowerCase().startsWith(t[0].toLowerCase())).map(f=>({full:f+".", show:f}));
    const fq=fqs.find(f=>f.toLowerCase()===t[0].toLowerCase()); if(!fq) return [];
    if (t.length===2) return Object.values(I.groups).filter(g=>g.fq===fq && g.base.toLowerCase().startsWith(t[1].toLowerCase())).map(g=>({full:fq+"."+g.base+".", show:g.base+(g.multi?"[.번호]":"")}));
    const g=I.groups[(fq+"."+t[1]).toLowerCase()]; if(!g) return [];
    let idx=g.idxs[0], ai=2;
    if (g.multi){ if (t.length===3) return g.idxs.filter(i=>i.startsWith(t[2])).map(i=>({full:`${fq}.${g.base}.${i}.`, show:i})); idx=t[2]; ai=3; if(!g.insts[idx]) return []; }
    else if (/^\d+$/.test(t[2]) && t.length>3){ idx=t[2]; ai=3; }
    const pfx=t.slice(0,ai).map((x,i)=>i===0?fq:i===1?g.base:x).join(".")+".";
    return g.insts[idx].filter(r=>r[0].toLowerCase().startsWith((t[ai]||"").toLowerCase())).map(r=>({full:pfx+r[0]+(sub==="set"?" ":""), show:r[0]}));
  }
  if (sub==="set" && pos===3){ const P=racParse(tk[2]); if (P.rec && P.rec[1]==="E") return lst(P.rec[3]||[]); }
  return [];
}
