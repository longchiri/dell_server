/* ===================== 터미널 실습 8: 펌웨어 업데이트 · SCP(서버 설정 파일) ===================== */
/* 근거: iDRAC9 RACADM CLI Guide(update · get/set -t xml), Dell Server Configuration Profiles Reference Guide
   (RAC976 내보내기 · RAC977 가져오기 · RAC1114 미리보기 · SYS043 · SYS053 · SYS079).
   업데이트 파일 이름·버전은 연습용(TEST·9.9.9)이며 실제 Dell 파일이 아니다. 문서에 없는 문구는 (연습) 표시. */
const FW_SHARE = "192.168.0.10";
const FW_PKG = {
  "BIOS_TEST1_WN64_9.9.9.EXE":{comp:"bios", name:"BIOS", fqdd:"BIOS.Setup.1-1", ver:"9.9.9", reboot:true, mb:30},
  "iDRAC-with-Lifecycle-Controller_Firmware_TEST2_WN64_9.99.99.99_A00.EXE":{comp:"idrac", name:"Integrated Dell Remote Access Controller", fqdd:"iDRAC.Embedded.1-1", ver:"9.99.99.99", reboot:false, mb:250},
  "firmimgFIT.d9":{comp:"idrac", name:"Integrated Dell Remote Access Controller", fqdd:"iDRAC.Embedded.1-1", ver:"9.99.99.99", reboot:false, mb:240},
  "Network_Firmware_TEST3_WN64_99.9.9.EXE":{comp:"nic", name:"Broadcom Adv. Dual 25Gb Ethernet", fqdd:"NIC.Integrated.1-1-1", ver:"99.9.9", reboot:true, mb:20},
  "SAS-RAID_Firmware_TEST4_WN64_99.9.9-9999_A00.EXE":{comp:"perc", name:"PERC H755 Front", fqdd:"RAID.Integrated.1-1", ver:"99.9.9-9999", reboot:true, mb:15},
};
const FWV = () => SIM.fw || (SIM.fw={});
const fwFind = n => { const k=Object.keys(FW_PKG).find(x=>x.toLowerCase()===String(n||"").replace(/^.*[\\/]/,"").toLowerCase()); return k?[k,FW_PKG[k]]:null; };
const fwList = () => Object.keys(FW_PKG).map(f=>`  ${f}`);
const ts2 = () => { const d=new Date(), p=n=>String(n).padStart(2,"0"); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; };

