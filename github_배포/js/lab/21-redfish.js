/* ===================== 터미널 실습 9: Redfish (curl 로 iDRAC REST API) ===================== */
/* 근거: DMTF Redfish 표준 스키마(ServiceRoot·ComputerSystem·Bios·Thermal·Power·LogEntry)와 Dell iDRAC Redfish API Guide
   (/Systems/System.Embedded.1, /Bios/Settings PATCH, /Managers/iDRAC.Embedded.1/Jobs POST, ComputerSystem.Reset).
   실제 응답은 항목이 훨씬 많고 @odata.type 의 버전 숫자는 펌웨어마다 다르다. 여기서는 자주 쓰는 항목만 보여 준다. */
const RF = "/redfish/v1", RF_SYS = RF+"/Systems/System.Embedded.1", RF_MGR = RF+"/Managers/iDRAC.Embedded.1", RF_CH = RF+"/Chassis/System.Embedded.1";
const rfId = p => ({"@odata.id":p});
const rfMsg = (id, msg, sev, res) => ({"@Message.ExtendedInfo":[{Message:msg, MessageArgs:[], MessageId:id, RelatedProperties:[], Resolution:res||"None", Severity:sev||"Informational"}]});
const rfErr = (code, msg, id, res) => ({error:{"@Message.ExtendedInfo":[{Message:msg, MessageArgs:[], MessageId:id, RelatedProperties:[], Resolution:res||"None", Severity:"Warning"}], code, message:"A general error has occurred. See ExtendedInfo for more information"}});
const rfHealth = v => /crit|fail/i.test(v||"") ? "Critical" : /warn|non-crit|degrad/i.test(v||"") ? "Warning" : "OK";
function rfBiosAttrs(){ const o={}; Object.entries(RACSCHEMA.BIOS).forEach(([g,recs])=>recs.forEach(r=>{ const P=racParse(`BIOS.${g}.${r[0]}`); if (P&&P.rec&&!racNA(P)) o[r[0]]=racVal(P); })); return o; }
function rfJob(j){ const type = j.fw?"FirmwareUpdate" : j.scp?"ImportConfiguration" : /^Export/.test(j.name)?"ExportConfiguration" : /Import Server/.test(j.name)?"ImportConfiguration" : j.kind==="reboot"?"RebootNoForce" : "BIOSConfiguration";
  const mid=(String(j.msg||"").match(/^([A-Z]+\d+):/)||[])[1]||"";
  return {"@odata.id":`${RF_MGR}/Jobs/${j.id}`, "@odata.type":"#DellJob.v1_x_x", Id:j.id, Name:j.name, JobState:j.status, JobType:type, Message:String(j.msg||"").replace(/^[A-Z]+\d+:\s*/,""), MessageId:mid, PercentComplete:j.pct||0, StartTime:j.start||"TIME_NOW", CompletionTime:j.end||null, EndTime:"TIME_NA"}; }
