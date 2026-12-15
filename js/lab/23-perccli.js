/* ===================== 터미널 실습 11: PERCCLI (RAID 컨트롤러 명령) — 설치 · 조회 · 장애 · 리빌드 · RAID 만들기 ===================== */
/* 근거: Dell KB 000177280 · 000394815 (설치 rpm -ivh, /opt/MegaRAID/perccli, ./perccli64, show · /cx/vx del · add vd · hotsparedrive ·
   start/stop locate · set good/offline/online · /fall show/import/del), Dell PERC 9·10·11 CLI Reference Guide(add vd 문법 drives=e:s),
   PERC12·13 CLI Reference Guide(perccli2, /opt/MegaRAID/perccli2), 실제 /c0 show · /c0/vall show · show all 출력 예시(블로그).
   Description 문구 일부·이벤트 형식·인클로저 번호(32/64)·버전(XXXX)은 연습용. 리빌드·초기화 시간은 수 시간 → 20초로 줄임. */
const PC_PKG={
  perccli64:{tgz:"PERCCLI_7.XXXX.0_A00_Linux.tar.gz", rpm:"perccli-007.XXXX.0000.0000-1.noarch.rpm", deb:"perccli_007.XXXX.0000.0000-2_all.deb", dir:"/opt/MegaRAID/perccli", pkg:"perccli", ver:"007.XXXX.0000.0000", arch:"noarch"},
  perccli2:{tgz:"perccli2_8.XXXX_linux.tar.gz", rpm:"perccli2-008.XXXX.0000.0000-1.x86_64.rpm", deb:"perccli2_008.XXXX.0000.0000-2_amd64.deb", dir:"/opt/MegaRAID/perccli2", pkg:"perccli2", ver:"008.XXXX.0000.0000", arch:"x86_64"}};
Object.entries(PC_PKG).forEach(([t,p])=>{ if (typeof TGZ_TREE==="object") TGZ_TREE[t]={d:[], f:{[p.rpm]:`#rpm:${t}\n(연습) ${p.pkg} 설치 패키지(rpm). RHEL: rpm -ivh ${p.rpm} · Ubuntu: alien 으로 .deb 로 바꾼 뒤 dpkg -i`, "readme.txt":`(연습) ${t==="perccli2"?"PERC 12·13(H965 · H975)용 perccli2":"PERC 9·10·11용 perccli"} 설치 안내.\n설치 후 실행: cd ${p.dir} && ./${t} show`}}; });
const PCI = () => SIM.pc || (SIM.pc={inst:{}, alien:false});
const pcGB = s => { const m=String(s).match(/([\d.]+)\s*(TB|GB|MB)/i); if (m) return +m[1]*({TB:1024,GB:1,MB:1/1024}[m[2].toUpperCase()]); const b=+s; return b>1e9 ? b/1073741824 : 893.75; };
const pcSz = g => g>=1024 ? (g/1024).toFixed(3)+" TB" : g.toFixed(2)+" GB";
const PC_ROWS0 = storageRows;
function PC(){ if (SIM.raid) return SIM.raid;
  /* TSR 을 올려도 perccli 는 연습용 PERC 로 동작: TSR 값은 숫자 코드·일부 속성만 남고, BOSS(부팅용 M.2) 처럼 perccli 대상이 아닌 컨트롤러도 있음.
     omreport · racadm 은 TSR 실제 값을 그대로 보여 줌(storageRows 래퍼가 real 데이터는 건드리지 않음). */
  const C=PC_ROWS0("controllers"), tsr=!!C.real, rc=tsr?C.rows.map(r=>r.fqdd||"").join(" "):"";
  let name = SRV && SRV.gen>=17 ? "PERC H965i Front" : "PERC H755 Front";
  const tool=/H9[67]5/i.test(name)?"perccli2":"perccli64", eid=64, pds=[];
  [0,1,2,3,4,5].map(i=>pds.push({slot:i, state:i<2?"Onln":"UGood", dg:i<2?0:null, frgn:false, gb:893.75, intf:"SATA", med:"SSD", model:"PRACTICE-SSD-960"}));
  const vds=[{id:0, dg:0, lvl:1, n:2, name:"OS", gb:893.75, cons:"Yes", os:true}];
  SIM.raid={name, tool, eid, pds, vds, ev:[], fqdd:"RAID.Integrated.1-1", ctlProps:[], real:false, tsr, tsrCtl:rc}; pcVdSync(); simSave(); return SIM.raid; }
const pcPd = s => PC().pds.find(p=>p.slot===+s);
function pcVdSync(){ const R=SIM.raid; if (!R) return;
  R.vds.forEach(v=>{ const on=R.pds.filter(p=>p.dg===v.dg&&p.state==="Onln").length, miss=v.n-on;
    v.st = miss<=0?"Optl" : v.lvl===0?"OfLn" : v.lvl===1?(miss>=v.n?"OfLn":"Dgrd") : v.lvl===5?(miss===1?"Dgrd":"OfLn") : v.lvl===6?(miss===1?"Pdgd":miss===2?"Dgrd":"OfLn") : (miss<=v.n/2?"Dgrd":"OfLn"); }); }
function pcEv(msg){ const R=PC(); R.ev.unshift({seq:0x1a20+R.ev.length, t:new Date().toString().slice(0,24), msg}); R.ev=R.ev.slice(0,30); }
function pcTick(){ const R=SIM.raid; if (!R) return; const now=Date.now(); let ch=false;
  R.pds.forEach(p=>{ if (p.rb && now-p.rb.t0>=p.rb.dur){ p.state="Onln"; delete p.rb; ch=true; pcEv(`Rebuild complete on PD ${String(p.slot).padStart(2,"0")}(e0x${R.eid.toString(16)}/s${p.slot})`); lcAdd("-","Storage","Informational",`(연습) Rebuild completed on Disk ${p.slot} in Backplane 1 of Integrated RAID Controller 1.`); } });
  R.vds.forEach(v=>{ if (v.init && now-v.init.t0>=v.init.dur){ delete v.init; v.cons="Yes"; ch=true; pcEv(`Initialization complete on VD ${String(v.id).padStart(2,"0")}/${v.id}`); } });
  if (ch){ pcVdSync(); simSave(); } }
simTick=(orig=>function(){ const r=orig.apply(this, arguments); pcTick(); return r; })(simTick);
function pcFailover(dg){ const R=PC(), v=R.vds.find(x=>x.dg===dg); if (!v || v.lvl===0) return null;
  const bad=R.pds.find(p=>p.dg===dg&&(p.state==="UBad"||p.state==="Offln")), miss=R.pds.filter(p=>p.dg===dg&&/^(Onln|Rbld)$/.test(p.state)).length<v.n; if (!bad && !miss) return null;
  const hs=R.pds.find(p=>p.state==="DHS"&&(p.dgs||[]).includes(dg)) || R.pds.find(p=>p.state==="GHS"); if (!hs) return null;
  if (bad){ bad.dg=null; if (bad.state==="Offln"){ bad.state="UGood"; bad.frgn=true; } }
  hs.state="Rbld"; hs.dg=dg; delete hs.dgs; hs.rb={t0:Date.now(), dur:20000};
  pcEv(`State change on PD ${String(hs.slot).padStart(2,"0")}(e0x${R.eid.toString(16)}/s${hs.slot}) from HOT SPARE(02) to REBUILD(14)`);
  lcAdd("-","Storage","Warning",`(연습) Rebuild started on Disk ${hs.slot} in Backplane 1 of Integrated RAID Controller 1 (hot spare).`); pcVdSync(); return hs; }

/* ---- omreport · racadm 도 같은 디스크 상태를 보도록 ---- */
storageRows=(orig=>function(kind){ if (typeof SIM==="undefined" || !SIM || !SIM.raid) return orig(kind); const o0=orig(kind); if (o0.real) return o0; pcTick(); const R=SIM.raid, C=R.fqdd;
  const ok=R.vds.every(v=>v.st==="Optl") && !R.pds.some(p=>p.state==="UBad"||p.pf) && R.cache!=="WT";
  if (kind==="controllers") return {real:R.real, rows:[{fqdd:C, props:R.ctlProps.map(([k,v])=>[k,/^(Status|RollupStatus|PrimaryStatus)$/.test(k)?(ok?"Ok":"Degraded"):v]).concat(R.ctlProps.length?[]:[["Status",ok?"Ok":"Degraded"],["Name",R.name+" (Embedded)"]])}]};
  if (kind==="vdisks") return {real:R.real, rows:R.vds.map(v=>({fqdd:`Disk.Virtual.${v.id}:${C}`, props:[["Status",v.st==="Optl"?"Ok":v.st==="OfLn"?"Critical":"Non-Critical"],["Name",v.name||`Virtual Disk ${v.id}`],["State",v.st==="Optl"?"Online":v.st==="OfLn"?"Failed":"Degraded"],["Layout",`Raid-${v.lvl}`],["Size",pcSz(v.gb)],["ReadCachePolicy","Read Ahead"],["WriteCachePolicy",R.cache==="WT"?"Write Through":"Write Back"],["MediaType",R.pds.find(p=>p.dg===v.dg)?.med||"SSD"]]}))};
  if (kind==="pdisks") return {real:R.real, rows:R.pds.map(p=>({fqdd:`Disk.Bay.${p.slot}:Enclosure.Internal.0-1:${C}`, props:[["Status",p.state==="UBad"||p.state==="Offln"?"Critical":p.state==="Rbld"||p.pf?"Non-Critical":"Ok"],["Name",`Physical Disk 0:1:${p.slot}`],
    ["State",{Onln:"Online",UGood:p.frgn?"Foreign":"Ready",GHS:"Ready",DHS:"Ready",UBad:"Failed",Offln:"Offline",Rbld:"Rebuilding"}[p.state]||p.state],["MediaType",p.med],["BusProtocol",p.intf],["Size",pcSz(p.gb)],["RemainingRatedWriteEndurance","99 %"],["HotSpareStatus",p.state==="GHS"?"Global":p.state==="DHS"?"Dedicated":"No"]]}))};
  return orig(kind); })(storageRows);