/* ---- 업데이트 파일 받기: wget http://192.168.0.10/fw/<파일> ---- */
CMDS.wget=(orig=>function(a){
  const url=a.find(x=>/^https?:\/\//.test(x)); const m=url&&url.match(/^https?:\/\/192\.168\.0\.10\/fw\/?(.*)$/);
  if (!m) return orig(a);
  const hit=fwFind(m[1]);
  printLines([`--${ts2()}--  ${url}`,`Connecting to ${FW_SHARE}:80... connected.`,`HTTP request sent, awaiting response... ${hit?"200 OK":"404 Not Found"}`]);
  if (!hit){ ERRF=true; tprint(`${ts2()} ERROR 404: Not Found.`,"terr"); omHint("(연습) 사내 파일 서버(192.168.0.10/fw)에 있는 업데이트 파일:<br>"+fwList().map(esc).join("<br>")); return; }
  const [f,p]=hit, abs=normPath(f), bytes=p.mb*1048576;
  const err=ufsWrite(abs, `(연습용 자리표시 — 실제 Dell 업데이트 파일 아님)\n${f}\n대상: ${p.name} → ${p.ver}`); if (err){ ERRF=true; tprint(esc(err),"terr"); return; } ufsSave();
  printLines([`Length: ${bytes} (${p.mb}M) [application/octet-stream]`,`Saving to: ‘${f}’`,"",`${f.slice(0,22).padEnd(22)} 100%[===================>]  ${p.mb}.00M   112MB/s    in ${(p.mb/112).toFixed(1)}s`,"",`${ts2()} (112 MB/s) - ‘${f}’ saved [${bytes}/${bytes}]`]);
  note("Dell 업데이트 파일(DUP)을 서버로 받았습니다. 실제로는 dell.com/support 에서 모델에 맞는 파일을 받아 사내 파일 서버에 올려 두고 씁니다. 다음: racadm update -f "+esc(f));
})(CMDS.wget);

/* ---- racadm update ---- */
RAC.update=function(a){
  const opt=f=>{ const i=a.indexOf(f); return i>=0?a[i+1]:null; };
  if ((a[0]||"").toLowerCase()==="viewreport"){ tprint("(연습) 비교 보고서가 없습니다. 저장소(Catalog) 업데이트에 --verifycatalog 를 붙여 실행하면 생깁니다."); return; }
  const f=opt("-f"), loc=opt("-l");
  if (!f){ tprint("ERROR: 사용법 racadm update -f &lt;업데이트파일&gt; [-l &lt;공유 위치&gt;] [--reboot]","terr"); note("예) racadm update -f BIOS_TEST1_WN64_9.9.9.EXE   ·   racadm update -f firmimgFIT.d9 -l 192.168.0.10:/fw"); return; }
  if (opt("-t") || /catalog/i.test(f)){ ERRF=true; tprint("ERROR: (연습) 저장소(Catalog.xml) 업데이트는 흉내 내지 않습니다. 파일 하나(DUP) 업데이트만 연습합니다.","terr"); note("실무에서는 racadm update -f Catalog.xml -e downloads.dell.com/catalog -t HTTPS -a FALSE --verifycatalog 처럼 Dell 저장소와 비교해 한 번에 올리기도 합니다."); return; }
  const hit=fwFind(f);
  if (loc){ if (!new RegExp(`^(//|\\\\\\\\|https?://|ftp://)?${FW_SHARE.replace(/\./g,"\\.")}[:/]`).test(loc)){ ERRF=true; tprint(`ERROR: (연습) 공유 위치 ${esc(loc)} 에 연결할 수 없습니다.`,"terr"); omHint(`연습용 파일 서버는 ${FW_SHARE} 입니다. 예) -l ${FW_SHARE}:/fw (NFS) · -l //${FW_SHARE}/fw -u 사용자 -p 암호 (CIFS)`); return; }
    if (!hit){ ERRF=true; tprint(`ERROR: (연습) 공유 위치에 ${esc(f)} 파일이 없습니다.`,"terr"); omHint("(연습) 파일 서버에 있는 파일:<br>"+fwList().map(esc).join("<br>")); return; } }
  else { const abs=normPath(f); if (!(abs in UFS.f)){ ERRF=true; tprint(`ERROR: (연습) ${esc(f)} 파일을 찾을 수 없습니다.`,"terr"); omHint(`서버 OS 안의 racadm 은 이 서버에 있는 파일로 업데이트합니다. 먼저 받으세요 → wget http://${FW_SHARE}/fw/${hit?hit[0]:"BIOS_TEST1_WN64_9.9.9.EXE"}  (또는 -l 로 공유 위치 지정)`); return; }
    if (!hit){ ERRF=true; tprint(`ERROR: (연습) ${esc(f)} 는 Dell 업데이트 파일(.EXE · .d9 · .pm · .sc)이 아닙니다.`,"terr"); return; } }
  const [fname,p]=hit;
  if (SIM.jobs.some(j=>j.fw&&j.fw.comp===p.comp&&j.status!=="Completed"&&j.status!=="Failed")){ ERRF=true; tprint(`ERROR: (연습) ${esc(p.name)} 업데이트 작업이 이미 있습니다. racadm jobqueue view 로 확인하세요.`,"terr"); return; }
  const j={id:"JID_"+newJid(), kind:"fwdl", name:`Firmware Update: ${p.comp==="idrac"?"iDRAC":p.name}`, status:"Downloading", pct:0, msg:"(연습) 업데이트 파일을 iDRAC 으로 옮기는 중", t0:Date.now(), start:nowStr(), fw:{...p, file:fname}, changes:{}, autoReboot:a.includes("--reboot")};
  SIM.jobs.push(j); simSave();
  pre([`Firmware update job for ${fname} is initiated.`,"This firmware update job may take several minutes to complete depending on the component or firmware being","updated. To view the progress of the job, run the racadm jobqueue view command."]);
  note(p.reboot ? `${esc(p.name)} 는 서버를 재부팅해야 적용되는 장치입니다. 다운로드가 끝나면 Downloading → Scheduled 로 바뀌고, 재부팅할 때 적용됩니다.${j.autoReboot?" --reboot 를 붙여서 다운로드가 끝나면 자동으로 재부팅합니다.":""}`
                 : "iDRAC 펌웨어는 서버 재부팅 없이 적용됩니다(Downloading → Running → Completed). 적용이 끝나면 iDRAC 만 재시작돼 잠깐 접속이 끊깁니다(서버 OS 는 영향 없음).");
};
RHELP.update=["racadm update -f <파일> [-l <공유 위치> -u <사용자> -p <암호>] [--reboot]\nracadm update viewreport","펌웨어(BIOS·iDRAC·NIC·RAID) 업데이트. 작업은 jobqueue view 로 확인합니다.","wget http://192.168.0.10/fw/BIOS_TEST1_WN64_9.9.9.EXE\nracadm update -f BIOS_TEST1_WN64_9.9.9.EXE\nracadm update -f firmimgFIT.d9 -l 192.168.0.10:/fw"];

/* ---- 작업 진행: 다운로드 → (재부팅 필요) Scheduled / (iDRAC) Running → Completed ---- */
simTick=(orig=>function(){ const fin=orig(), t=Date.now(); let ch=false;
  SIM.jobs.forEach(j=>{
    if (j.kind==="fwdl" && j.status==="Downloading"){ j.pct=Math.min(99, Math.round((t-j.t0)/30)); if (t-j.t0<3000) return; ch=true;
      if (j.fw.reboot){ j.kind="bios"; j.status="Scheduled"; j.pct=0; j.msg="Task successfully scheduled."; if (j.autoReboot && !REBOOTING) setTimeout(()=>doReboot("job"),300); }
      else { j.status="Running"; j.pct=10; j.msg="(연습) iDRAC 펌웨어를 적용하는 중"; j.runAt=t; } }
    if (j.kind==="fwdl" && j.status==="Running"){ j.pct=Math.min(95, 10+Math.round((t-j.runAt)/60)); if (t-j.runAt<5000) return; ch=true;
      j.status="Completed"; j.pct=100; j.msg="RED001: Job completed successfully."; j.end=nowStr(); FWV()[j.fw.comp]=j.fw.ver;
      lcAdd("-","Updates","Informational",`(연습) ${j.fw.name} 펌웨어를 ${j.fw.ver} 로 업데이트했습니다.`); fin.push(j); }
  });
  if (ch) simSave(); return fin; })(simTick);
applyJobs=(orig=>function(){ const mine=SIM.jobs.filter(j=>j.kind==="bios"&&j.status!=="Completed"&&(j.fw||j.scp)); const r=orig();
  mine.forEach(j=>{ if (j.fw){ j.msg="RED001: Job completed successfully."; FWV()[j.fw.comp]=j.fw.ver; lcAdd("-","Updates","Informational",`(연습) ${j.fw.name} 펌웨어를 ${j.fw.ver} 로 업데이트했습니다.`); }
    if (j.scp){ j.status=j.scp.err?"Completed with Errors":"Completed"; j.msg=j.scp.err?`(연습) 일부 항목(${j.scp.err}개)을 적용하지 못했습니다. racadm lclog view 로 확인하세요.`:"SYS053: Successfully imported and applied Server Configuration Profile."; } });
  if (mine.length) simSave(); return r; })(applyJobs);
RAC.jobqueue=(orig=>function(a){ orig(a); if ((a[0]||"view").toLowerCase()!=="view") return;
  const fw=SIM.jobs.filter(j=>j.fw&&j.status!=="Completed");
  if (fw.some(j=>j.status==="Downloading")) note("Downloading = 업데이트 파일을 iDRAC 으로 옮기는 중입니다. 몇 초 뒤 다시 확인하세요.");
  else if (fw.some(j=>j.status==="Running")) note("iDRAC 펌웨어 적용 중입니다. 몇 초 뒤 다시 확인하세요.");
})(RAC.jobqueue);
RAC.getversion=(orig=>function(a){ const F=FWV(); if (!F.bios && !F.idrac) return orig(a);
  const sv=k=>(typeof TSR!=="undefined"&&TSR&&typeof sysv==="function")?sysv(k):null, idr=F.idrac||sv("LifecycleControllerVersion")||(SRV&&SRV.gen>=17?"1.xx.xx.xx":"7.xx.xx.xx");
  pre([` Bios Version                     = ${F.bios||sv("BIOSVersionString")||"x.x.x"}`,` iDRAC Version                    = ${idr}`,` Lifecycle Controller Version     = ${idr}`]);
  note("(연습) 업데이트한 장치는 연습용 버전 번호(9.9.9 등)로 바뀌어 보입니다. 업데이트 전후로 이 명령이나 racadm swinventory 로 확인합니다."); })(RAC.getversion);

/* ---- SCP 내보내기 · 가져오기 ---- */
const SCP_KEYS = [
  ["BIOS.Setup.1-1","BIOS.ProcSettings.LogicalProc","LogicalProc"],["BIOS.Setup.1-1","BIOS.ProcSettings.ProcVirtualization","ProcVirtualization"],
  ["BIOS.Setup.1-1","BIOS.SysProfileSettings.SysProfile","SysProfile"],["BIOS.Setup.1-1","BIOS.SysProfileSettings.ProcTurboMode","ProcTurboMode"],
  ["iDRAC.Embedded.1","iDRAC.NIC.1.Enable","NIC.1#Enable"],["iDRAC.Embedded.1","iDRAC.IPv4.1.DHCPEnable","IPv4.1#DHCPEnable"],
  ["iDRAC.Embedded.1","iDRAC.NTPConfigGroup.1.NTPEnable","NTPConfigGroup.1#NTPEnable"],["iDRAC.Embedded.1","iDRAC.NTPConfigGroup.1.NTP1","NTPConfigGroup.1#NTP1"],
  ["iDRAC.Embedded.1","iDRAC.Users.2.UserName","Users.2#UserName"],["iDRAC.Embedded.1","iDRAC.Users.2.Enable","Users.2#Enable"],
  ["iDRAC.Embedded.1","iDRAC.WebServer.1.Enable","WebServer.1#Enable"],["iDRAC.Embedded.1","iDRAC.SSH.1.Enable","SSH.1#Enable"],
  ["System.Embedded.1","System.ServerPwr.1.PSRedPolicy","ServerPwr.1#PSRedPolicy"],["System.Embedded.1","System.LCD.1.Configuration","LCD.1#Configuration"]];
function scpRows(comps){ return SCP_KEYS.filter(([c])=>!comps||comps.some(x=>c.toLowerCase().startsWith(x.toLowerCase().replace(/\.embedded.*$|\.setup.*$/,"")))).map(([c,k,n])=>{ const P=racParse(k); return P&&P.rec?[c,n,racVal(P)]:null; }).filter(Boolean); }
function scpText(type, comps){
  const rows=scpRows(comps), by={}; rows.forEach(([c,n,v])=>(by[c]=by[c]||[]).push([n,v]));
  const model="PowerEdge "+MODEL(), stamp=new Date().toString().slice(0,24);
  if (type==="json") return JSON.stringify({SystemConfiguration:{Model:model, ServiceTag:SVCTAG(), TimeStamp:stamp, Components:Object.entries(by).map(([c,as])=>({FQDD:c, Attributes:as.map(([n,v])=>({Name:n, Value:v}))}))}}, null, 2);
  const L=[`<SystemConfiguration Model="${model}" ServiceTag="${SVCTAG()}" TimeStamp="${stamp}">`,"<!-- (연습) 실제 SCP 는 항목이 수천 개입니다. 여기서는 자주 쓰는 항목만 넣었습니다 -->"];
  Object.entries(by).forEach(([c,as])=>{ L.push(`  <Component FQDD="${c}">`); as.forEach(([n,v])=>L.push(`    <Attribute Name="${n}">${v}</Attribute>`)); if (c.startsWith("iDRAC")) L.push(`    <!-- <Attribute Name="Users.2#Password">******</Attribute> -->`); L.push("  </Component>"); });
  L.push("</SystemConfiguration>"); return L.join("\n");
}
function scpParse(text){
  const t=String(text||"").trim(); const out=[];
  if (t.startsWith("{")){ let o; try{ o=JSON.parse(t); }catch(e){ return null; } const S=o&&o.SystemConfiguration; if (!S||!Array.isArray(S.Components)) return null;
    S.Components.forEach(c=>(c.Attributes||[]).forEach(x=>out.push({c:c.FQDD, n:x.Name, v:String(x.Value)}))); return out; }
  if (!/<SystemConfiguration[\s>]/.test(t) || !/<\/SystemConfiguration>\s*$/.test(t)) return null;
  const s=t.replace(/<!--[\s\S]*?-->/g,""); const rx=/<Component\s+FQDD="([^"]+)"\s*>([\s\S]*?)<\/Component>/g; let m;
  while((m=rx.exec(s))){ const ra=/<Attribute\s+Name="([^"]+)"\s*>([^<]*)<\/Attribute>/g; let x; while((x=ra.exec(m[2]))) out.push({c:m[1], n:x[1], v:x[2]}); }
  return out; }
