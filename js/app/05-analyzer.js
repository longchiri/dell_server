/* ===== 해석기 ===== */
const ITEMS = [];
SECTIONS.forEach(s=>(s.items||[]).forEach(it=>{ if(it.k) ITEMS.push(it); }));
const SEC_OF = {}; SECTIONS.forEach(s=>(s.items||[]).forEach(it=>SEC_OF[it.n]=s.t));
function keyMatch(ctx, rawKey){
  const k = rawKey.toLowerCase();
  const norm = k.replace(/\.\d+#/,".1#");
  const tail = k.split(/[#.]/).pop();
  for (const it of ITEMS){
    if (it.ctx && (ctx ? !it.ctx.test(ctx) : it.ctxStrict)) continue;
    for (const cand of it.k.split(",")){
      const c = cand.trim().toLowerCase(); if(!c) continue;
      if (c.includes("#")) { if (k.endsWith(c) || norm.endsWith(c)) return it; }
      else if (tail===c) return it;
    }
  }
  return null;
}
function valueMatch(it, val){
  const v = String(val).trim().toLowerCase().replace(/\s+/g," ");
  const cands=[v]; const pm=v.match(/^([^()]+)\(([^)]*)\)$/); if(pm) cands.push(pm[1].trim(), pm[2].replace(/\s+/g,""));
  for (const o of it.o){
    const raws = (o[2]||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
    if (cands.some(c=>raws.includes(c) || o[0].toLowerCase()===c)) return o;
  }
  if (v==="" ) { const empty = it.o.find(o=>o[2]===""); if (empty) return empty; }
  for (const o of it.o) if ((o[2]||"")==="*") return o;
  return null;
}
function parse(text){
  if (/<INSTANCE\s+CLASSNAME=/.test(text)) return cimInstances(text).map(toAttr).map(a=>({ctx:a.ctx,k:a.key,v:a.v}));
  const out=[], seen=new Set();
  const push=(ctx,k,v)=>{ k=(k||"").trim(); if(!k) return; const id=ctx+"|"+k; if(seen.has(id)) return; seen.add(id); out.push({ctx,k,v:String(v==null?"":v).trim()}); };
  let m, stack=[];
  const rx=/<Component\s+FQDD="([^"]+)"[^>]*>|<\/Component>|<Attribute\s+Name="([^"]+)"\s*>([^<]*)<\/Attribute>/g;
  while((m=rx.exec(text))){ if(m[1]) stack.push(m[1]); else if(m[0].startsWith("</")) stack.pop(); else push(stack[stack.length-1]||"",m[2],m[3]); }
  if (!/<Attribute/.test(text)){
    const rj=/"([A-Za-z0-9_.#]+)"\s*:\s*("([^"]*)"|-?\d+(?:\.\d+)?|true|false)/g;
    while((m=rj.exec(text))) push("",m[1],m[3]!==undefined?m[3]:m[2]);
  }
  let ctx="";
  text.split(/\r?\n/).forEach(line=>{
    const km=line.match(/^\s*\[Key=([^\]]+)\]/); if(km){ ctx=km[1].split("#")[0]; return; }
    const l=line.replace(/^\s*#?\s*/,"");
    const mm=l.match(/^([A-Za-z0-9_.#]+)\s*=\s*(.*)$/);
    if(mm) push(ctx,mm[1],mm[2]);
  });
  return out;
}
function category(ctx,k){
  const c=ctx||"";
  if(/^BIOS/i.test(c)) return "BIOS";
  if(/^iDRAC/i.test(c)) return /^Users\./i.test(k)?"iDRAC 계정":"iDRAC";
  if(/^LifecycleController/i.test(c)) return "Lifecycle Controller";
  if(/^System/i.test(c)) return "시스템 (전원·냉각·LCD)";
  if(/^Disk\.Virtual/i.test(c)) return "가상 디스크 (RAID 볼륨)";
  if(/^(Disk\.Bay|Disk\.Direct|Enclosure|Disk\.)/i.test(c)) return "물리 디스크·인클로저";
  if(/^(RAID|AHCI|NonRAID|BOSS|PCIeSSD)/i.test(c)) return "스토리지 컨트롤러";
  if(/^(NIC|InfiniBand)/i.test(c)) return "네트워크 카드";
  if(/^FC/i.test(c)) return "FC 카드";
  if(/^EventFilters/i.test(c)) return "알림 필터";
  if(/^Users\./i.test(k)) return "iDRAC 계정";
  if(/^(NIC|IPv4|IPv6|WebServer|SSH|SNMP|Telnet|IPMI|Redfish|VirtualConsole|VirtualMedia|NTP|Time|SysLog|EmailAlert|SNMPAlert|IPBlocking|Racadm|VNC)/i.test(k)) return "iDRAC";
  if(/^(ServerPwr|ThermalSettings|LCD|ServerOS)/i.test(k)) return "시스템 (전원·냉각·LCD)";
  return "기타";
}
function analyze(){ analyzePairs(parse(document.getElementById("cfg").value)); }
function verdictChip(g, nb){
  if(!nb) return `<span class="chip ${GRADE[g||""][0]}">${GRADE[g||""][1]}</span>`;
  return g==="r"?'<span class="chip c-r">위험 — 바로 선배에게 공유하세요</span>':g==="a"?'<span class="chip c-a">검토 — 의도한 값인지 확인이 필요해요</span>':g==="g"?'<span class="chip c-g">양호 — 일반적으로 권장되는 값이에요</span>':'<span class="chip c-b">참고 — 용도에 따라 달라지는 값이에요</span>';
}
function renderResult(r){
  const nb = document.body.classList.contains("newbie");
  const box = document.getElementById("result");
  if (!r.pairs.length){ box.innerHTML = `<p class="notice">읽을 수 있는 "이름=값" 항목을 찾지 못했습니다. SCP XML, racadm get 출력, Redfish JSON 중 하나를 붙여넣어 주세요.</p>`; return; }
  const red=r.hits.filter(h=>h.o&&h.o[3]==="r").length, amb=r.hits.filter(h=>h.o&&h.o[3]==="a").length;
  let h = `<div class="sum"><div>읽은 항목 <b>${r.pairs.length}</b></div><div>해설 가능 <b>${r.hits.length}</b></div><div><span class="chip c-r">위험</span> <b>${red}</b></div><div><span class="chip c-a">검토</span> <b>${amb}</b></div><div>미등록 <b>${r.unknown.length}</b></div>
    <div><button class="btn primary" data-go="f2-main">설정 화면에서 보기</button></div></div>`;
  const order={r:0,a:1,g:2,"":3};
  const hs=[...r.hits].sort((a,b)=>order[a.o?a.o[3]||"":""]-order[b.o?b.o[3]||"":""]);
  const loc = x=>{ const sc=screenOf(x.it.n)[0]; return sc?`<a class="golink" data-go="${sc.id}" data-sel="${he(x.it.n)}">${pathText(sc)}</a>`:""; };
  if (!nb){
    h += `<table><tr><th>항목</th><th>현재 값</th><th>의미</th><th>권장</th><th>판정</th></tr>`;
    hs.forEach(x=>{ h+=`<tr><td class="name">${x.it.n}<span class="key">${he(x.ctx?x.ctx+" · ":"")}${he(x.k)}</span><span class="key">${loc(x)}</span></td><td><code>${he(x.v)||"(빈 값)"}</code></td><td>${x.o?x.o[1]:"등록된 선택지 아님"}</td><td>${x.it.r}</td><td>${verdictChip(x.o?x.o[3]:"",false)}</td></tr>`; });
    h += `</table>`;
  } else {
    h += `<div class="cards" style="display:grid">`;
    hs.forEach(x=>{
      h += `<div class="card"><h3>${x.it.n} = <code>${he(x.v)||"(빈 값)"}</code></h3><div class="key">${he(x.ctx?x.ctx+" · ":"")}${he(x.k)} · ${SEC_OF[x.it.n]||""}</div>
      <div class="row">${verdictChip(x.o?x.o[3]:"",true)}</div>
      <div class="row"><span class="lbl what">이게 뭐예요?</span><div>${x.it.e}</div></div>
      <div class="row"><span class="lbl">지금 값의 뜻</span><div>${x.o?`<b>${x.o[0]}</b> — ${x.o[1]}`:"이 문서에 등록된 선택지와 이름이 달라 자동 해설이 어렵습니다. 본문의 선택지 설명을 참고해 주세요."}</div></div>
      <div class="row"><span class="lbl pick">권장</span><div>${x.it.p}</div></div>
      ${x.it.w?`<div class="row"><span class="lbl warn">잘못 건드리면</span><div class="warnbox">${x.it.w}</div></div>`:""}
      ${loc(x)?`<div class="row muted">설정 위치: ${loc(x)}</div>`:""}</div>`; });
    h += `</div>`;
  }
  if (r.unknown.length){
    const cats={}; r.unknown.forEach(u=>cats[u.cat]=(cats[u.cat]||0)+1);
    h += `<details style="margin-top:14px"><summary>이 문서에 아직 해설이 없는 항목 ${r.unknown.length}개 보기 (${Object.entries(cats).map(([c,n])=>`${c} ${n}`).join(", ")})</summary>
    ${nb?`<p class="muted">아직 해설이 없는 항목입니다. '분류'를 보고 관련 장을 참고하거나, 값의 뜻이 궁금하면 선배에게 속성 이름을 그대로 물어보세요. 앞에 #이 붙은(읽기 전용) 값이 많아도 정상입니다.</p>`:""}
    <table><tr><th>분류</th><th>위치(FQDD)</th><th>속성</th><th>값</th></tr>${r.unknown.slice(0,800).map(u=>`<tr><td>${u.cat}</td><td><code>${he(u.ctx)}</code></td><td><code>${he(u.k)}</code></td><td>${he(u.v)}</td></tr>`).join("")}</table></details>`;
  }
  box.innerHTML = h;
}
document.getElementById("run").onclick = analyze;
document.getElementById("clear").onclick = ()=>{ document.getElementById("cfg").value=""; document.getElementById("result").innerHTML=""; lastResult=null; VALS={}; buildNav(); };
document.getElementById("sample").onclick = ()=>{
  document.getElementById("cfg").value = `<SystemConfiguration Model="PowerEdge R750" ServiceTag="SAMPLE1">
<Component FQDD="iDRAC.Embedded.1">
  <Attribute Name="NIC.1#Enable">Enabled</Attribute>
  <Attribute Name="NIC.1#Selection">LOM1</Attribute>
  <Attribute Name="IPv4.1#DHCPEnable">Enabled</Attribute>
  <Attribute Name="IPv4Static.1#Address">10.0.10.21</Attribute>
  <Attribute Name="WebServer.1#TLSProtocol">TLS 1.1 and Higher</Attribute>
  <Attribute Name="WebServer.1#Timeout">1800</Attribute>
  <Attribute Name="Telnet.1#Enable">Enabled</Attribute>
  <Attribute Name="IPMILan.1#Enable">Enabled</Attribute>
  <Attribute Name="SNMP.1#AgentEnable">Enabled</Attribute>
  <Attribute Name="SNMP.1#AgentCommunity">public</Attribute>
  <Attribute Name="NTPConfigGroup.1#NTPEnable">Disabled</Attribute>
  <Attribute Name="IPBlocking.1#BlockEnable">Enabled</Attribute>
  <Attribute Name="VirtualConsole.1#PluginType">HTML5</Attribute>
  <Attribute Name="Users.2#UserName">root</Attribute>
  <Attribute Name="Users.2#Privilege">511</Attribute>
  <Attribute Name="Users.3#UserName">monitor</Attribute>
  <Attribute Name="Users.3#Privilege">1</Attribute>
  <Attribute Name="ServerPwr.1#PSRedPolicy">A/B Grid Redundant</Attribute>
  <Attribute Name="ThermalSettings.1#ThermalProfile">Default Thermal Profile Settings</Attribute>
  <Attribute Name="SupportAssist.1#DefaultProtocol">HTTPS</Attribute>
</Component>
<Component FQDD="RAID.Integrated.1-1">
  <Attribute Name="RAIDrebuildRate">30</Attribute>
  <Attribute Name="RAIDprMode">Automatic</Attribute>
  <Attribute Name="RAIDcopybackMode">On</Attribute>
  <Attribute Name="RAIDresetConfig">False</Attribute>
  <Attribute Name="RAIDforeignConfig">Ignore</Attribute>
  <Component FQDD="Disk.Virtual.0:RAID.Integrated.1-1">
    <Attribute Name="RAIDTypes">RAID 5</Attribute>
    <Attribute Name="StripeSize">512</Attribute>
    <Attribute Name="RAIDdefaultWritePolicy">WriteBack</Attribute>
    <Attribute Name="RAIDdefaultReadPolicy">ReadAhead</Attribute>
    <Attribute Name="DiskCachePolicy">Enabled</Attribute>
    <Attribute Name="Name">DATA</Attribute>
  </Component>
  <Component FQDD="Disk.Bay.0:Enclosure.Internal.0-1:RAID.Integrated.1-1">
    <Attribute Name="RAIDHotSpareStatus">No</Attribute>
    <Attribute Name="RAIDPDState">Online</Attribute>
  </Component>
  <Component FQDD="Disk.Bay.5:Enclosure.Internal.0-1:RAID.Integrated.1-1">
    <Attribute Name="RAIDHotSpareStatus">No</Attribute>
    <Attribute Name="RAIDPDState">Failed</Attribute>
  </Component>
</Component>
<Component FQDD="NIC.Integrated.1-1-1">
  <Attribute Name="LegacyBootProto">PXE</Attribute>
  <Attribute Name="LnkSpeed">AutoNeg</Attribute>
</Component>
<Component FQDD="NIC.Integrated.1-2-1">
  <Attribute Name="LegacyBootProto">NONE</Attribute>
  <Attribute Name="LnkSpeed">AutoNeg</Attribute>
</Component>
<Component FQDD="BIOS.Setup.1-1">
  <Attribute Name="SysProfile">PerfOptimized</Attribute>
  <Attribute Name="ProcCStates">Disabled</Attribute>
  <Attribute Name="ProcTurboMode">Enabled</Attribute>
  <Attribute Name="LogicalProc">Enabled</Attribute>
  <Attribute Name="ProcVirtualization">Enabled</Attribute>
  <Attribute Name="ProcHwPrefetcher">Enabled</Attribute>
  <Attribute Name="MemOpMode">OptimizerMode</Attribute>
  <Attribute Name="NodeInterleave">Disabled</Attribute>
  <Attribute Name="MemPatrolScrub">Standard</Attribute>
  <Attribute Name="BootMode">Uefi</Attribute>
  <Attribute Name="GenericUsbBoot">Enabled</Attribute>
  <Attribute Name="AcPwrRcvry">Off</Attribute>
  <Attribute Name="SecureBoot">Disabled</Attribute>
  <Attribute Name="MemTest">Enabled</Attribute>
  <Attribute Name="ErrPrompt">Enabled</Attribute>
  <Attribute Name="MmioAbove4Gb">Enabled</Attribute>
  <Attribute Name="NumLock">On</Attribute>
</Component>
</SystemConfiguration>`;
  analyze();
};