function rfGet(path){
  const S=SENS(), st=S.st||{}, cpu=cpuInfo(), H=typeof chassisHealth==="function"?worst(chassisHealth().map(x=>x[1])):"Ok";
  const R = {
    [RF]: {"@odata.id":RF, "@odata.type":"#ServiceRoot.v1_x_x", Id:"RootService", Name:"Root Service", Product:"Integrated Dell Remote Access Controller", Vendor:"Dell", RedfishVersion:"1.x.x",
      Systems:rfId(RF+"/Systems"), Chassis:rfId(RF+"/Chassis"), Managers:rfId(RF+"/Managers"), UpdateService:rfId(RF+"/UpdateService"), AccountService:rfId(RF+"/AccountService"), SessionService:rfId(RF+"/SessionService"), EventService:rfId(RF+"/EventService")},
    [RF+"/Systems"]: {"@odata.id":RF+"/Systems", Name:"Computer System Collection", Members:[rfId(RF_SYS)], "Members@odata.count":1},
    [RF_SYS]: {"@odata.id":RF_SYS, "@odata.type":"#ComputerSystem.v1_x_x", Id:"System.Embedded.1", Name:"System", Manufacturer:"Dell Inc.", Model:"PowerEdge "+MODEL(), SKU:SVCTAG(),
      BiosVersion:(SIM.fw&&SIM.fw.bios)||((typeof TSR!=="undefined"&&TSR&&typeof sysv==="function"&&sysv("BIOSVersionString"))||"x.x.x"), HostName:(typeof ismRun==="function"&&ismRun())?"dell-server":"",
      PowerState:SIM.power==="ON"?"On":"Off", Status:{Health:rfHealth(H), HealthRollup:rfHealth(H), State:"Enabled"},
      ProcessorSummary:{Count:cpu.sockets, Model:cpu.model, LogicalProcessorCount:cpu.cores*cpu.sockets*cpu.tpc, Status:{Health:"OK"}}, MemorySummary:{TotalSystemMemoryGiB:512, Status:{Health:rfHealth(st.mem)}},
      Bios:rfId(RF_SYS+"/Bios"), Processors:rfId(RF_SYS+"/Processors"), Memory:rfId(RF_SYS+"/Memory"), Storage:rfId(RF_SYS+"/Storage"),
      Actions:{"#ComputerSystem.Reset":{target:RF_SYS+"/Actions/ComputerSystem.Reset", "ResetType@Redfish.AllowableValues":["On","ForceOff","ForceRestart","GracefulRestart","GracefulShutdown","PushPowerButton","Nmi","PowerCycle"]}}},
    [RF_SYS+"/Bios"]: {"@odata.id":RF_SYS+"/Bios", "@odata.type":"#Bios.v1_x_x", Id:"Bios", Name:"BIOS Configuration Current Settings", Attributes:rfBiosAttrs(), "@Redfish.Settings":{SettingsObject:rfId(RF_SYS+"/Bios/Settings")}},
    [RF_SYS+"/Bios/Settings"]: {"@odata.id":RF_SYS+"/Bios/Settings", Id:"Settings", Name:"BIOS Configuration Pending Settings", Attributes:Object.fromEntries(Object.entries(SIM.pend).filter(([k])=>/^BIOS\./.test(k)).map(([k,v])=>[k.split(".").pop(),v]))},
    [RF+"/Managers"]: {"@odata.id":RF+"/Managers", Name:"Manager Collection", Members:[rfId(RF_MGR)], "Members@odata.count":1},
    [RF_MGR]: {"@odata.id":RF_MGR, "@odata.type":"#Manager.v1_x_x", Id:"iDRAC.Embedded.1", Name:"Manager", ManagerType:"BMC", Model:(SRV&&SRV.gen>=17)?"iDRAC10":"iDRAC9",
      FirmwareVersion:(SIM.fw&&SIM.fw.idrac)||(SRV&&SRV.gen>=17?"1.xx.xx.xx":"7.xx.xx.xx"), Status:{Health:"OK", State:"Enabled"}, Jobs:rfId(RF_MGR+"/Jobs"), LogServices:rfId(RF_MGR+"/LogServices")},
    [RF_MGR+"/Jobs"]: {"@odata.id":RF_MGR+"/Jobs", Name:"JobQueue", Members:SIM.jobs.map(j=>rfId(`${RF_MGR}/Jobs/${j.id}`)), "Members@odata.count":SIM.jobs.length},
    [RF_MGR+"/LogServices/Sel/Entries"]: (()=>{ const rows=typeof selRows==="function"?selRows():[]; return {"@odata.id":RF_MGR+"/LogServices/Sel/Entries", Name:"Log Entry Collection",
      Members:rows.slice().reverse().slice(0,20).map(r=>({"@odata.id":`${RF_MGR}/LogServices/Sel/Entries/${r.rec}`, Id:r.rec, EntryType:"SEL", Created:r.time, Message:r.msg, Severity:rfHealth(r.sev)})), "Members@odata.count":rows.length}; })(),
    [RF+"/Chassis"]: {"@odata.id":RF+"/Chassis", Name:"Chassis Collection", Members:[rfId(RF_CH)], "Members@odata.count":1},
    [RF_CH]: {"@odata.id":RF_CH, "@odata.type":"#Chassis.v1_x_x", Id:"System.Embedded.1", Name:"Computer System Chassis", ChassisType:"RackMount", Model:"PowerEdge "+MODEL(), SKU:SVCTAG(), PowerState:SIM.power==="ON"?"On":"Off",
      IntrusionSensor:/open/i.test(st.door||"")||st.door==="Critical"?"HardwareIntrusion":"Normal", Status:{Health:rfHealth(H), State:"Enabled"}, Thermal:rfId(RF_CH+"/Thermal"), Power:rfId(RF_CH+"/Power")},
    [RF_CH+"/Thermal"]: {"@odata.id":RF_CH+"/Thermal", "@odata.type":"#Thermal.v1_x_x", Id:"Thermal", Name:"Thermal",
      Temperatures:[["System Board Inlet Temp",S.inlet,st.inlet],["System Board Exhaust Temp",S.exhaust,st.exhaust],["CPU1 Temp",S.cpu[0],(st.cpu||[])[0]],["CPU2 Temp",S.cpu[1],(st.cpu||[])[1]]].map(([n,v,h])=>({Name:n, ReadingCelsius:v, Status:{Health:rfHealth(h), State:"Enabled"}})),
      Fans:S.fans.map((v,i)=>({Name:`System Board Fan${i+1}A`, Reading:v, ReadingUnits:"RPM", Status:{Health:rfHealth((st.fans||[])[i]), State:"Enabled"}}))},
    [RF_CH+"/Power"]: {"@odata.id":RF_CH+"/Power", "@odata.type":"#Power.v1_x_x", Id:"Power", Name:"Power",
      PowerControl:[{Name:"System Power Control", PowerConsumedWatts:S.watt}], PowerSupplies:[0,1].map(i=>({Name:`PS${i+1} Status`, Status:{Health:rfHealth((st.ps||[])[i]), State:"Enabled"}}))},
  };
  const jm=path.match(/^\/redfish\/v1\/Managers\/iDRAC\.Embedded\.1\/(?:Oem\/Dell\/)?Jobs\/(JID_\w+|RID_\w+)$/i);
  if (jm){ const j=SIM.jobs.find(x=>x.id.toLowerCase()===jm[1].toLowerCase()); return j?rfJob(j):null; }
  return R[path]||null;
}
function rfReq(method, path, body){
  path=path.replace(/\?.*$/,"").replace(/\/+$/,"")||RF; method=method.toUpperCase();
  const nf = () => ({code:404, body:rfErr("Base.1.x.GeneralError", `The resource at the URI '${path}' was not found.`, "Base.1.x.ResourceMissingAtURI", "Place a valid resource at the URI or correct the URI and resubmit the request.")});
  if (method==="GET"){ if (typeof simTick==="function") simTick(); const b=rfGet(path); return b?{code:200, body:b}:nf(); }
  let d=null; if (body!=null){ try{ d=JSON.parse(body); }catch(e){ return {code:400, body:rfErr("Base.1.x.GeneralError","The request body submitted was malformed JSON and could not be parsed by the receiving service.","Base.1.x.MalformedJSON","Ensure that the request body is valid JSON and resubmit the request.")}; } }
  if (method==="PATCH" && path===RF_SYS+"/Bios/Settings"){
    const A=d&&d.Attributes; if (!A||typeof A!=="object") return {code:400, body:rfErr("Base.1.x.GeneralError","(연습) 본문에 {\"Attributes\":{이름:값}} 이 필요합니다.","Base.1.x.PropertyMissing")};
    const bad=[]; const set={};
    Object.entries(A).forEach(([n,v])=>{ const g=Object.keys(RACSCHEMA.BIOS).find(g=>RACSCHEMA.BIOS[g].some(r=>r[0]===n)); const P=g&&racParse(`BIOS.${g}.${n}`);
      if (!P||!P.rec||racNA(P)) bad.push(`${n}: 없는 속성`); else if (P.rec[2]) bad.push(`${n}: 읽기 전용`); else if (P.rec[1]==="E"&&P.rec[3]&&!P.rec[3].includes(String(v))) bad.push(`${n}=${v}: 허용값 ${P.rec[3].join(", ")}`); else set[simKey(P)]=String(v); });
    if (bad.length) return {code:400, body:rfErr("Base.1.x.GeneralError",`(연습) 잘못된 BIOS 값: ${bad.join(" · ")}`,"Base.1.x.PropertyValueNotInList")};
    if (SIM.jobs.some(j=>j.kind==="bios"&&j.status!=="Completed")) return {code:400, body:rfErr("Base.1.x.GeneralError","(연습) 이미 예약된 BIOS 작업이 있어 값을 바꿀 수 없습니다. 작업을 지우거나 재부팅으로 끝낸 뒤 다시 하세요.","IDRAC.x.SYS011")};
    Object.assign(SIM.pend, set); simSave();
    return {code:200, body:rfMsg("Base.1.x.Success","The request completed successfully.","OK"), hint:`BIOS 값 ${Object.keys(set).length}개가 대기(Pending) 상태가 됐습니다(racadm set 과 같음). 적용하려면 Jobs 에 BIOS 작업을 만들고 재부팅합니다.`}; }
  if (method==="POST" && /^\/redfish\/v1\/Managers\/iDRAC\.Embedded\.1\/(Oem\/Dell\/)?Jobs$/i.test(path)){
    if (!d||!/Bios\/Settings$/.test(d.TargetSettingsURI||"")) return {code:400, body:rfErr("Base.1.x.GeneralError","(연습) 본문에 {\"TargetSettingsURI\":\"/redfish/v1/Systems/System.Embedded.1/Bios/Settings\"} 가 필요합니다.","Base.1.x.PropertyMissing")};
    const ch=Object.fromEntries(Object.entries(SIM.pend).filter(([k])=>/^BIOS\./.test(k)));
    if (!Object.keys(ch).length) return {code:400, body:rfErr("Base.1.x.GeneralError","(연습) 대기(Pending) 중인 BIOS 값이 없어 작업을 만들 수 없습니다. 먼저 Bios/Settings 에 PATCH 하세요.","IDRAC.x.SYS030")};
    if (SIM.jobs.some(j=>j.kind==="bios"&&j.status!=="Completed")) return {code:400, body:rfErr("Base.1.x.GeneralError","(연습) 이미 예약된 BIOS 작업이 있습니다.","IDRAC.x.SYS011")};
    const id="JID_"+newJid(); SIM.jobs.push({id, kind:"bios", name:"Configure: BIOS.Setup.1-1", status:"Scheduled", pct:0, msg:"Task successfully scheduled.", changes:ch, runAt:null}); simSave();
    return {code:200, headers:[`Location: ${RF_MGR}/Jobs/${id}`], body:rfMsg("Base.1.x.Success","The request completed successfully.","OK"), hint:`BIOS 작업 ${id} 가 만들어졌습니다(Scheduled). 응답 헤더 Location 에 작업 주소가 있습니다(-i 로 보임). 이제 ComputerSystem.Reset 으로 재부팅하면 적용됩니다.`, jid:id}; }
  if (method==="POST" && path===RF_SYS+"/Actions/ComputerSystem.Reset"){
    const t=d&&d.ResetType, ok=["On","ForceOff","ForceRestart","GracefulRestart","GracefulShutdown","PushPowerButton","Nmi","PowerCycle"];
    if (!ok.includes(t)) return {code:400, body:rfErr("Base.1.x.GeneralError",`The value '${t}' for the property ResetType is not in the list of acceptable values.`,"Base.1.x.ActionParameterValueNotInList","Choose a value from the enumeration list that the implementation can support and resubmit the request if the operation failed.")};
    if (t==="On"){ if (SIM.power==="ON") return {code:409, body:rfErr("Base.1.x.GeneralError","(연습) 서버가 이미 켜져 있습니다.","IDRAC.x.RAC0508")}; setTimeout(()=>doReboot("poweron"),600); }
    else if (SIM.power==="OFF") return {code:409, body:rfErr("Base.1.x.GeneralError","(연습) 서버가 꺼져 있습니다. 먼저 ResetType On 으로 켜세요.","IDRAC.x.RAC0508")};
    else if (t==="ForceOff"||t==="GracefulShutdown"||t==="PushPowerButton") setTimeout(()=>doHalt(t!=="ForceOff"),600);
    else if (t==="Nmi") { lcAdd("-","Audit","Informational","(연습) NMI 를 보냈습니다."); simSave(); return {code:204, hint:"NMI(진단 인터럽트)를 보냈습니다. OS 가 멈췄을 때 메모리 덤프를 받으려고 씁니다."}; }
    else setTimeout(()=>doReboot(t==="ForceRestart"?"hard":"job"),600);
    lcAdd("-","Audit","Informational",`(연습) Redfish ComputerSystem.Reset ${t}`); simSave();
    return {code:204, hint:`204 No Content = 성공(본문 없음). ${t} 를 실행합니다.`}; }
  if (rfGet(path)) return {code:405, body:rfErr("Base.1.x.GeneralError",`(연습) ${path} 에는 ${method} 를 쓸 수 없습니다.`,"Base.1.x.ActionNotSupported")};
  return nf();
}
const RF_STATUS = {200:"OK",204:"No Content",400:"Bad Request",401:"Unauthorized",404:"Not Found",405:"Method Not Allowed",409:"Conflict"};
CMDS.curl=function(a){
  const opt=(...f)=>{ for (const x of f){ const i=a.indexOf(x); if (i>=0) return a[i+1]; } return null; };
  const url=a.find(x=>/^https?:\/\//i.test(x)); if (!url){ ERRF=true; tprint("curl: (2) no URL specified","terr"); note("예) curl -k -u root:암호 https://"+esc(IDRAC_IP())+"/redfish/v1/Systems/System.Embedded.1"); return; }
  const m=url.match(/^(https?):\/\/([^\/:]+)(?::\d+)?(\/[^\s]*)?$/i); const host=m&&m[2], ip=IDRAC_IP();
  if (!m || !(host===ip || /^idrac/i.test(host))){ ERRF=true; tprint(`curl: (7) Failed to connect to ${esc(host||url)} port 443 after 3 ms: Couldn't connect to server`,"terr"); note(`(연습) 이 서버에서 Redfish 로 접속할 수 있는 곳은 iDRAC(${esc(ip)})뿐입니다.`); return; }
  if (/^http$/i.test(m[1])){ ERRF=true; tprint(`curl: (7) Failed to connect to ${esc(host)} port 80 after 2 ms: Couldn't connect to server`,"terr"); note("Redfish 는 https 만 씁니다."); return; }
  if (!a.some(x=>/^(-k|--insecure)$/.test(x)||/^-[a-zA-Z]*k[a-zA-Z]*$/.test(x))){ ERRF=true; printLines(["curl: (60) SSL certificate problem: self-signed certificate","More details here: https://curl.se/docs/sslcerts.html","","curl failed to verify the legitimacy of the server and therefore could not","establish a secure connection to it. To learn more about this situation and","how to fix it, please visit the web page mentioned above."]); note("iDRAC 은 공장 기본 인증서(자체 서명)를 써서 curl 이 거부합니다. 연습·사내망에서는 -k(인증서 검사 생략)를 붙입니다. 운영에서는 회사 인증서를 iDRAC 에 넣는 것이 정석입니다."); return; }
  const path=(m[3]||"/").replace(/^\/$/,"/");
  if (!/^\/redfish(\/|$)/.test(path)){ ERRF=true; tprint("(연습) 이 실습은 /redfish/v1 아래 주소만 다룹니다.","terr"); return; }
  const u=opt("-u","--user"); const user=u?u.split(":")[0]:null;
  const out=[], inc=a.some(x=>x==="--include"||/^-[a-zA-Z]*i[a-zA-Z]*$/.test(x));
  const okUser = user && (user===(racGet("iDRAC.Users.2.UserName")||"root")) && u.includes(":") && u.split(":")[1].length>0;
  if (path.replace(/\/$/,"")!=="/redfish/v1" && path!=="/redfish" && !okUser){
    const b=rfErr("Base.1.x.GeneralError","Unable to complete the operation because an invalid username and/or password is entered, and therefore authentication failed.","IDRAC.2.x.SYS415","Enter valid user name and password and retry the operation.");
    if (inc) out.push("HTTP/1.1 401 Unauthorized","WWW-Authenticate: Basic realm=\"RedfishService\"","");
    printLines(out.concat(JSON.stringify(b,null,2).split("\n"))); ERRF=true;
    note(!u?"사용자 이름과 암호가 없어 거절됐습니다(401). -u 사용자:암호 를 붙이세요. 서비스 루트(/redfish/v1)만 로그인 없이 볼 수 있습니다.":`(연습) 계정이 맞지 않습니다. iDRAC 사용자는 ${esc(racGet("iDRAC.Users.2.UserName")||"root")} 입니다. 여기는 연습 화면이라 암호 칸에는 아무 글자나 넣으세요 — 실제 암호는 절대 입력하지 마세요.`); return; }
  const meth=(opt("-X","--request")||(a.some(x=>/^(-d|--data|--data-raw)$/.test(x))?"POST":"GET")), body=opt("-d","--data","--data-raw");
  if (body!=null && !a.some((x,i)=>/^(-H|--header)$/.test(x)&&/content-type:\s*application\/json/i.test(a[i+1]||""))) note("Redfish 에 본문(-d)을 보낼 때는 -H 'Content-Type: application/json' 을 함께 붙이는 것이 정석입니다.");
  const r=rfReq(meth, path, body);
  if (inc) out.push(`HTTP/1.1 ${r.code} ${RF_STATUS[r.code]||""}`, ...(r.body?["Content-Type: application/json;odata.metadata=minimal;charset=utf-8","OData-Version: 4.0"]:[]), ...(r.headers||[]), "");
  if (r.body) out.push(...JSON.stringify(r.body,null,2).split("\n"));
  if (out.length) printLines(out);
  if (r.code>=400) ERRF=true;
  if (r.hint) note(esc(r.hint)); else if (r.code===200 && meth==="GET") note(rfNote(path));
};
function rfNote(p){
  if (p.replace(/\/$/,"")==="/redfish/v1") return "서비스 루트입니다. 여기서 Systems(서버) · Managers(iDRAC) · Chassis(본체·센서) 로 내려갑니다. 각 줄의 @odata.id 가 다음 주소입니다.";
  if (p===RF_SYS) return "서버 요약입니다. 모델·서비스태그(SKU)·전원·상태를 한 번에 봅니다. 필요한 값만: | jq .PowerState";
  if (p===RF_SYS+"/Bios") return "BIOS 현재 값 전체입니다. 하나만 보려면: | jq .Attributes.LogicalProc";
  if (/Thermal$/.test(p)) return "온도·팬 센서입니다. 모니터링 서버가 주기적으로 가져가는 주소입니다.";
  if (/Jobs\/JID_/.test(p)) return "작업 상태입니다. JobState 가 Completed 가 될 때까지 다시 조회합니다(racadm jobqueue view -i 와 같음).";
  return "(연습) 실제 응답은 항목이 훨씬 많습니다. @odata.type 의 버전 숫자는 펌웨어마다 다릅니다.";
}

OFF_OK.push("curl");   // 서버 전원이 꺼져도 iDRAC 은 응답 (관리 PC 에서 보내는 요청으로 취급)

/* ---- jq (간단한 경로만) ---- */
FILTERS.jq=function(args, lines){
  const raw=args.includes("-r"), expr=(args.find(x=>!/^-/.test(x))||".").trim();
  let v; try{ v=JSON.parse(lines.join("\n")); }catch(e){ tprint("jq: error: 입력이 JSON 이 아닙니다 (curl 결과에만 씁니다)","terr"); return null; }
  if (/[\s|]/.test(expr)||/^\.\./.test(expr)){ tprint(`jq: error: (연습) 지원하지 않는 식입니다: ${esc(expr)} — .이름 · .이름.이름 · .배열[0] · .배열[].이름 · keys · length 만`,"terr"); return null; }
  let cur=[v]; const toks=expr==="."?[]:expr.replace(/^\./,"").split(/\.(?![^\[]*\])/);
  if (expr==="keys"){ return {lines:JSON.stringify(Object.keys(v||{}),null,2).split("\n")}; }
  if (expr===".|length"||expr==="length"){ return {lines:[String(Array.isArray(v)?v.length:Object.keys(v||{}).length)]}; }
  for (const t of toks){ const mm=t.match(/^("?)([^\["]*)\1((\[\d*\])*)$/); if (!mm){ tprint(`jq: error: (연습) 지원하지 않는 식입니다: ${esc(expr)} — .이름 · .이름.이름 · .배열[0] · .배열[].이름 형식만`,"terr"); return null; }
    if (mm[2]) cur=cur.map(x=>x==null?null:x[mm[2]]);
    for (const b of (mm[3].match(/\[\d*\]/g)||[])){ if (b==="[]") cur=cur.flatMap(x=>Array.isArray(x)?x:x&&typeof x==="object"?Object.values(x):[]); else cur=cur.map(x=>Array.isArray(x)?x[+b.slice(1,-1)]:null); } }
  return {lines:cur.flatMap(x=>raw&&typeof x==="string"?[x]:x===undefined?["null"]:JSON.stringify(x,null,2).split("\n"))};
};
if (typeof MAN==="object") Object.assign(MAN,{
  curl:["curl -k -u 사용자:암호 [-X GET|PATCH|POST] [-H 'Content-Type: application/json'] [-d '{JSON}'] [-i] https://iDRAC/redfish/v1/...","웹 주소로 요청을 보내는 도구. 이 실습에서는 iDRAC Redfish API 에만 씁니다. -k 인증서 검사 생략, -u 로그인, -X 방식, -d 본문, -i 응답 헤더 보기.","curl -k https://idrac/redfish/v1\ncurl -k -u root:연습 https://idrac/redfish/v1/Systems/System.Embedded.1\ncurl -s -k -u root:연습 https://idrac/redfish/v1/Systems/System.Embedded.1/Bios | jq .Attributes.LogicalProc"],
  jq:["명령 | jq [-r] .경로","JSON 에서 필요한 값만 뽑습니다(연습: .이름 · .이름.이름 · .배열[0] · .배열[].이름 · keys · length).","curl ... | jq .PowerState\ncurl ... | jq '.Fans[].Reading'"],
  redfish:["Redfish = 서버 관리 표준 REST API (DMTF)","iDRAC9·iDRAC10 모두 지원하는 자동화 표준입니다. racadm 대신 https 주소와 JSON 으로 조회(GET)·변경(PATCH)·동작(POST)을 합니다. Ansible·Python 자동화도 내부적으로 이것을 씁니다.","learn 21"]});