function scpKey(c, n){
  if (/^BIOS\./i.test(c)){ const g=Object.keys(RACSCHEMA.BIOS).find(g=>RACSCHEMA.BIOS[g].some(r=>r[0]===n)); return g?`BIOS.${g}.${n}`:null; }
  const fq=/^iDRAC\./i.test(c)?"iDRAC":/^System\./i.test(c)?"System":null; if (!fq||!n.includes("#")) return null;
  return `${fq}.${n.replace("#",".")}`; }
function scpPlan(items, comps){
  const ch=[], errs=[]; let same=0;
  items.filter(x=>!comps||comps.some(c=>x.c.toLowerCase().startsWith(c.toLowerCase().replace(/\.embedded.*$|\.setup.*$/,"")))).forEach(x=>{
    const k=scpKey(x.c,x.n), P=k&&racParse(k);
    if (!P||!P.rec){ errs.push(`${x.c} ${x.n}: 이 서버에 없는 항목`); return; }
    if (P.rec[2]){ errs.push(`${x.n}: 읽기 전용`); return; }
    if (P.rec[1]==="E" && P.rec[3] && !P.rec[3].includes(x.v)){ errs.push(`${x.n}=${x.v}: 쓸 수 없는 값 (${P.rec[3].join(" | ")})`); return; }
    if (racVal(P)===x.v){ same++; return; }
    ch.push({k:simKey(P), v:x.v, n:x.n, bios:P.fq==="BIOS"}); });
  return {ch, errs, same}; }