/* ---- 출력 도우미 ---- */
const pcVer = t => PC_PKG[t].ver;
const pcHead = (t, st, desc) => [`CLI Version = ${pcVer(t)}`, "Operating system = Linux 6.8.0-49-generic", "Controller = 0", `Status = ${st}`, `Description = ${desc}`, ""];
function pcTbl(head, rows){ const w=head.map((h,i)=>Math.max(h.length, ...rows.map(r=>String(r[i]).length))), L=r=>r.map((c,i)=>i===0?String(c).padEnd(w[i]):String(c).padStart(/^\d|^-$/.test(String(c))&&!/[A-Za-z:]/.test(String(c))?w[i]:0).padEnd(w[i])).join(" ").replace(/\s+$/,"");
  const d="-".repeat(Math.max(...[head].concat(rows).map(r=>L(r).length))); return [d, L(head), d].concat(rows.map(L), [d]); }
const PD_HEAD=["EID:Slt","DID","State","DG","Size","Intf","Med","SED","PI","SeSz","Model","Sp"];
const pdRow = p => [`${PC().eid}:${p.slot}`, p.slot, p.state, p.frgn?"F":p.dg==null?"-":p.dg, pcSz(p.gb), p.intf, p.med, "N", "N", "512B", p.model, p.state==="UBad"?"D":"U"];
const PD_LEG=["EID=Enclosure Device ID|Slt=Slot No|DID=Device ID|DG=DriveGroup","DHS=Dedicated Hot Spare|UGood=Unconfigured Good|GHS=Global Hotspare","UBad=Unconfigured Bad|Onln=Online|Offln=Offline|Intf=Interface","Med=Media Type|SED=Self Encryptive Drive|PI=Protection Info","SeSz=Sector Size|Sp=Spun|U=Up|D=Down|T=Transition|F=Foreign","Rbld=Rebuild"];
const VD_HEAD=["DG/VD","TYPE","State","Access","Consist","Cache","Cac","sCC","Size","Name"];
const vdRow = v => [`${v.dg}/${v.id}`, `RAID${v.lvl}`, v.st, "RW", v.cons, PC().cache==="WT"?"RWTD":"RWBD", "-", "ON", pcSz(v.gb), v.name||""];
const VD_LEG=["Cac=CacheCade|Rec=Recovery|OfLn=OffLine|Pdgd=Partially Degraded|Dgrd=Degraded","Optl=Optimal|RO=Read Only|RW=Read Write|HD=Hidden|TRANS=TransportReady|B=Blocked|","Consist=Consistent|R=Read Ahead Always|NR=No Read Ahead|WB=WriteBack|","AWB=Always WriteBack|WT=WriteThrough|C=Cached IO|D=Direct IO|sCC=Scheduled","Check Consistency"];
function pcOut(t, lines, noteHtml){ printLines(lines);
  { const R=SIM.raid, T=PC_ROWS0("controllers"); if (T.real && !PCI().nt){ PCI().nt=1; const rc=T.rows.map(r=>r.fqdd||"").join(" "), boss=/BOSS/i.test(rc)&&!/RAID\./i.test(rc);
    note(`(연습) 올린 TSR 의 컨트롤러는 ${esc(rc||"-")} 입니다. ${boss?"BOSS(부팅용 M.2 카드)는 perccli 로 다루지 않습니다(iDRAC 웹 · racadm 으로 관리). ":""}perccli 실습은 연습용 ${esc(R.name)} 로 보여 주고, omreport · racadm 은 TSR 실제 값을 그대로 보여 줍니다.`); } } if (t==="perccli2" && !PCI().n2){ PCI().n2=1; note("(연습) perccli2(PERC 12·13)의 실제 출력은 표 모양·항목 이름이 perccli64 와 조금 다릅니다. 명령 문법은 거의 같습니다."); } if (noteHtml) note(noteHtml); }
function pcFail(t, desc, why){ ERRF=true; pcOut(t, pcHead(t,"Failure",desc)); if (why) omHint(why); }
function pcSlots(spec){ const R=PC(); if (spec==="all") return R.pds.map(p=>p.slot); const out=[]; String(spec).split(",").forEach(x=>{ const m=x.match(/^(\d+)(?:-(\d+))?$/); if (!m) return; for (let i=+m[1]; i<=+(m[2]||m[1]); i++) out.push(i); }); return out; }