/* ---- 레슨 21 ---- */
const RFU = () => `root:연습`;
const RFH = () => `https://${IDRAC_IP()}`;
const rfLast = () => SIM.jobs.filter(j=>j.kind==="bios"&&j.rf).slice(-1)[0];
LESSONS.push(
 {t:"Redfish — curl 로 iDRAC 조회·설정·재부팅", intro:"Redfish 는 iDRAC9·iDRAC10 공통 자동화 표준입니다. https 주소 + JSON 으로 racadm 과 같은 일을 합니다. 실습 암호 칸에는 아무 글자나 넣고, 실제 암호는 입력하지 마세요.", s:[
  {g:"인증서 옵션 없이 서비스 루트에 접속해 보세요 — 인증서 오류가 납니다", c:()=>`curl ${RFH()}/redfish/v1`, ok:x=>isCmd(x,"curl")&&/SSL certificate/.test(x.out), tip:"iDRAC 기본 인증서는 자체 서명이라 curl 이 거부합니다. 사내 연습에서는 -k 를 붙입니다."},
  {g:"-k 를 붙여 서비스 루트를 보세요 (로그인 없이 볼 수 있는 유일한 주소)", c:()=>`curl -k ${RFH()}/redfish/v1`, ok:x=>isCmd(x,"curl")&&/RootService/.test(x.out), tip:"Systems · Managers · Chassis 가 큰 갈래입니다. @odata.id 가 다음 주소입니다."},
  {g:"로그인 없이 서버 정보를 요청해 보세요 — 401 이 납니다", c:()=>`curl -k ${RFH()}/redfish/v1/Systems/System.Embedded.1`, ok:x=>isCmd(x,"curl")&&/SYS415|authentication failed/.test(x.out), tip:"401 Unauthorized = 로그인 필요. -u 사용자:암호 를 붙입니다."},
  {g:"로그인해서 서버 요약을 보세요", c:()=>`curl -k -u ${RFU()} ${RFH()}/redfish/v1/Systems/System.Embedded.1`, ok:x=>isCmd(x,"curl")&&/"Model"/.test(x.out), tip:"SKU 가 서비스태그입니다. racadm getsysinfo 와 같은 정보를 JSON 으로 받습니다."},
  {g:"jq 로 전원 상태만 뽑으세요", c:()=>`curl -s -k -u ${RFU()} ${RFH()}/redfish/v1/Systems/System.Embedded.1 | jq .PowerState`, ok:x=>isCmd(x,"curl")&&/jq/.test(x.raw)&&/"O(n|ff)"/.test(x.out), tip:"스크립트에서는 이렇게 필요한 값만 뽑아 씁니다."},
  {g:"BIOS 의 LogicalProc 현재 값을 보세요", c:()=>`curl -s -k -u ${RFU()} ${RFH()}/redfish/v1/Systems/System.Embedded.1/Bios | jq .Attributes.LogicalProc`, ok:x=>isCmd(x,"curl")&&/Bios/.test(x.raw)&&/"(Enabled|Disabled)"/.test(x.out), tip:"racadm get BIOS.ProcSettings.LogicalProc 와 같습니다. Redfish 는 그룹 이름 없이 속성 이름만 씁니다."},
  {g:"LogicalProc 를 반대 값으로 바꾸세요 (PATCH → 대기 값)", c:()=>`curl -s -k -u ${RFU()} -X PATCH -H 'Content-Type: application/json' -d '{"Attributes":{"LogicalProc":"${racGet("BIOS.ProcSettings.LogicalProc")==="Disabled"?"Enabled":"Disabled"}"}}' ${RFH()}/redfish/v1/Systems/System.Embedded.1/Bios/Settings`, ok:x=>isCmd(x,"curl")&&/PATCH/.test(x.raw)&&Object.keys(SIM.pend).some(k=>/LogicalProc/.test(k)), tip:"Bios(현재 값)가 아니라 Bios/Settings(바꿀 값)에 PATCH 합니다. racadm set 처럼 대기(Pending) 상태가 됩니다."},
  {g:"BIOS 작업을 만드세요 (POST Jobs)", c:()=>`curl -s -i -k -u ${RFU()} -X POST -H 'Content-Type: application/json' -d '{"TargetSettingsURI":"/redfish/v1/Systems/System.Embedded.1/Bios/Settings"}' ${RFH()}/redfish/v1/Managers/iDRAC.Embedded.1/Jobs`, ok:x=>{ const j=SIM.jobs.filter(j=>j.kind==="bios").slice(-1)[0]; if (j&&/Location:/.test(x.out)) j.rf=1; return !!(j&&j.rf); }, tip:"응답 헤더 Location 에 작업 주소(JID)가 옵니다. racadm jobqueue create BIOS.Setup.1-1 과 같습니다."},
  {g:"재부팅하세요 (POST ComputerSystem.Reset)", c:()=>`curl -s -k -u ${RFU()} -X POST -H 'Content-Type: application/json' -d '{"ResetType":"ForceRestart"}' ${RFH()}/redfish/v1/Systems/System.Embedded.1/Actions/ComputerSystem.Reset`, ok:x=>isCmd(x,"curl")&&/ComputerSystem\.Reset/.test(x.raw)&&x.ok, tip:"204 No Content = 성공(본문 없음). GracefulRestart 는 OS 정상 종료 후 재시작, ForceRestart 는 바로 재시작입니다."},
  {g:"작업이 Completed 인지 확인하세요", c:()=>`curl -s -k -u ${RFU()} ${RFH()}/redfish/v1/Managers/iDRAC.Embedded.1/Jobs/${(rfLast()||{}).id||"JID_번호"} | jq .JobState`, ok:x=>isCmd(x,"curl")&&/"Completed"/.test(x.out), tip:"재부팅이 끝나야 Completed 가 됩니다. 아직이면 잠시 뒤 다시 실행하세요."},
  {g:"온도 센서 이름과 값만 뽑아 보세요", c:()=>`curl -s -k -u ${RFU()} ${RFH()}/redfish/v1/Chassis/System.Embedded.1/Thermal | jq '.Temperatures[].ReadingCelsius'`, ok:x=>isCmd(x,"curl")&&/Thermal/.test(x.raw)&&/^\d+/m.test(x.out), tip:"수료! 조회(GET) · 변경(PATCH) · 동작(POST) 세 가지만 알면 Redfish 대부분을 씁니다. Ansible·Python 도 이 주소들을 그대로 부릅니다."},
 ]});