function scpWhere(a){ const opt=f=>{ const i=a.indexOf(f); return i>=0?a[i+1]:null; }; return {f:opt("-f"), t:(opt("-t")||"").toLowerCase(), l:opt("-l"), c:opt("-c"), b:(opt("-b")||"").toLowerCase()}; }
const SHARE = () => SIM.share || (SIM.share={});

RAC.get=(orig=>function(a){
  if (!(a.includes("-t")||a.includes("-f"))) return orig(a);
  const w=scpWhere(a);
  if (!w.f){ ERRF=true; tprint("ERROR: 저장할 파일 이름(-f)을 적어 주세요. 예) racadm get -t xml -f scp.xml","terr"); return; }
  if (!/^(xml|json)$/.test(w.t)){ ERRF=true; tprint("ERROR: (연습) -t xml 또는 -t json 으로 내보내세요. (-t 가 없으면 옛 INI 형식인데, 여기서는 연습하지 않습니다)","terr"); return; }
  if (a.includes("--clone")&&a.includes("--replace")){ ERRF=true; tprint("ERROR: --clone 과 --replace 는 같이 쓸 수 없습니다.","terr"); return; }
  const comps=w.c?w.c.split(","):null, txt=scpText(w.t, comps);
  if (w.l){ if (!w.l.includes(FW_SHARE)){ ERRF=true; tprint(`ERROR: (연습) 공유 위치 ${esc(w.l)} 에 연결할 수 없습니다. 연습용 파일 서버는 ${FW_SHARE} 입니다.`,"terr"); return; } SHARE()[w.f]=txt; }
  else { const err=ufsWrite(normPath(w.f), txt); if (err){ ERRF=true; tprint(esc(err),"terr"); return; } ufsSave(); }
  const j={id:"JID_"+newJid(), kind:"export", name:"Export: Server Configuration Profile", status:"Completed", pct:100, msg:"SYS043: Successfully exported Server Configuration Profile", start:nowStr(), end:nowStr()}; SIM.jobs.push(j); simSave();
  pre([`RAC976: Export configuration ${w.t.toUpperCase()} file operation initiated.`,`Use the "racadm jobqueue view -i ${j.id}" command to view the status of the operation.`]);
  note(`SCP(서버 설정 파일)를 ${w.l?`공유 폴더(${esc(w.l)})`:"이 서버의 "+esc(w.f)}에 저장했습니다. BIOS·iDRAC·전원 설정이 한 파일에 들어 있어 백업이나 다른 서버 복제에 씁니다.${w.l?"":" cat "+esc(w.f)+" 로 내용을 보세요."}${a.includes("--clone")?" (--clone: 서비스태그 같은 서버 고유 정보는 빼고 내보냄)":""}`);
})(RAC.get);