/* ---- 명령 처리 ---- */
function pcRun(t, args){ const R=PC(); pcTick();
  if (t!==R.tool){ ERRF=true;
    if (!args.length||/^show$/i.test(args[0])){ printLines([`CLI Version = ${pcVer(t)}`,"Operating system = Linux 6.8.0-49-generic","Status Code = 0","Status = Success","Description = None","","Number of Controllers = 0","Host Name = dell-server","Operating System  = Linux 6.8.0-49-generic"]); }
    else pcFail(t,"Controller 0 not found");
    omHint(`이 서버의 컨트롤러는 ${esc(R.name)} 입니다. ${R.tool==="perccli2"?"PERC 12·13(H965·H975)은 perccli2":"PERC 9~11 은 perccli(perccli64)"} 를 써야 보입니다. 다른 도구로는 'Controller 0 not found' / 'Number of Controllers = 0' 이 나옵니다.`); return; }
  let path="", rest=[]; args.forEach(a=>{ if (!rest.length && /^\//.test(a)) path+=a; else rest.push(a); });
  const r=rest.map(x=>x.toLowerCase()), v0=r[0]||"", v1=r[1]||"";
  if (!path){
    if (v0==="show" || !v0){ const dn=R.vds.filter(v=>v.st!=="Optl").length;
      pcOut(t, [`CLI Version = ${pcVer(t)}`,"Operating system = Linux 6.8.0-49-generic","Status Code = 0","Status = Success","Description = None","","Number of Controllers = 1","Host Name = dell-server","Operating System  = Linux 6.8.0-49-generic","","System Overview :","===============",""]
        .concat(pcTbl(["Ctl","Model","Ports","PDs","DGs","DNOpt","VDs","VNOpt","BBU","sPR","DS","EHS","ASOs","Hlth"],[["0",R.name.replace(/\s+/g,""),"8",R.pds.length,R.vds.length,dn,R.vds.length,dn,R.cache==="WT"?"Fld":"Opt","On","-","Y","4",dn||R.cache==="WT"||R.pds.some(p=>p.state==="UBad"||p.pf)?"NdAtn":"Opt"]]),["","Ctl=Controller Index|DGs=Drive groups|VDs=Virtual drives|Fld=Failed","PDs=Physical drives|DNOpt=Array NotOptimal|VNOpt=VD NotOptimal|Opt=Optimal","Msng=Missing|Dgd=Degraded|NdAtn=Need Attention|Unkwn=Unknown","sPR=Scheduled Patrol Read|DS=DimmerSwitch|EHS=Emergency Spare Drive","Y=Yes|N=No|ASOs=Advanced Software Options|BBU=Battery backup unit/CV","Hlth=Health"]),
        "컨트롤러가 몇 개인지, 건강 상태(Hlth: Opt 정상 · NdAtn 점검 필요)를 한 줄로 봅니다. 다음은 /c0 show 로 0번 컨트롤러 자세히."); return; }
    if (/^(help|-h|\?)$/.test(v0)){ printLines([`${t} 자주 쓰는 명령 (연습 요약 — 실제 help 는 수백 줄)`,"",`  ${t} show                              컨트롤러 목록`,`  ${t} /c0 show [all]                     요약 + VD·PD 목록`,`  ${t} /c0 show events | termlog          이벤트·내부 로그`,`  ${t} /c0/vall show [all]                가상 디스크(VD)`,`  ${t} /c0/eall/sall show [all]           물리 디스크(PD)`,`  ${t} /c0/eE/sS start|stop locate        디스크 LED 깜빡이기`,`  ${t} /c0/eE/sS show rebuild             리빌드 진행률`,`  ${t} /c0/eE/sS add|delete hotsparedrive [dgs=N]`,`  ${t} /c0/eE/sS set good|offline|online [force]`,`  ${t} /c0/eE/sS start rebuild`,`  ${t} /c0 add vd r0|r1|r5|r6|r10 drives=E:S,S [name=이름] [size=100GB]`,`  ${t} /c0/vN start init [full] · show init`,`  ${t} /c0/vN del [force]`,`  ${t} /c0/fall show | import [preview] | del`]); return; }
    pcFail(t,"Un-supported command", `${esc(t)} help 로 명령 목록을 보세요.`); return; }
  if (/^\/c0\/(cv|bbu)$/i.test(path)){ const bad=R.cache==="WT";
    pcOut(t, pcHead(t,"Success","None").concat(["Cachevault_Info :","================",""],pcTbl(["Property","Value"],[["Type","CVPM05"],["Temperature","30 C"],["State",bad?"Failed":"Optimal"]]),["","Firmware_Status :","===============",""],pcTbl(["Property","Value"],[["Replacement required",bad?"Yes":"No"],["No space to cache offload","No"],["Module microcode update required","No"]])),
      bad?"<span class=\"twarn\">CacheVault(캐시 보호 장치) 고장</span> — 정전 때 캐시를 지킬 수 없어 PERC 가 쓰기 캐시를 WriteThrough 로 바꿉니다(쓰기 느려짐). /c0/vall show 의 Cache 칸이 RWTD 인지 보세요. 교체 대상.":"CacheVault = PERC 캐시를 정전 때 보호하는 장치(옛날 BBU 배터리 대신). State Optimal 이면 정상."); return; }
  const m=path.toLowerCase().match(/^\/c(\d+|all)(?:\/v(\d+|all))?(?:\/e(\d+|all))?(?:\/s([\d,\-]+|all))?(?:\/f(all|\d+))?$/);
  if (!m){ pcFail(t,"Un-supported command", "경로 모양: /c0 · /c0/v0 · /c0/vall · /c0/e64/s2 · /c0/eall/sall · /c0/fall (띄어 써도 됩니다: /c0 /eall /sall)"); return; }
  const [ , c, vv, ee, ss, ff]=m;
  if (c!=="0" && c!=="all"){ ERRF=true; printLines([`CLI Version = ${pcVer(t)}`,"Operating system = Linux 6.8.0-49-generic",`Controller = ${c}`,"Status = Failure",`Description = Controller ${c} not found`]); omHint("이 서버의 RAID 컨트롤러는 0번 하나입니다(/c0)."); return; }
  if (ee && ee!=="all" && +ee!==R.eid){ pcFail(t,"Invalid enclosure", `이 서버의 인클로저(백플레인) 번호는 ${R.eid} 입니다. /c0 show 의 EID:Slt 앞 숫자를 쓰세요.`); return; }
  if (ff) return pcForeign(t, r);
  if (ss!=null || ee) return pcDrive(t, ss||"all", r, rest);
  if (vv!=null) return pcVd(t, vv, r);
  // /c0 ...
  if (v0==="show" && (!v1||v1==="all")) return pcShowC(t, v1==="all");
  if (v0==="show" && /^(events|termlog|eventloginfo)$/.test(v1)){ const E=R.ev.length?R.ev:[{seq:0x1a1f, t:new Date(Date.now()-86400000).toString().slice(0,24), msg:"Controller ID: 0 Time established since power on"}];
    if (v1==="eventloginfo"){ pcOut(t, pcHead(t,"Success","None").concat([`Newest sequence number = ${E[0].seq}`,`Oldest sequence number = 6000`,`Clear sequence number = 6000`,`Shutdown sequence number = 6200`])); return; }
    pcOut(t, pcHead(t,"Success","None").concat(E.flatMap(e=>[`seqNum: 0x${e.seq.toString(16).padStart(8,"0")}`,`Time: ${e.t}`,"",`Event Description: ${e.msg}`,""])), v1==="termlog"?"(연습) 실제 termlog 는 수천 줄의 컨트롤러 내부 기록입니다. 장애 때는 > termlog.txt 로 저장해 Dell 지원팀에 보냅니다.":"(연습) 실제 이벤트는 Code · Class · Locale 줄이 더 붙습니다. 최근 것이 위에 옵니다."); return; }
  if (v0==="add" && v1==="vd") return pcAddVd(t, rest.slice(2));
  pcFail(t,"Un-supported command", `${esc(t)} help 로 명령 목록을 보세요.`); }
function pcShowC(t, all){ const R=PC(), ok=R.vds.every(v=>v.st==="Optl")&&R.cache!=="WT"&&!R.pds.some(p=>p.pf);
  const topo=[]; R.vds.forEach(v=>{ topo.push([v.dg,"-","-","-","-",`RAID${v.lvl}`,v.st,"N",pcSz(v.gb),"dflt","N","N","dflt","N","N"],[v.dg,0,"-","-","-",`RAID${v.lvl}`,v.st,"N",pcSz(v.gb),"dflt","N","N","dflt","N","N"]);
    R.pds.filter(p=>p.dg===v.dg).forEach((p,i)=>topo.push([v.dg,0,i,`${R.eid}:${p.slot}`,p.slot,"DRIVE",p.state==="UBad"?"Msng":p.state,"N",pcSz(p.gb),"dflt","N","N","dflt","-","N"])); });
  const L=pcHead(t,"Success","None").concat([`Product Name = ${R.name}`,"Serial Number = (연습)","SAS Address =  (연습)","PCI Address = 00:3b:00:00",`System Time = ${new Date().toLocaleString("en-US",{hour12:false})}`,"FW Package Build = (연습)",`FW Version = ${(SIM.fw&&SIM.fw.perc)||"(연습)"}`,`Driver Name = ${t==="perccli2"?"mpi3mr":"megaraid_sas"}`,"Driver Version = (연습)","Current Personality = RAID-Mode","Vendor Id = 0x1000","SubVendor Id = 0x1028","Host Interface = PCI-E",`Device Interface = ${t==="perccli2"?"SAS-24G":"SAS-12G"}`,`Drive Groups = ${R.vds.length}`,"","TOPOLOGY :","========",""])
    .concat(R.vds.length?pcTbl(["DG","Arr","Row","EID:Slot","DID","Type","State","BT","Size","PDC","PI","SED","DS3","FSpace","TR"],topo):["(No drive groups)"],["","DG=Disk Group Index|Arr=Array Index|Row=Row Index|EID=Enclosure Device ID","DID=Device ID|Type=Drive Type|Onln=Online|Rbld=Rebuild|Optl=Optimal|Dgrd=Degraded","Msng=Missing|BT=Background Task Active|PDC=PD Cache|TR=Transport Ready","",`Virtual Drives = ${R.vds.length}`,"","VD LIST :","=======",""],
    pcTbl(VD_HEAD,R.vds.map(vdRow)),[""],VD_LEG,["",`Physical Drives = ${R.pds.length}`,"","PD LIST :","=======",""],pcTbl(PD_HEAD,R.pds.map(pdRow)),[""],PD_LEG,
    all?["","Cachevault_Info :","================","",`(연습) Model CVPM05 · State ${R.cache==="WT"?"Failed":"Optimal"} · Temp 30C`,"","Policies :","========","","Policies Table : Predictive Fail Poll Interval = 300 sec · Rebuild Rate = 30% · Patrol Read Rate = 30% · Consistency Check Rate = 30%"]:[]);
  pcOut(t, L, ok&&!R.pds.some(p=>p.state==="UBad"||p.state==="Rbld") ? "보는 순서: TOPOLOGY(어떤 디스크가 어떤 RAID 인지) → VD LIST(가상 디스크 State 가 Optl 인지) → PD LIST(디스크 State). 모두 Optl·Onln 이면 정상입니다."
    : `<span class="twarn">이상 있음</span> — VD State 가 Dgrd(한 개 빠짐)·OfLn(사용 불가)이거나 PD 에 UBad(고장)·Rbld(리빌드 중)가 있습니다. 리빌드 진행률: /c0/eall/sall show rebuild`); }
function pcVd(t, vv, r){ const R=PC(), list=vv==="all"?R.vds:R.vds.filter(v=>v.id===+vv), v0=r[0]||"", v1=r[1]||"";
  if (vv!=="all" && !list.length){ pcFail(t,"Virtual Drive not found", `없는 VD 번호입니다. ${esc(t)} /c0/vall show 로 번호(DG/VD 의 뒤 숫자)를 확인하세요.`); return; }
  if (v0==="show" && (!v1||v1==="all")){ const L=pcHead(t,"Success","None").concat(["Virtual Drives :","==============",""],pcTbl(VD_HEAD,list.map(vdRow)),[""],VD_LEG);
    if (v1==="all") list.forEach(v=>L.push("",`PDs for VD ${v.id} :`,"============",""," ".repeat(0)+pcTbl(PD_HEAD,R.pds.filter(p=>p.dg===v.dg).map(pdRow)).join("\n"),"",`VD${v.id} Properties :`,"==============","Strip Size = 256 KB",`Number of Drives Per Span = ${v.n}`,"Span Depth = 1","Write Cache(initial setting) = WriteBack","Disk Cache Policy = Disk's Default",`OS Drive Name = /dev/sd${String.fromCharCode(97+R.vds.indexOf(v))}`,`Creation Date = ${v.at||"(연습)"}`));
    pcOut(t, L.flatMap(x=>String(x).split("\n")), v1==="all"?"OS Drive Name = 리눅스에서 이 VD 가 보이는 이름(/dev/sda 등). lsblk 와 맞춰 볼 때 씁니다.":"State: Optl 정상 · Dgrd 디스크 하나 빠짐(데이터는 살아 있음, 빨리 교체) · OfLn 사용 불가. Consist=No 는 아직 초기화 전."); return; }
  if (v0==="del"||v0==="delete"){ const force=r.includes("force");
    for (const v of list){ if (v.os){ pcFail(t,"Delete VD failed", force ? "(연습) 지금 OS 가 깔린 VD(부팅 디스크)라 연습 서버에서는 force 로도 막아 두었습니다. 실제 서버에서 force 를 쓰면 OS 가 통째로 지워집니다." : "OS·파일시스템이 있는 VD 는 force 없이 지워지지 않습니다. 실제로 지워도 되는지(백업·용도) 반드시 확인하는 것이 먼저입니다."); return; } }
    list.forEach(v=>{ R.pds.forEach(p=>{ if (p.dg===v.dg){ p.dg=null; if (p.state!=="UBad") p.state="UGood"; delete p.rb; } if (p.state==="DHS"&&(p.dgs||[]).includes(v.dg)){ p.state="UGood"; delete p.dgs; } }); pcEv(`Deleted VD ${String(v.id).padStart(2,"0")}/${v.id}`); lcAdd("-","Storage","Informational",`(연습) Virtual Disk ${v.id} on Integrated RAID Controller 1 has been deleted.`); });
    R.vds=R.vds.filter(v=>!list.includes(v)); simSave();
    pcOut(t, pcHead(t,"Success",`Delete VD succeeded`), "VD 를 지우면 그 안의 데이터는 되돌릴 수 없습니다. 쓰던 디스크는 UGood(빈 디스크)로 돌아갑니다."); return; }
  if (v0==="start" && v1==="init"){ list.forEach(v=>{ v.init={t0:Date.now(), dur:r.includes("full")?20000:8000}; v.cons="No"; }); simSave();
    pcOut(t, pcHead(t,"Success","Start InitializationOperation Success"), `${r.includes("full")?"full = 디스크 전체를 0 으로 채우는 완전 초기화(실제로는 수 시간).":"full 없이 = 빠른 초기화(앞부분만)."} 진행률: ${esc(t)} /c0/v${list[0]?list[0].id:0} show init`); return; }
  if (v0==="show" && v1==="init"){ pcTick();
    pcOut(t, pcHead(t,"Success","Show VD Initialization Status Succeeded.").concat(pcTbl(["VD","Operation","Progress%","Status","Estimated Time Left"], list.map(v=>v.init?[v.id,"INIT",Math.min(99,Math.floor((Date.now()-v.init.t0)/v.init.dur*100)),"In progress",`${Math.max(1,Math.ceil((v.init.dur-(Date.now()-v.init.t0))/1000))} Seconds`]:[v.id,"INIT","-","Not in progress","-"])))); return; }
  pcFail(t,"Un-supported command", `VD 명령: show [all] · del [force] · start init [full] · show init`); }
function pcDrive(t, ss, r, raw){ const R=PC(), sl=pcSlots(ss), list=sl.map(pcPd).filter(Boolean), v0=r[0]||"", v1=r[1]||"";
  if (ss!=="all" && list.length<sl.length){ pcFail(t,"Drive not found", `${R.eid}:${esc(ss)} 슬롯에 디스크가 없습니다. /c0/eall/sall show 로 있는 슬롯을 확인하세요.`); return; }
  const done=(d, n)=>{ simSave(); pcOut(t, pcHead(t,"Success",d), n); };
  if (v0==="show" && (!v1||v1==="all")){
    const L=pcHead(t,"Success","Show Drive Information Succeeded.").concat(v1==="all"?[]:["Drive Information :","=================",""],v1==="all"?[]:pcTbl(PD_HEAD,list.map(pdRow)));
    if (v1==="all") list.forEach(p=>{ const bad=p.state==="UBad"||!!p.pf; L.push(`Drive /c0/e${R.eid}/s${p.slot} :`,"================","",...pcTbl(PD_HEAD,[pdRow(p)]),"",`Drive /c0/e${R.eid}/s${p.slot} - Detailed Information :`,"==================================================","",`Drive /c0/e${R.eid}/s${p.slot} State :`,"=======================","Shield Counter = 0",`Media Error Count = ${bad?37:0}`,`Other Error Count = ${bad?4:0}`,`Drive Temperature = ${bad?"41C (105.80 F)":"31C (87.80 F)"}`,`Predictive Failure Count = ${bad?1:0}`,`S.M.A.R.T alert flagged by drive = ${bad?"Yes":"No"}`,"",`Drive /c0/e${R.eid}/s${p.slot} Device attributes :`,"===================================","SN = (연습)",`Manufacturer Id = ${p.intf==="SATA"?"ATA":"(연습)"}`,`Model Number = ${p.model}`,`Raw size = ${pcSz(p.gb)}`,`Link Speed = ${p.intf==="SATA"?"6.0Gb/s":"12.0Gb/s"}`,""); });
    L.push("",...PD_LEG);
    pcOut(t, L, v1==="all" ? "고장 판단 숫자: Media Error Count · Predictive Failure Count · S.M.A.R.T alert. 0 이 아니면 교체 검토." : "State: Onln 사용 중 · UGood 빈 디스크 · GHS/DHS 핫스페어 · Rbld 리빌드 중 · UBad 고장 · Offln 오프라인. DG 가 F 면 다른 서버 RAID 정보가 남은 디스크(Foreign)."); return; }
  if (/^(start|stop)$/.test(v0) && v1==="locate"){ list.forEach(p=>p.loc=v0==="start"); done(`${v0==="start"?"Start":"Stop"} Drive Locate Succeeded.`, v0==="start"?`서버 앞면 ${list.map(p=>p.slot).join(",")}번 슬롯 LED 가 깜빡입니다. 교체할 디스크를 잘못 뽑는 사고를 막는 가장 중요한 습관입니다. 다 찾으면 stop locate.`:"LED 깜빡임을 껐습니다."); return; }
  if (v0==="show" && v1==="rebuild"){ pcTick();
    pcOut(t, pcHead(t,"Success","Show Drive Rebuild Status Succeeded.").concat(pcTbl(["Drive-ID","Progress%","Status","Estimated Time Left"], list.map(p=>p.rb?[`/c0/e${R.eid}/s${p.slot}`,Math.min(99,Math.floor((Date.now()-p.rb.t0)/p.rb.dur*100)),"In progress",`${Math.max(1,Math.ceil((p.rb.dur-(Date.now()-p.rb.t0))/1000))} Seconds`]:[`/c0/e${R.eid}/s${p.slot}`,"-","Not in progress","-"]))),
      list.some(p=>p.rb)?"(연습) 실제 리빌드는 디스크 크기에 따라 수 시간~하루 이상 걸립니다. 그동안 다른 디스크까지 고장 나면 데이터가 위험하니 리빌드 중에는 디스크를 함부로 뽑지 않습니다.":"리빌드 중인 디스크가 없습니다."); return; }
  if (v0==="add" && v1==="hotsparedrive"){ const dg=(r.find(x=>/^dgs=/.test(x))||"").split("=")[1];
    if (dg!=null && !R.vds.some(v=>v.dg===+dg)){ pcFail(t,"Add Hot Spare Failed", `dgs=${esc(dg)} 디스크 그룹이 없습니다. /c0/vall show 의 DG/VD 앞 숫자를 쓰세요.`); return; }
    const bad=list.find(p=>p.state!=="UGood"||p.frgn); if (bad){ pcFail(t,"Add Hot Spare Failed", bad.frgn?`${bad.slot}번은 Foreign(다른 서버 RAID 정보가 남은) 디스크입니다. 먼저 /c0/fall show 로 확인하고 /c0/fall del 로 지운 뒤 지정하세요.`:`${bad.slot}번은 ${bad.state} 상태입니다. 핫스페어는 빈 디스크(UGood)만 지정할 수 있습니다.`); return; }
    let hs=null; list.forEach(p=>{ p.state=dg!=null?"DHS":"GHS"; if (dg!=null) p.dgs=[+dg]; }); R.vds.forEach(v=>{ if (v.st!=="Optl") hs=pcFailover(v.dg)||hs; });
    done("Add Hot Spare Succeeded.", (dg!=null?`전용(DHS) 핫스페어 — ${esc(dg)}번 디스크 그룹에만 씁니다.`:"전역(GHS) 핫스페어 — 어느 RAID 든 디스크가 고장 나면 자동으로 대신 들어갑니다.")+(hs?` <span class="twarn">고장 난 RAID 가 있어 ${hs.slot}번이 바로 리빌드를 시작했습니다.</span>`:"")); return; }
  if (v0==="delete" && v1==="hotsparedrive"){ const bad=list.find(p=>!/^(GHS|DHS)$/.test(p.state)); if (bad){ pcFail(t,"Delete Hot Spare Failed",`${bad.slot}번은 핫스페어가 아닙니다.`); return; } list.forEach(p=>{ p.state="UGood"; delete p.dgs; }); done("Delete Hot Spare Succeeded.","빈 디스크(UGood)로 돌아갔습니다."); return; }
  if (v0==="set"){ const s=v1, force=r.includes("force");
    if (s==="good"){ const bad=list.find(p=>!/^(UBad|UGood|Offln)$/.test(p.state)||(p.state==="Offln"&&p.dg!=null)); if (bad){ pcFail(t,"Set Drive Good Failed",`${bad.slot}번은 ${bad.state} 상태라 good 으로 바꿀 수 없습니다(RAID 에 쓰이는 디스크).`); return; }
      list.forEach(p=>{ if (p.state==="UBad"){ p.frgn=p.dg!=null||p.frgn; p.dg=null; } p.state="UGood"; }); pcVdSync(); done("Set Drive Good Succeeded.", "UBad → UGood. 고장 표시만 지운 것이라 디스크가 정말 괜찮은지는 별개입니다(실무에서는 보통 교체). 예전 RAID 정보가 남아 있으면 Foreign 으로 보입니다."); return; }
    if (s==="offline"){ const bad=list.find(p=>p.state!=="Onln"); if (bad){ pcFail(t,"Set Drive Offline Failed",`${bad.slot}번은 RAID 에 쓰이는(Onln) 디스크가 아닙니다.`); return; }
      list.forEach(p=>{ p.state="Offln"; pcEv(`State change on PD ${String(p.slot).padStart(2,"0")}(e0x${R.eid.toString(16)}/s${p.slot}) from ONLINE(18) to OFFLINE(10)`); }); pcVdSync(); let hs=null; [...new Set(list.map(p=>p.dg))].forEach(d=>{ hs=pcFailover(d)||hs; });
      done("Set Drive Offline Succeeded.", `디스크를 RAID 에서 일부러 뺐습니다(교체 전 안전하게 빼거나 장애 연습). VD 가 Dgrd 가 됩니다.${hs?` 핫스페어 ${hs.slot}번이 바로 리빌드를 시작했습니다.`:" 다시 넣으려면 set online(데이터가 옛날 것일 수 있음) 또는 start rebuild."}`); return; }
    if (s==="online"){ const bad=list.find(p=>!(p.state==="Offln"&&p.dg!=null)); if (bad){ pcFail(t,"Set Drive Online Failed",`${bad.slot}번은 RAID 에서 빠진 Offln 디스크가 아닙니다.`); return; }
      list.forEach(p=>p.state="Onln"); pcVdSync(); done("Set Drive Online Succeeded.","<span class=\"twarn\">주의</span>: 리빌드 없이 바로 넣어서, 빠져 있던 동안 바뀐 데이터는 이 디스크에 없습니다. 실무에서는 start rebuild 가 안전합니다."); return; }
    if (s==="jbod"){ pcFail(t,"Un-supported command","(연습) JBOD(RAID 없이 디스크 그대로 쓰기) 설정은 이 실습에서 다루지 않습니다."); return; }
    pcFail(t,"Un-supported command","set good · set offline · set online 중 하나를 쓰세요."); return; }
  if (v0==="start" && v1==="rebuild"){ const bad=list.find(p=>!(p.state==="Offln"&&p.dg!=null)); if (bad){ pcFail(t,"Start Drive Rebuild Failed",`${bad.slot}번은 RAID 에서 빠진(Offln) 디스크가 아닙니다. 새 디스크는 핫스페어로 지정하거나 같은 슬롯 교체 시 자동으로 리빌드됩니다.`); return; }
    list.forEach(p=>{ p.state="Rbld"; p.rb={t0:Date.now(), dur:20000}; }); pcVdSync(); done("Start Drive Rebuild Succeeded.", `진행률: ${esc(t)} /c0/e${R.eid}/s${list[0].slot} show rebuild`); return; }
  pcFail(t,"Un-supported command", "디스크 명령: show [all] · start|stop locate · show rebuild · add|delete hotsparedrive [dgs=N] · set good|offline|online · start rebuild"); }
function pcForeign(t, r){ const R=PC(), F=R.pds.filter(p=>p.frgn), v0=r[0]||"";
  const tbl=()=>["FOREIGN CONFIGURATION :","=====================",""].concat(pcTbl(["DG","EID:Slot","Type","State","Size","NoVDs"],[["0","-","RAID1","Frgn",pcSz(F[0].gb),"1"]]),["","NoVDs - Number of VDs in disk group|DG - Diskgroup",`Total foreign drive groups = 1`]);
  if (v0==="show"){ if (!F.length){ pcOut(t, pcHead(t,"Success","Couldn't find any foreign Configuration"), "다른 서버의 RAID 정보가 남은 디스크가 없습니다."); return; }
    pcOut(t, pcHead(t,"Success","Operation on foreign configuration Succeeded").concat(tbl()), `Foreign = 이 디스크에 다른 서버(또는 예전 RAID)의 구성 정보가 남아 있다는 뜻. 슬롯: ${F.map(p=>p.slot).join(", ")}. 교체용으로 받은 중고 디스크면 지우고(del), 다른 서버에서 RAID 째로 옮겨 온 디스크면 가져옵니다(import).`); return; }
  if (!F.length){ pcFail(t,"Couldn't find any foreign Configuration","가져오거나 지울 Foreign 디스크가 없습니다."); return; }
  if (v0==="import" && r.includes("preview")){ pcOut(t, pcHead(t,"Success","Operation on foreign configuration Succeeded").concat(tbl()), "preview = 미리보기만, 아무것도 바뀌지 않습니다. 가져오면 디스크 1개짜리 RAID1(반쪽)이 생깁니다."); return; }
  if (v0==="import"){ const dg=Math.max(-1,...R.vds.map(v=>v.dg))+1, id=Math.max(-1,...R.vds.map(v=>v.id))+1; F.forEach(p=>{ p.frgn=false; p.state="Onln"; p.dg=dg; }); R.vds.push({id, dg, lvl:1, n:2, name:"", gb:F[0].gb, cons:"Yes", at:nowStr()}); pcVdSync(); pcEv(`Foreign configuration imported`); simSave();
    pcOut(t, pcHead(t,"Success","Successfully imported foreign configuration"), `<span class="twarn">주의</span>: 다른 서버의 반쪽 RAID 가 VD${id}(Dgrd)로 생겼습니다. 교체용 디스크였다면 잘못 가져온 것입니다 → /c0/v${id} del 후 /c0/fall show 로 다시 확인. 실무에서는 import 전에 반드시 preview.`); return; }
  if (v0==="del"||v0==="delete"){ F.forEach(p=>{ p.frgn=false; }); pcEv("Foreign configuration cleared"); simSave();
    pcOut(t, pcHead(t,"Success","Successfully deleted foreign configuration"), `${F.map(p=>p.slot).join(", ")}번 디스크의 옛 RAID 정보를 지웠습니다. 이제 빈 디스크(UGood)라 핫스페어나 새 RAID 에 쓸 수 있습니다.`); return; }
  pcFail(t,"Un-supported command","/c0/fall show · /c0/fall import preview · /c0/fall import · /c0/fall del"); }
function pcAddVd(t, args){ const R=PC(), kv={}; let lvl=null;
  args.forEach(a=>{ const m=a.match(/^r(\d+)$/i); if (m) lvl=+m[1]; else if (a.includes("=")){ const i=a.indexOf("="); kv[a.slice(0,i).toLowerCase()]=a.slice(i+1); } });
  if (kv.type){ const m=kv.type.match(/raid(\d+)/i); if (m) lvl=+m[1]; }
  if (lvl==null || !kv.drives){ pcFail(t,"Add VD Failed","모양: /c0 add vd r1 drives=" + R.eid + ":2,3 [name=DATA] [size=100GB] — r 뒤에 RAID 레벨, drives= 에 인클로저:슬롯"); return; }
  if (![0,1,5,6,10].includes(lvl)){ pcFail(t,"Add VD Failed",`(연습) RAID ${lvl} 는 이 실습에서 다루지 않습니다(0 · 1 · 5 · 6 · 10).`); return; }
  const ds=[]; for (const part of kv.drives.split(/,(?=\d+:)/)){ const m=part.match(/^(\d+):([\d,\-]+)$/); if (!m){ pcFail(t,"Add VD Failed",`drives= 모양이 틀렸습니다: ${esc(part)} — 예) ${R.eid}:2,3 또는 ${R.eid}:2-5`); return; } if (+m[1]!==R.eid){ pcFail(t,"Add VD Failed",`인클로저 번호가 틀렸습니다. 이 서버는 ${R.eid} 입니다.`); return; } ds.push(...pcSlots(m[2])); }
  const pd=ds.map(pcPd); if (pd.some(x=>!x)){ pcFail(t,"Add VD Failed",`없는 슬롯이 있습니다: ${ds.filter(s=>!pcPd(s)).join(", ")}`); return; }
  const bad=pd.find(p=>p.state!=="UGood"||p.frgn); if (bad){ pcFail(t,"Add VD Failed", bad.frgn?`${bad.slot}번은 Foreign 디스크입니다. /c0/fall del 로 먼저 정리하세요.`:`${bad.slot}번은 ${bad.state} 상태입니다. 빈 디스크(UGood)만 RAID 로 묶을 수 있습니다. 다른 RAID 디스크를 쓰면 그 데이터가 사라지므로 막혀 있습니다.`); return; }
  const n=pd.length, rule={0:n>=1,1:n===2,5:n>=3,6:n>=4,10:n>=4&&n%2===0}[lvl];
  if (!rule){ pcFail(t,"Add VD Failed",`RAID ${lvl} 디스크 개수가 맞지 않습니다(지금 ${n}개). RAID1 = 2개 · RAID5 = 3개 이상 · RAID6 = 4개 이상 · RAID10 = 4개 이상 짝수.`); return; }
  const mn=Math.min(...pd.map(p=>p.gb)), cap={0:mn*n,1:mn,5:mn*(n-1),6:mn*(n-2),10:mn*n/2}[lvl], want=kv.size?pcGB(kv.size):cap;
  if (want>cap+0.01){ pcFail(t,"Add VD Failed",`size 가 너무 큽니다. 이 디스크들로 만들 수 있는 최대 크기는 ${pcSz(cap)} 입니다.`); return; }
  const dg=Math.max(-1,...R.vds.map(v=>v.dg))+1, id=Math.max(-1,...R.vds.map(v=>v.id))+1;
  pd.forEach(p=>{ p.state="Onln"; p.dg=dg; }); R.vds.push({id, dg, lvl, n, name:(kv.name||"").slice(0,15), gb:want, cons:"No", at:nowStr()}); pcVdSync();
  pcEv(`Created VD ${String(id).padStart(2,"0")}/${id}`); lcAdd("-","Storage","Informational",`(연습) Virtual Disk ${id} on Integrated RAID Controller 1 has been created.`); simSave();
  pcOut(t, pcHead(t,"Success","Add VD Succeeded."), `RAID${lvl} ${pcSz(want)} VD${id}(DG ${dg})를 만들었습니다. OS 에는 새 디스크로 보입니다(lsblk 로 확인 · 파티션·포맷 전). Consist=No = 아직 초기화 전 → /c0/v${id} start init`); }

/* ---- 실행 경로 (PATH 에 없음 → ./ 또는 전체 경로) ---- */
exec1=(orig=>function(str){
  const s=str.trim().replace(/^sudo\s+/,""), m=s.match(/^(\S*\/)?(perccli64|perccli2|perccli)(?=\s|$)(.*)$/); if (!m) return orig(str);
  const t=m[2], pre=m[1]||"", I=PCI().inst; ERRF=false;
  if (!pre){ ERRF=true; tprint(`bash: ${esc(t)}: command not found`,"terr");
    const it=Object.keys(I).find(k=>I[k]); omHint(it ? `설치는 됐지만 ${esc(PC_PKG[it].dir)} 가 PATH 에 없습니다(perccli 는 원래 그렇습니다). → cd ${esc(PC_PKG[it].dir)} 한 뒤 ./${esc(it)} 또는 전체 경로 ${esc(PC_PKG[it].dir)}/${esc(it)}` : "perccli 는 리눅스 기본 명령이 아니라 Dell 에서 받아 설치해야 합니다 → learn 23"); return false; }
  const n=resolvePath(pre+t);
  if (!n || !n.file || !n.pcTool){ ERRF=true; tprint(`bash: ${esc(pre+t)}: No such file or directory`,"terr"); omHint(Object.keys(I).some(k=>I[k]) ? `perccli 실행 파일은 ${Object.keys(I).filter(k=>I[k]).map(k=>esc(PC_PKG[k].dir)+"/"+k).join(" · ")} 에 있습니다. ./ 는 '지금 폴더' 라는 뜻이라 그 폴더 안에서만 됩니다.` : "아직 설치 전입니다 → learn 23"); return false; }
  pcRun(n.pcTool, tokenize(m[3]||"")); return !ERRF; })(exec1);
addSysFS=(orig=>function(root){ orig(root); if (typeof SIM==="undefined"||!SIM) return; const I=PCI().inst;
  Object.keys(I).filter(k=>I[k]).forEach(k=>{ const segs=PC_PKG[k].dir.split("/").filter(Boolean); let n=root;
    segs.forEach((sg,i)=>{ n=addKid(n, mkNode(sg, i===0?"추가 프로그램 설치 위치":sg)); }); if (!n.kids.some(x=>x.name===k)) mkTxt(n, k, ()=>`(연습) ${k} 실행 파일 — ./${k} show 로 실행`, {pcTool:k}); });
  if (typeof ISRH==="function" && ISRH() && SIM.rh && SIM.rh.usb){ const u=walkAbs(SIM.rh.usb, root); if (u && !u.file) Object.entries(PC_PKG).forEach(([k,p])=>{ if (!u.kids.some(x=>x.name===p.tgz)) mkTxt(u, p.tgz, ()=>`(연습) ${k} 설치 파일(압축). tar -xzf 로 풉니다.`, {tgz:k}); }); }
})(addSysFS);
function pcInstall(k, how){ PCI().inst[k]=true; if (how==="deb"){ APT().pk[PC_PKG[k].pkg]={v:PC_PKG[k].ver+"-2", auto:false, d:[], sz:0, dist:"local", arch:k==="perccli2"?"amd64":"all"}; } simSave(); buildFS(); }
const pcFileKind = (n, tag) => n && n.file ? ((String(textOf(n)).match(new RegExp("^#"+tag+":(\\w+)"))||[])[1]||null) : null;

/* ---- 설치: RHEL rpm ---- */
CMDS.rpm=(orig=>function(a){ if (typeof ISRH!=="function" || !ISRH()) return orig(a);
  const f=a.filter(x=>/^-/.test(x)).join(""), w=a.filter(x=>!/^-/.test(x)), I=PCI().inst;
  if (/[iU]/.test(f) && w.length){ const n=resolvePath(w[0]), k=pcFileKind(n,"rpm");
    if (!n){ ERRF=true; tprint(`error: open of ${esc(w[0])} failed: No such file or directory`,"terr"); omHint("파일 이름을 확인하세요. ls 로 보고, 긴 이름은 앞 몇 글자 + Tab."); return; }
    if (!k) return orig(a);
    if (I[k] && /i/.test(f)){ ERRF=true; tprint(`\tpackage ${esc(PC_PKG[k].pkg)}-${esc(PC_PKG[k].ver)}-1.${PC_PKG[k].arch} is already installed`,"terr"); note("이미 설치돼 있습니다. 새 버전으로 바꿀 때는 rpm -Uvh 를 씁니다."); return; }
    printLines((/v/.test(f)?["Verifying...                          ################################# [100%]","Preparing...                          ################################# [100%]","Updating / installing...",`   1:${(PC_PKG[k].pkg+"-"+PC_PKG[k].ver+"-1").padEnd(34)}################################# [100%]`]:[]));
    pcInstall(k,"rpm"); note(`${/v/.test(f)?"":"아무것도 안 나오면 성공입니다(-v 를 붙이면 진행 표시). "}설치 위치: ${esc(PC_PKG[k].dir)}/${esc(k)} — PATH 에 자동으로 안 들어가니 그 폴더로 가서 ./${esc(k)} 로 실행합니다.`); return; }
  if (/e/.test(f) && w.length && Object.keys(PC_PKG).some(k=>PC_PKG[k].pkg===w[0])){ const k=Object.keys(PC_PKG).find(k=>PC_PKG[k].pkg===w[0]); if (!I[k]){ ERRF=true; tprint(`error: package ${esc(w[0])} is not installed`,"terr"); return; } I[k]=false; simSave(); buildFS(); return; }
  if (/q/.test(f) && !/a/.test(f) && w.length && Object.keys(PC_PKG).some(k=>PC_PKG[k].pkg===w[0])){ const k=Object.keys(PC_PKG).find(k=>PC_PKG[k].pkg===w[0]); if (I[k]) tprint(esc(`${PC_PKG[k].pkg}-${PC_PKG[k].ver}-1.${PC_PKG[k].arch}`)); else { ERRF=true; tprint(`package ${esc(w[0])} is not installed`,"terr"); } return; }
  orig(a); if (/q/.test(f)&&/a/.test(f)) printLines(Object.keys(I).filter(k=>I[k]).map(k=>`${PC_PKG[k].pkg}-${PC_PKG[k].ver}-1.${PC_PKG[k].arch}`)); })(CMDS.rpm);
/* ---- 설치: Ubuntu (alien 으로 rpm → deb, dpkg -i) ---- */
CMDS.apt=(orig=>function(a, raw){ if ((typeof ISRH==="function"&&ISRH()) || !a.some(x=>/^install$/i.test(x)) || !a.includes("alien")) return orig(a, raw);
  const others=a.filter(x=>!/^-/.test(x)&&!/^install$/i.test(x)&&x!=="alien"); if (others.length) return orig(a, raw);
  if (PCI().alien){ printLines(["Reading package lists... Done","Building dependency tree... Done","Reading state information... Done","alien is already the newest version (연습).","0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded."]); return; }
  printLines(["Reading package lists... Done","Building dependency tree... Done","Reading state information... Done","The following additional packages will be installed:","  debugedit rpm rpm-common rpm2cpio","The following NEW packages will be installed:","  alien debugedit rpm rpm-common rpm2cpio","0 upgraded, 5 newly installed, 0 to remove and 0 not upgraded.","(연습) Get:1 ~ Get:5 http://archive.ubuntu.com/ubuntu noble/universe ...","Setting up rpm-common ...","Setting up rpm2cpio ...","Setting up rpm ...","Setting up alien ...","Processing triggers for man-db ..."]);
  PCI().alien=true; simSave(); note("alien = rpm 패키지를 Ubuntu 용 .deb 로 바꿔 주는 도구. Dell 은 perccli 를 rpm 으로만 주기 때문에 Ubuntu 에서는 이렇게 바꿔서 설치합니다(Dell 안내 방식)."); })(CMDS.apt);
CMDS.alien=function(a){ if ((typeof ISRH==="function"&&ISRH()) || !PCI().alien){ ERRF=true; printLines(["Command 'alien' not found, but can be installed with:","","sudo apt install alien"]); if (typeof ISRH==="function"&&ISRH()) note("RHEL 은 rpm 을 그대로 설치하면 되므로 alien 이 필요 없습니다 → rpm -ivh"); return; }
  const f=a.find(x=>!/^-/.test(x)), n=f&&resolvePath(f), k=pcFileKind(n,"rpm");
  if (!f){ ERRF=true; tprint("Usage: alien [options] file [...]","terr"); return; }
  if (!n){ ERRF=true; tprint(`File "${esc(f)}" not found.`,"terr"); return; }
  if (!k){ ERRF=true; tprint(`(연습) 이 실습에서 바꿀 수 있는 rpm 은 perccli 설치 파일뿐입니다.`,"terr"); return; }
  const deb=a.includes("-k")?PC_PKG[k].deb.replace("-2_","-1_"):PC_PKG[k].deb, dest=(nodePath(CWD)==="/"?"":nodePath(CWD))+"/"+deb, e=ufsWrite(dest, `#deb:${k}\n(연습) alien 으로 만든 ${PC_PKG[k].pkg} 설치 파일(.deb) — dpkg -i 로 설치`);
  if (e){ ERRF=true; tprint(esc(e),"terr"); return; } ufsSave(); buildFS();
  printLines(["Warning: alien is not running as root!","Warning: Ownerships of files in the generated packages will probably be wrong.",`${deb} generated`]); note("sudo 로 실행하면 첫 두 줄 경고는 안 나옵니다(이 실습 셸은 이미 관리자라 무시해도 됩니다). 다음: dpkg -i "+esc(deb)); };
CMDS.dpkg=(orig=>function(a){ if (!/^(-i|--install)$/.test(a[0]||"")) return orig(a);
  const n=a[1]&&resolvePath(a[1]), k=pcFileKind(n,"deb"); if (!k) return orig(a);
  const p=PC_PKG[k], v=(String(n.name).match(/_(\d[^_]*)_/)||[])[1]||p.ver+"-2";
  printLines([`Selecting previously unselected package ${p.pkg}.`,"(Reading database ... 74213 files and directories currently installed.)",`Preparing to unpack ${n.name} ...`,`Unpacking ${p.pkg} (${v}) ...`,`Setting up ${p.pkg} (${v}) ...`]);
  pcInstall(k,"deb"); note(`설치 위치: ${esc(p.dir)}/${esc(k)} (RHEL 과 같음). 확인: dpkg -l | grep -i ${esc(p.pkg)}`); })(CMDS.dpkg);
CMDS.wget=(orig=>function(a){ const u=a.find(x=>/^https?:\/\//.test(x))||"", fn=u.split("/").pop(), k=Object.keys(PC_PKG).find(k=>PC_PKG[k].tgz===fn);
  if (!k || !/^https?:\/\/192\.168\.0\.10\/fw\//.test(u)) return orig(a);
  const dest=(nodePath(CWD)==="/"?"":nodePath(CWD))+"/"+fn, e=ufsWrite(dest, `#tgz:${k}\n(연습) ${k} 설치 파일(압축). tar -xzf 로 풉니다.`); if (e){ ERRF=true; tprint(esc(e),"terr"); return; } ufsSave(); buildFS();
  const ts=new Date().toISOString().replace("T"," ").slice(0,19);
  printLines([`--${ts}--  ${u}`,"Connecting to 192.168.0.10:80... connected.","HTTP request sent, awaiting response... 200 OK","Length: 4823041 (4.6M) [application/x-gzip]",`Saving to: ‘${fn}’`,"",`${fn.slice(0,24).padEnd(24)} 100%[===================>]   4.60M  --.-KB/s    in 0.05s`,"",`${ts} (92.0 MB/s) - ‘${fn}’ saved [4823041/4823041]`]); })(CMDS.wget);
CMDS.setos=(orig=>function(a){ const was=typeof ISRH==="function"&&ISRH(); orig(a); if ((typeof ISRH==="function"&&ISRH())!==was){ delete SIM.pc; simSave(); buildFS(); } })(CMDS.setos);

/* ---- 장애·교체 연습 (fault disk · fault swap) ---- */
CMDS.fault=(orig=>function(a){ const sub=(a[0]||"").toLowerCase();
  if (!sub){ orig(a); tprint(`<div class="tdim">fault disk [슬롯] RAID 디스크 고장 내기 · fault swap &lt;슬롯&gt; [new|used] 고장 디스크를 빼고 새 디스크 끼우기 (perccli 실습용)</div>`); return; }
  if (sub!=="disk" && sub!=="swap") return orig(a);
  const R=PC();
  if (sub==="disk"){ const s=a[1]!=null?+a[1]:(R.pds.filter(p=>p.state==="Onln"&&p.dg===(R.vds[0]||{}).dg).slice(-1)[0]||{}).slot, p=pcPd(s);
    if (!p || p.state!=="Onln"){ ERRF=true; tprint(`(연습) ${s==null?"고장 낼 RAID 디스크가 없습니다":esc(String(s))+"번은 RAID 에 쓰이는(Onln) 디스크가 아닙니다"}.`,"terr"); return; }
    p.state="UBad"; pcEv(`State change on PD ${String(p.slot).padStart(2,"0")}(e0x${R.eid.toString(16)}/s${p.slot}) from ONLINE(18) to FAILED(11)`);
    if (typeof selPush==="function") selPush("Critical","Drive Slot",`Fault detected on drive ${p.slot} in disk drive bay 1.`); lcAdd("PDR1","Storage","Critical",`Fault detected on drive ${p.slot} in disk drive bay 1.`);
    pcVdSync(); const hs=pcFailover(p.dg); simSave();
    tprint(`<span class="twarn">[가상 서버] ${p.slot}번 디스크가 고장 났습니다.</span> 서버 앞 LED 가 주황색으로 깜빡이고, iDRAC 에 PDR1 경고가 남습니다.`);
    note(hs?`전역 핫스페어 ${hs.slot}번이 자동으로 들어가 리빌드를 시작했습니다(VD 는 리빌드 끝날 때까지 Dgrd). 확인: ./${esc(R.tool)} /c0 show`:`핫스페어가 없어 VD 가 Dgrd(한쪽만 살아 있음) 상태로 버팁니다. 같은 슬롯에 새 디스크를 끼우면(fault swap ${p.slot} new) 자동으로 리빌드됩니다.`); return; }
  const s=+a[1], p=pcPd(s), kind=(a[2]||"").toLowerCase();
  if (a[1]==null || !p){ ERRF=true; tprint("(연습) 사용법: fault swap &lt;슬롯&gt; [new|used] — 그 슬롯 디스크를 빼고 새 디스크를 끼웁니다.","terr"); return; }
  if (/^(Onln|Rbld)$/.test(p.state)){ ERRF=true; tprint(`(연습) ${s}번은 지금 RAID 에 쓰이는(${p.state}) 디스크입니다. 멀쩡한 RAID 디스크를 뽑으면 VD 가 망가집니다 — 먼저 locate 로 슬롯을 확인하는 습관!`,"terr"); return; }
  const member=p.dg!=null && R.vds.some(v=>v.dg===p.dg&&v.st!=="Optl"), used=kind?kind==="used":!member;
  Object.assign(p, {state:"UGood", frgn:used, loc:false}); delete p.rb; delete p.dgs;
  if (member && !used){ p.state="Rbld"; p.rb={t0:Date.now(), dur:20000}; } else p.dg=null;
  pcEv(`PD inserted: ${String(s).padStart(2,"0")}(e0x${R.eid.toString(16)}/s${s})`); lcAdd("-","Storage","Informational",`(연습) Drive ${s} is installed in disk drive bay 1.`); pcVdSync(); simSave();
  tprint(`<span class="tok">[가상 서버] ${s}번 슬롯 디스크를 빼고 ${used?"다른 서버에서 쓰던":"새"} 디스크를 끼웠습니다.</span>`);
  note(p.state==="Rbld"?"같은 자리에 새 디스크를 넣어 자동으로 리빌드가 시작됐습니다(PERC 기본 동작). 진행률: show rebuild":used?"쓰던 디스크라 예전 RAID 정보(Foreign)가 남아 있습니다. eall/sall show 에서 DG 가 F 로 보입니다 → /c0/fall show":"빈 디스크(UGood)로 보입니다. 핫스페어로 지정해 두면 다음 고장에 대비할 수 있습니다."); })(CMDS.fault);

if (typeof MAN==="object") Object.assign(MAN,{
  perccli64:["./perccli64 [/c0[/vN|/eE/sS|/fall]] <show|add|del|set|start|stop> ...","Dell PERC 9·10·11 RAID 컨트롤러 명령(설치 필요, 위치 /opt/MegaRAID/perccli). 조회·디스크 LED·핫스페어·리빌드·RAID 만들기·지우기·Foreign 처리. PERC 12·13 은 perccli2.","cd /opt/MegaRAID/perccli\n./perccli64 show\n./perccli64 /c0 show\n./perccli64 /c0/eall/sall show\n./perccli64 help"],
  perccli2:["./perccli2 ... (perccli64 와 거의 같은 문법)","Dell PERC 12·13(H965 · H975) 용 명령. 위치 /opt/MegaRAID/perccli2.","cd /opt/MegaRAID/perccli2\n./perccli2 /c0 show"],
  alien:["alien [-k] <파일.rpm>","rpm 패키지를 Ubuntu 용 .deb 로 바꿉니다(apt install alien 필요). Dell perccli 를 Ubuntu 에 설치할 때 씁니다.","sudo apt install -y alien\nalien perccli-*.rpm\nsudo dpkg -i perccli_*.deb"]});

/* ---- 레슨 23 ---- */
const PCT = () => PC().tool, PCD = () => PC_PKG[PCT()].dir, PCX = () => `./${PCT()}`, PCE = () => PC().eid;
const pcFree = () => PC().pds.filter(p=>p.state==="UGood"&&!p.frgn).map(p=>p.slot);
const pcData = () => PC().vds.find(v=>v.name==="DATA");
const pcHS = () => PC().pds.find(p=>/^(GHS|Rbld)$/.test(p.state)&&p.rbFrom!=="x");
LESSONS.push(
 {t:"PERCCLI — RAID 컨트롤러 설치·점검·장애·RAID 만들기", intro:"perccli 는 RAID 카드(PERC)를 OS 안에서 직접 다루는 Dell 명령입니다. 설치 → 조회 → 디스크 찾기 → RAID 만들기 → 핫스페어 → 디스크 고장·리빌드 → 교체·Foreign 정리 → 지우기까지 현장 순서대로 합니다. 지우기·만들기는 실제 서버에서 데이터가 사라지는 명령이니 연습에서 손에 익히세요.", s:[
  {g:"홈으로 가세요", c:"cd ~", ok:x=>x.cwd==="/", tip:"설치 파일은 홈 아래에 풀어서 작업합니다."},
  {g:"RHEL 서버로 바꾸세요 (이미 RHEL 이면 그대로)", c:"setos rhel", ok:x=>ISRH(), tip:"Ubuntu 에서는 wget 으로 받아 alien → dpkg -i 로 설치합니다(man alien)."},
  {g:"USB 연결 폴더를 준비하세요", c:"mkdir -p /mnt/usb", ok:x=>UFS.d.includes("/mnt/usb"), tip:"-p = 이미 있으면 그냥 넘어감."},
  {g:"USB 를 연결하세요 (이미 연결돼 있으면 already mounted 가 나와도 됩니다)", c:"mount /dev/sdb1 /mnt/usb", ok:x=>!!RH().usb, tip:"USB = sdb1."},
  {g:"USB 안에서 PERCCLI 설치 파일을 찾으세요", c:"ls /mnt/usb", ok:x=>isCmd(x,"ls")&&/PERCCLI|perccli2/.test(x.out), tip:"PERCCLI_… = PERC 9~11 용, perccli2_… = PERC 12·13(H965·H975) 용. 우리 서버 RAID 카드에 맞는 것을 고릅니다."},
  {g:"풀 폴더를 만드세요", c:"mkdir perccli", ok:x=>UFS.d.some(d=>/^\/perccli$/.test(d)), tip:""},
  {g:"우리 서버 RAID 카드에 맞는 파일을 푸세요", c:()=>`tar -xzf /mnt/usb/${PC_PKG[PCT()].tgz} -C perccli`, ok:x=>Object.keys(UFS.f).some(f=>/^\/perccli\/.*\.rpm$/.test(f)), tip:"카드 이름은 racadm storage get controllers 나 omreport storage controller 로 미리 확인합니다."},
  {g:"그 폴더로 들어가세요", c:"cd perccli", ok:x=>/\/perccli$/.test(x.cwd), tip:""},
  {g:"설치 파일(rpm)을 확인하세요", c:"ls", ok:x=>isCmd(x,"ls")&&/\.rpm/.test(x.out), tip:"rpm = RHEL 계열 설치 패키지."},
  {g:"rpm 으로 설치하세요", c:()=>`rpm -ivh ${PC_PKG[PCT()].rpm}`, ok:x=>!!PCI().inst[PCT()], tip:"i 설치 · v 자세히 · h 진행 막대. 업그레이드는 -Uvh."},
  {g:"바로 실행해 보세요 — command not found 가 납니다", c:()=>`${PCT()} show`, ok:x=>x.tk[0]===PCT()&&!x.ok, tip:"perccli 는 설치해도 PATH 에 안 들어갑니다. 신입이 제일 많이 막히는 곳."},
  {g:"설치된 폴더로 가세요", c:()=>`cd ${PCD()}`, ok:x=>x.cwd===PCD(), tip:"/opt = 추가 프로그램이 설치되는 곳."},
  {g:"./ 를 붙여 컨트롤러 목록을 보세요", c:()=>`${PCX()} show`, ok:x=>/Number of Controllers = 1/.test(x.out), tip:"Hlth 가 Opt 면 정상. 0개로 나오면 도구가 카드 세대와 안 맞는 것(perccli ↔ perccli2)."},
  {g:"0번 컨트롤러를 자세히 보세요", c:()=>`${PCX()} /c0 show`, ok:x=>/PD LIST/.test(x.out), tip:"TOPOLOGY → VD LIST → PD LIST 순서로 읽습니다. 장애 문의 때 가장 먼저 치는 명령."},
  {g:"가상 디스크(VD)만 보세요", c:()=>`${PCX()} /c0/vall show`, ok:x=>/Virtual Drives/.test(x.out), tip:"DG/VD 0/0 = 디스크 그룹 0 의 VD 0. OS 가 깔린 디스크입니다."},
  {g:"물리 디스크(PD)를 모두 보세요", c:()=>`${PCX()} /c0/eall/sall show`, ok:x=>/EID:Slt/.test(x.out), tip:"EID:Slt = 인클로저:슬롯 번호. 이후 명령에서 /e64/s2 처럼 씁니다."},
  {g:"빈 디스크 하나의 LED 를 깜빡이세요", c:()=>`${PCX()} /c0/e${PCE()}/s${pcFree()[0]} start locate`, ok:x=>PC().pds.some(p=>p.loc), tip:"교체·작업 전에 슬롯을 눈으로 확인하는 습관. 잘못 뽑으면 RAID 가 깨집니다."},
  {g:"LED 를 끄세요", c:()=>`${PCX()} /c0/e${PCE()}/s${(PC().pds.find(p=>p.loc)||{slot:pcFree()[0]}).slot} stop locate`, ok:x=>/stop locate/.test(x.raw)&&!PC().pds.some(p=>p.loc), tip:""},
  {g:"빈 디스크 2개로 RAID1 데이터 디스크(DATA)를 만드세요", c:()=>`${PCX()} /c0 add vd r1 drives=${PCE()}:${pcFree().slice(0,2).join(",")} name=DATA`, ok:x=>!!pcData(), tip:"r1 = RAID1(거울). drives=인클로저:슬롯,슬롯. 실제로는 이 디스크의 데이터가 사라지니 빈 디스크인지 꼭 확인."},
  {g:"새 VD 를 초기화하세요", c:()=>`${PCX()} /c0/v${(pcData()||{id:1}).id} start init full`, ok:x=>!!(pcData()&&(pcData().init||pcData().cons==="Yes")), tip:"full = 전체 초기화. Consist 가 Yes 가 되면 끝."},
  {g:"초기화 진행률을 보세요", c:()=>`${PCX()} /c0/v${(pcData()||{id:1}).id} show init`, ok:x=>/Initialization Status/.test(x.out), tip:"실제로는 수 시간. 그동안도 VD 는 쓸 수 있습니다."},
  {g:"남은 빈 디스크를 전역 핫스페어로 지정하세요", c:()=>`${PCX()} /c0/e${PCE()}/s${pcFree()[0]} add hotsparedrive`, ok:x=>PC().pds.some(p=>p.state==="GHS"), tip:"GHS = 어떤 RAID 든 고장 나면 자동으로 대신 들어가는 예비 디스크. dgs=번호 를 붙이면 그 그룹 전용(DHS)."},
  {g:"[장애 발생] OS 디스크(VD0) 중 하나를 고장 내세요 (연습 명령)", c:"fault disk", ok:x=>PC().pds.some(p=>p.state==="UBad"), tip:"실제로는 iDRAC 경고·서버 앞 주황 LED 로 알게 됩니다."},
  {g:"상태를 보세요 — VD 가 Dgrd, 핫스페어가 Rbld 입니다", c:()=>`${PCX()} /c0 show`, ok:x=>/Dgrd|Rbld/.test(x.out), tip:"Dgrd = 한쪽 디스크로 버티는 중(데이터는 살아 있음). Rbld = 핫스페어가 데이터를 채우는 중."},
  {g:"리빌드 진행률을 보세요", c:()=>`${PCX()} /c0/eall/sall show rebuild`, ok:x=>/Rebuild Status/.test(x.out), tip:"In progress 와 % 가 보입니다. 실제로는 수 시간."},
  {g:"VD 가 다시 Optl 이 될 때까지 확인하세요 (20초쯤 뒤 다시 실행)", c:()=>`${PCX()} /c0/vall show`, ok:x=>PC().vds.every(v=>v.st==="Optl")&&/Optl/.test(x.out), tip:"리빌드가 끝나면 핫스페어였던 디스크가 RAID 정식 구성원(Onln)이 됩니다."},
  {g:"고장 난 디스크를 빼고 교체 디스크를 끼우세요 (연습 명령)", c:()=>`fault swap ${(PC().pds.find(p=>p.state==="UBad")||{slot:1}).slot}`, ok:x=>PC().pds.some(p=>p.frgn), tip:"받은 교체 디스크가 다른 서버에서 쓰던 것이라 예전 RAID 정보가 남아 있는 상황입니다."},
  {g:"디스크 목록을 보세요 — DG 칸이 F 입니다", c:()=>`${PCX()} /c0/eall/sall show`, ok:x=>/EID:Slt/.test(x.out)&&PC().pds.some(p=>p.frgn), tip:"F = Foreign."},
  {g:"Foreign 정보를 확인하세요", c:()=>`${PCX()} /c0/fall show`, ok:x=>/FOREIGN CONFIGURATION/.test(x.out), tip:"import 하면 남의 RAID 가 붙어 버립니다. 교체용 디스크면 지우는(del) 것이 정답."},
  {g:"Foreign 정보를 지우세요", c:()=>`${PCX()} /c0/fall del`, ok:x=>!PC().pds.some(p=>p.frgn), tip:"이제 빈 디스크(UGood)."},
  {g:"교체한 디스크를 새 핫스페어로 지정하세요", c:()=>`${PCX()} /c0/e${PCE()}/s${pcFree()[0]} add hotsparedrive`, ok:x=>PC().pds.filter(p=>p.state==="GHS").length>=1&&/hotsparedrive/.test(x.raw), tip:"핫스페어가 RAID 로 들어가 쓰였으니 새 예비를 다시 채워 둡니다."},
  {g:"연습용 DATA VD 를 지우세요", c:()=>`${PCX()} /c0/v${(pcData()||{id:1}).id} del`, ok:x=>!pcData(), tip:"지우면 데이터는 되돌릴 수 없습니다. 실제로는 백업·용도 확인이 먼저."},
  {g:"OS 디스크(VD0)도 지워 보세요 — 막힙니다", c:()=>`${PCX()} /c0/v0 del`, ok:x=>/v0 del/.test(x.raw)&&!x.ok, tip:"OS·파일시스템이 있는 VD 는 force 가 필요합니다. force 는 정말 지워도 될 때만."},
  {g:"iDRAC 에서도 같은 디스크 상태인지 확인하세요", c:"racadm storage get pdisks -o", ok:x=>rac(x,"storage","get","pdisks"), tip:"수료! perccli · omreport · racadm 은 같은 RAID 카드를 보는 세 가지 창입니다. OS 가 죽었을 때는 iDRAC(racadm) 으로, 세밀한 작업은 perccli 로."},
 ]});
/* 서버 모델을 바꾸면(샘플 모드) RAID 카드 세대도 바뀌므로 가상 RAID 상태를 새로 만듦 */
if (typeof setSrv==="function") setSrv=(orig=>function(m, src){ const was=SRV&&SRV.m; orig(m, src); if (typeof SIM!=="undefined" && SIM && SIM.raid && !SIM.raid.real && (SRV&&SRV.m)!==was){ delete SIM.raid; simSave(); } })(setSrv);