RAC.set=(orig=>function(a){
  if (!a.includes("-f")) return orig(a);
  const w=scpWhere(a), prev=a.includes("--preview");
  if (!/^(xml|json)$/.test(w.t)){ ERRF=true; tprint("ERROR: (연습) -t xml 또는 -t json 을 붙여 주세요. 예) racadm set -t xml -f scp.xml","terr"); return; }
  if (prev && (a.includes("-b")||a.includes("-w"))){ ERRF=true; tprint("ERROR: --preview 에는 -b · -w 를 같이 쓸 수 없습니다.","terr"); return; }
  if (w.b && !/^(graceful|forced|noreboot)$/.test(w.b)){ ERRF=true; tprint("ERROR: -b 값은 Graceful · Forced · NoReboot 중 하나입니다.","terr"); return; }
  const text = w.l ? (w.l.includes(FW_SHARE) ? SHARE()[w.f] : undefined) : UFS.f[normPath(w.f)];
  if (text===undefined){ ERRF=true; tprint(`ERROR: (연습) ${esc(w.f)} 파일을 찾을 수 없습니다.`,"terr"); omHint("먼저 내보내세요 → racadm get -t xml -f scp.xml"); return; }
  if (SIM.jobs.some(j=>(j.kind==="bios"||j.kind==="fwdl")&&j.status!=="Completed") || Object.keys(SIM.pend).length){ ERRF=true; tprint("ERROR: (연습) 이미 예약된 작업이나 대기(Pending) 값이 있어 SCP 를 적용할 수 없습니다.","terr"); omHint("racadm jobqueue view 로 확인하고, 필요 없으면 racadm jobqueue delete -i &lt;JID&gt; · racadm clearpending BIOS.Setup.1-1"); return; }
  const items=scpParse(text), id="JID_"+newJid();
  if (prev){ const P=items&&scpPlan(items, w.c?w.c.split(","):null);
    const j={id, kind:"export", name:"Preview Configuration", status:items?"Completed":"Failed", pct:100, start:nowStr(), end:nowStr(),
      msg: !items ? "SYS079: The Preview operation indicates the input file for Server Configuration Profile is not compliant with the configuration profile schema." : `(연습) 미리보기 완료 — 바뀔 항목 ${P.ch.length}개(BIOS ${P.ch.filter(x=>x.bios).length}개는 재부팅 필요), 같은 값 ${P.same}개, 오류 ${P.errs.length}개`};
    SIM.jobs.push(j); simSave(); pre(["RAC1114 : Configuration XML preview operation job is initiated.",`Use the "racadm jobqueue view -i ${id}" command to view the status of the operation.`]);
    note(items ? `실제로 바꾸지 않고 파일만 검사했습니다(재부팅 없음). 바뀔 항목: ${P.ch.map(x=>esc(x.n)+"="+esc(x.v)).join(", ")||"없음"}${P.errs.length?" · 오류: "+P.errs.map(esc).join(" · "):""}` : "파일 형식이 SCP 규칙에 맞지 않습니다(태그가 깨졌거나 잘렸을 수 있음). cat 으로 파일을 확인하세요.");
    return; }
  pre([`RAC977: Import configuration ${w.t.toUpperCase()} file operation initiated.`,`Use the "racadm jobqueue view -i ${id}" command to view the status of the operation.`]);
  if (!items){ SIM.jobs.push({id, kind:"export", name:"Configure: Import Server Configuration Profile", status:"Failed", pct:100, msg:"(연습) SCP 파일 형식이 올바르지 않아 가져오지 못했습니다.", start:nowStr(), end:nowStr()}); simSave(); note("먼저 --preview 로 검사하는 습관을 들이세요."); return; }
  const P=scpPlan(items, w.c?w.c.split(","):null), now=P.ch.filter(x=>!x.bios), bios=P.ch.filter(x=>x.bios);
  now.forEach(x=>{ SIM.set[x.k]=x.v; });
  if (P.errs.length) lcAdd("-","Configuration","Warning",`(연습) SCP 가져오기 중 적용하지 못한 항목: ${P.errs.join(" · ")}`);
  if (!bios.length){ const st=!P.ch.length?(P.errs.length?"Failed":"No Change"):(P.errs.length?"Completed with Errors":"Completed");
    SIM.jobs.push({id, kind:"export", name:"Configure: Import Server Configuration Profile", status:st, pct:100, start:nowStr(), end:nowStr(),
      msg: st==="Completed"?"SYS053: Successfully imported and applied Server Configuration Profile.":st==="No Change"?"(연습) 현재 설정과 같아서 바꾼 것이 없습니다.":`(연습) 일부 항목을 적용하지 못했습니다: ${P.errs.join(" · ")}`});
    simSave(); note(!P.ch.length ? `파일 값이 지금 설정과 같아 바꾼 것이 없습니다(No Change).${P.errs.length?" 적용 못 한 항목: "+P.errs.map(esc).join(" · "):""}` : `iDRAC·System 값 ${now.length}개는 재부팅 없이 바로 적용됩니다.${P.errs.length?" 적용 못 한 항목: "+P.errs.map(esc).join(" · "):""}`); return; }
  const j={id, kind:"bios", name:"Configure: Import Server Configuration Profile", status:"Scheduled", pct:0, msg:"Task successfully scheduled.", changes:Object.fromEntries(bios.map(x=>[x.k,x.v])), scp:{err:P.errs.length}, runAt:null};
  SIM.jobs.push(j); simSave();
  if (w.b==="noreboot") note(`BIOS 값 ${bios.length}개(${bios.map(x=>esc(x.n)).join(", ")})는 재부팅해야 적용됩니다. -b NoReboot 라서 다음 재부팅까지 기다립니다(Scheduled).${now.length?` iDRAC·System 값 ${now.length}개는 이미 적용됐습니다.`:""}`);
  else { note(`BIOS 값이 있어 서버를 ${w.b==="forced"?"강제로":"정상 종료 후"} 재부팅해 적용합니다(-b 를 안 쓰면 Graceful).`); setTimeout(()=>doReboot("job"), 900); }
})(RAC.set);
Object.assign(RHELP,{
  get:[RHELP.get[0]+"\nracadm get -t xml|json -f <파일> [-l <공유>] [-c <FQDD>] [--clone|--replace]", RHELP.get[1]+" -t xml -f 는 서버 설정 전체를 SCP 파일로 내보냅니다.", RHELP.get[2]+"\nracadm get -t xml -f scp.xml"],
  set:[RHELP.set[0]+"\nracadm set -t xml|json -f <파일> [-b Graceful|Forced|NoReboot] [--preview]", RHELP.set[1]+" -f 는 SCP 파일을 가져와 한 번에 적용합니다.", RHELP.set[2]+"\nracadm set -t xml -f scp.xml --preview\nracadm set -t xml -f scp.xml -b NoReboot"]});

/* ---- sed (s/찾기/바꾸기/ 만) ---- */
CMDS.sed=function(a){
  const inplace=a.includes("-i"), rest=a.filter(x=>x!=="-i"&&x!=="-e"), expr=rest[0], file=rest[1];
  const m=expr&&expr.match(/^s(.)(.*?)\1(.*?)\1(g?)$/);
  if (!m){ ERRF=true; tprint("sed: (연습) s/찾을말/바꿀말/[g] 형식만 지원합니다. 예) sed -i 's/Enabled/Disabled/' 파일","terr"); return; }
  if (!file){ ERRF=true; tprint("sed: (연습) 파일 이름을 적어 주세요","terr"); return; }
  const abs=normPath(file), node=walkAbs(abs); if (!node||!node.file){ ERRF=true; tprint(`sed: can't read ${esc(file)}: No such file or directory`,"terr"); return; }
  let rx; try{ rx=new RegExp(m[2].replace(/\\\//g,"/"), m[4]); }catch(e){ ERRF=true; tprint("sed: -e expression #1: 잘못된 패턴","terr"); return; }
  const src=String(textOf(node)), out=src.split("\n").map(l=>l.replace(rx, m[3].replace(/\\\//g,"/"))).join("\n");
  if (!inplace){ printLines(out.split("\n")); return; }
  const err=ufsWrite(abs, out); if (err){ ERRF=true; tprint(`sed: ${esc(err)}`,"terr"); return; } ufsSave();
  if (src===out) note("바뀐 줄이 없습니다. 찾을 말이 파일과 정확히 같은지 확인하세요(대소문자 구분)."); else note("-i 는 파일을 바로 고칩니다. 확인: grep 또는 cat");
};
if (typeof MAN==="object") Object.assign(MAN,{ sed:["sed [-i] 's/찾을말/바꿀말/[g]' 파일","파일 안의 글자를 바꿉니다. -i 를 붙이면 파일 자체를 고칩니다(연습: s 명령만).","sed -i 's/>Enabled</>Disabled</' scp.xml"],
  scp:["SCP = Server Configuration Profile","서버 설정(BIOS·iDRAC·RAID·NIC) 전체를 XML/JSON 파일 하나로 내보내고 가져오는 기능. 백업, 같은 모델 여러 대 똑같이 맞추기(복제)에 씁니다.","racadm get -t xml -f scp.xml\nracadm set -t xml -f scp.xml --preview\nracadm set -t xml -f scp.xml -b NoReboot"] });

/* ---- 레슨 19 · 20 ---- */
const LP_NOW = () => racGet("BIOS.ProcSettings.LogicalProc")||"Enabled";
const LP_TO  = () => SIM.lpTo || (SIM.lpTo = LP_NOW()==="Enabled"?"Disabled":"Enabled");
const fwJob = c => SIM.jobs.filter(j=>j.fw&&j.fw.comp===c).slice(-1)[0];
LESSONS.push(
 {t:"펌웨어 업데이트 — 파일 받기 → racadm update → 재부팅", intro:"BIOS 는 재부팅해야 적용되고, iDRAC 은 재부팅 없이 적용됩니다. 업데이트 파일 이름·버전은 연습용(TEST · 9.9.9)입니다.", s:[
  {g:"지금 펌웨어 버전부터 적어 두세요", c:"racadm getversion", ok:x=>rac(x,"getversion"), tip:"업데이트 전 버전을 기록해 두어야 문제가 생겼을 때 되돌릴 버전을 압니다."},
  {g:"사내 파일 서버에서 BIOS 업데이트 파일을 받으세요", c:"wget http://192.168.0.10/fw/BIOS_TEST1_WN64_9.9.9.EXE", ok:x=>isCmd(x,"wget")&&x.ok, tip:"Dell 업데이트 파일(DUP)은 .EXE 이름이어도 iDRAC 이 리눅스에서도 그대로 씁니다."},
  {g:"BIOS 업데이트 작업을 거세요", c:"racadm update -f BIOS_TEST1_WN64_9.9.9.EXE", ok:x=>!!fwJob("bios"), tip:"'Firmware update job … is initiated' 가 나오면 작업이 만들어진 것입니다."},
  {g:"작업이 Scheduled(재부팅 대기)가 될 때까지 확인하세요", c:"racadm jobqueue view", ok:x=>rac(x,"jobqueue")&&fwJob("bios")&&fwJob("bios").status==="Scheduled", tip:"Downloading → Scheduled. BIOS 는 재부팅해야 적용되는 장치입니다."},
  {g:"재부팅해서 업데이트를 적용하세요", c:"racadm serveraction powercycle", ok:x=>fwJob("bios")&&(REBOOTING||fwJob("bios").status==="Completed"), tip:"재부팅 화면에 Applying Firmware Update 가 보입니다. 실제 서버는 BIOS 업데이트에 5~15분 걸리고 중간에 전원을 끄면 안 됩니다."},
  {g:"바뀐 버전을 확인하세요", c:"racadm getversion", ok:x=>rac(x,"getversion")&&FWV().bios, tip:"Bios Version 이 9.9.9 로 바뀌었습니다."},
  {g:"이번엔 iDRAC 펌웨어를 NFS 공유 위치에서 바로 올리세요", c:"racadm update -f firmimgFIT.d9 -l 192.168.0.10:/fw", ok:x=>!!fwJob("idrac"), tip:"-l 로 공유 위치를 주면 파일을 서버에 받지 않아도 됩니다. CIFS 는 -l //IP/공유 -u 사용자 -p 암호."},
  {g:"iDRAC 작업이 재부팅 없이 Completed 될 때까지 확인하세요", c:"racadm jobqueue view", ok:x=>rac(x,"jobqueue")&&fwJob("idrac")&&fwJob("idrac").status==="Completed", tip:"수료! iDRAC 은 Downloading → Running → Completed 로 끝나고 iDRAC 만 재시작됩니다. 실무 순서: iDRAC → BIOS → RAID·NIC 순으로 올리는 것이 Dell 권장입니다."},
 ]},
 {t:"SCP — 서버 설정을 파일로 내보내고 가져오기", intro:"SCP(Server Configuration Profile)는 BIOS·iDRAC 설정을 파일 하나로 다룹니다. 백업하고, 고치고, 미리 검사하고, 적용합니다.", s:[
  {g:"서버 설정을 XML 파일로 내보내세요", c:"racadm get -t xml -f scp.xml", ok:x=>"/scp.xml" in UFS.f || Object.keys(UFS.f).some(f=>/\/scp\.xml$/.test(f)), tip:"RAC976 = 내보내기 시작. 실제 서버에서는 수천 줄짜리 파일이 생깁니다."},
  {g:"내보내기 작업 결과를 보세요", c:"racadm jobqueue view", ok:x=>rac(x,"jobqueue")&&SIM.jobs.some(j=>/^Export: Server/.test(j.name)), tip:"SYS043: Successfully exported Server Configuration Profile 이면 성공입니다."},
  {g:"파일에서 LogicalProc(하이퍼스레딩) 줄만 찾아보세요", c:"grep LogicalProc scp.xml", ok:x=>isCmd(x,"grep")&&/LogicalProc/.test(x.out), tip:"<Component FQDD=\"BIOS.Setup.1-1\"> 안에 <Attribute Name=\"LogicalProc\">값</Attribute> 형식으로 들어 있습니다."},
  {g:"파일의 LogicalProc 값을 반대로 바꾸세요", c:()=>`sed -i 's/"LogicalProc">${LP_NOW()}/"LogicalProc">${LP_TO()}/' scp.xml`, ok:x=>Object.entries(UFS.f).some(([f,t])=>/scp\.xml$/.test(f)&&t.includes(`"LogicalProc">${LP_TO()}<`)), tip:"실무에서는 vi 로 고치거나, 기준 서버에서 내보낸 파일을 그대로 다른 서버에 넣습니다."},
  {g:"적용하기 전에 미리보기로 검사하세요", c:"racadm set -t xml -f scp.xml --preview", ok:x=>SIM.jobs.some(j=>j.name==="Preview Configuration"&&j.status==="Completed"), tip:"RAC1114 = 미리보기 시작. 서버를 재부팅하지 않고 파일 형식과 바뀔 항목만 검사합니다."},
  {g:"재부팅은 나중에 하도록 가져오기를 예약하세요", c:"racadm set -t xml -f scp.xml -b NoReboot", ok:x=>SIM.jobs.some(j=>j.scp), tip:"RAC977 = 가져오기 시작. BIOS 값이 있어서 재부팅 때 적용되도록 Scheduled 로 기다립니다."},
  {g:"재부팅해서 적용하세요", c:"reboot", ok:x=>SIM.jobs.some(j=>j.scp)&&(REBOOTING||SIM.jobs.some(j=>j.scp&&/^Completed/.test(j.status))), tip:"재부팅 중 'Applying Configure: Import Server Configuration Profile' 이 보입니다."},
  {g:"가져오기 결과를 확인하세요", c:"racadm jobqueue view", ok:x=>rac(x,"jobqueue")&&SIM.jobs.some(j=>j.scp&&/SYS053/.test(j.msg)), tip:"SYS053: Successfully imported and applied Server Configuration Profile 이면 성공입니다."},
  {g:"BIOS 값이 정말 바뀌었는지 보세요", c:"racadm get BIOS.ProcSettings.LogicalProc", ok:x=>rac(x,"get")&&/LogicalProc/i.test(x.raw)&&LP_NOW()===LP_TO(), tip:"수료! 같은 모델 서버 여러 대를 똑같이 맞출 때 이 순서(내보내기 → 수정 → 미리보기 → 가져오기)를 씁니다. 다른 서버에 넣을 때는 --clone 으로 내보내면 서비스태그 같은 고유 정보가 빠집니다."},
 ]});
