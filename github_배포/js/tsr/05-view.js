/* ===================== TSR 보기 렌더링 ===================== */
const ST = {"0":["c-b","알 수 없음"],"1":["c-g","정상"],"2":["c-a","저하(경고)"],"3":["c-r","오류"]};
const stChip = v => v==null?"":`<span class="chip ${(ST[v]||ST["0"])[0]}">${(ST[v]||["","값 "+he(v)])[1]}</span>`;
const SEV = {Critical:["c-r","치명"],Warning:["c-a","경고"],Informational:["c-b","정보"],Ok:["c-g","정상"],Info:["c-b","정보"]};
const sevChip = s => `<span class="chip ${(SEV[s]||["c-b",s])[0]}">${(SEV[s]||["",he(s)])[1]}</span>`;
const CAT_KO = {"Audit":"작업·접속 기록","Configuration":"설정 변경","System Health":"하드웨어 상태","Updates":"업데이트","Storage":"스토리지","Worknotes":"작업 메모"};
const PFX_KO = {PDR:"물리 디스크",VDR:"가상 디스크",CTL:"스토리지 컨트롤러",BAT:"RAID 배터리",ENC:"디스크 인클로저",MEM:"메모리",CPU:"프로세서",PSU:"전원 공급 장치",PWR:"전력",FAN:"팬",TMP:"온도",VLT:"전압",NIC:"네트워크",RAC:"iDRAC",LOG:"로그",SEL:"시스템 이벤트 로그",SYS:"시스템",SEC:"보안·섀시",SWC:"소프트웨어 구성",UEFI:"UEFI/BIOS",BIOS:"BIOS",JCP:"작업(Job)",SUP:"펌웨어 업데이트",RED:"업데이트",SDK:"iDRAC 플러그인",LIC:"라이선스",PR:"부품 교체",SEKM:"보안 키 관리",IPA:"IP 주소",USR:"사용자·장치 이벤트",SRV:"서버 관리 작업",DIS:"자동 검색"};
function pfx(id){ const m=(id||"").match(/^[A-Z]+/); return m?m[0]:""; }
function logGuide(e){
  const m=e.msg||"";
  if (/chassis is open/i.test(m)) return "서버 덮개가 열린 기록입니다. 그 시각에 부품 교체·점검 작업이 있었는지 작업 이력과 맞춰 보세요. 아무도 연 적이 없다면 보안 사고일 수 있으니 바로 보고합니다.";
  if (/chassis is closed/i.test(m)) return "덮개가 다시 닫힌 기록입니다. 바로 앞의 '열림' 기록과 짝을 맞춰 보면 됩니다.";
  if (/over ?current/i.test(m)) return "USB 포트에 전류가 너무 많이 흐른 기록입니다. 꽂혀 있던 장치를 빼고, 같은 기록이 반복되면 Dell 지원에 접수합니다.";
  if (/log cleared/i.test(m)) return "로그가 지워진 기록입니다. 누가 왜 지웠는지(작업 이력) 확인하세요. 장애 조사 중이라면 지우기 전 로그가 사라졌다는 뜻입니다.";
  if (/plugin was disabled/i.test(m)) return "꺼 둔 iDRAC 플러그인이라 시작하지 않았다는 안내입니다. 보통 조치가 필요 없습니다.";
  if (/repeated \d+ times/i.test(m)) return "바로 앞 기록이 여러 번 반복됐다는 뜻입니다. 앞 기록을 보세요.";
  if (/login|log in|session/i.test(m) && /fail/i.test(m)) return "로그인 실패 기록입니다. 짧은 시간에 반복되면 무작위 대입 공격일 수 있으니 접속 IP를 확인합니다.";
  if (e.sev==="Critical") return "치명 등급입니다. 해당 부품 상태를 iDRAC에서 확인하고 즉시 선배·담당자에게 보고합니다. 메시지 ID로 Dell Event and Error Message Reference Guide를 검색하면 권장 조치가 나옵니다.";
  if (e.sev==="Warning") return "경고 등급입니다. 원인을 확인하고 계획적으로 조치합니다. 메시지 ID로 Dell 메시지 가이드를 검색하면 권장 조치가 나옵니다.";
  return "정보성 기록입니다. 보통 조치가 필요 없습니다.";
}
function fmtTime(t){ const m=(t||"").match(/^(\d{4}-\d\d-\d\d)T(\d\d:\d\d:\d\d)([+-]\d{4})?/); return m?`${m[1]} ${m[2]}${m[3]?` <span class="muted">(UTC${m[3].slice(0,3)}:${m[3].slice(3)})</span>`:""}`:he(t); }
function gb(bytes){ const n=+bytes; if(!n) return ""; return n>=1e12?(n/1e12).toFixed(2)+" TB":(n/1e9).toFixed(0)+" GB"; }

function buildTsrNav(){
  const q=(document.getElementById("q").value||"").trim().toLowerCase();
  if (!TSR){ document.getElementById("nav").innerHTML = `<div class="grp">내 서버 (TSR)</div><div class="muted" style="padding:6px 10px">TSR zip을 넣으면 여기에 이 서버의 실제 설정 메뉴가 나옵니다.</div>`; return; }
  let h = `<div class="grp">요약</div>`;
  [["overview","서버 개요·점검 결과"],["hw","하드웨어 상태"],["logs",`로그 풀이 (${TSR.lc.length+TSR.sel.length})`],["smart","디스크 수명 (SMART)"]].forEach(([p,t])=>{ h+=`<a class="tree ${TPAGE===p?"on":""}" data-tsr="${p}">${t}</a>`; });
  h += `<div class="grp">이 서버의 실제 설정 (${TSR.attrs.length})</div>`;
  const roots = [...new Set((TSR.screens||[]).map(s=>s.path[0]))];
  roots.forEach(r=>{
    const list = (TSR.screens||[]).filter(s=>s.path[0]===r && (!q || s.path.join(" ").toLowerCase().includes(q) || s.rows.some(a=>(a.disp+" "+a.name).toLowerCase().includes(q))));
    if (!list.length) return;
    const open = list.some(s=>s.id===TPAGE) || !!q;
    h += `<details class="ntree" ${open?"open":""}><summary>${r} <span class="muted">${list.reduce((n,s)=>n+s.rows.length,0)}</span></summary>`;
    let prev="";
    list.forEach(s=>{
      if (s.path.length===3 && s.path[1]!==prev){ h+=`<div class="tree-h" style="padding-left:16px">${he(s.path[1])}</div>`; prev=s.path[1]; }
      const risk = s.rows.filter(a=>a.hit && /[ra]/.test(gOf(a.hit))).length;
      h += `<a class="tree ${s.id===TPAGE?"on":""}" data-tsr="${s.id}" style="padding-left:${s.path.length===3?28:16}px">${he(s.path[s.path.length-1])}${risk?` <span class="cnt warn">${risk}</span>`:""}</a>`;
    });
    h += `</details>`;
  });
  document.getElementById("nav").innerHTML = h;
}

function renderTsr(){
  const el = document.getElementById("tsrView");
  const nb = document.body.classList.contains("newbie");
  if (!TSR){
    el.innerHTML = `<section><h2><span class="num">T</span>내 서버 (TSR) 불러오기</h2>
      <div class="dropzone"><b>TSR zip 파일을 이 창 아무 곳에나 끌어다 놓으세요</b><br><span class="muted">또는</span> <label class="btn primary">파일 선택<input type="file" data-load accept=".zip,.xml,.json,.txt" hidden></label>
      <div class="muted" style="margin-top:8px">TSR(SupportAssist 수집 zip), SCP(xml/json), sysinfo_CIM_BIOSAttribute.xml 모두 됩니다. 파일은 이 브라우저 안에서만 열리고 어디로도 전송되지 않습니다.</div></div>
      <div class="loadStatus"></div>
      <div class="intro"><b class="t">TSR이 뭐예요?</b>TSR(Tech Support Report)은 서버의 <b>건강검진 결과지</b>입니다. 설정값 전체, 부품별 상태, 장애 로그, 디스크 수명이 zip 하나에 들어 있습니다. iDRAC 웹 → <b>Maintenance → SupportAssist → Start a Collection</b>으로 받습니다.</div></section>`;
    return;
  }
  let h = `<div class="tsr-head"><div><b>${he(TSR.meta&&TSR.meta.Model||sysv("Model")||"서버")}</b> · Service Tag <b>${he(TSR.meta&&TSR.meta.ServiceTag||sysv("ServiceTag")||"-")}</b> · ${he(TSR.meta&&TSR.meta["System Generation"]||sysv("SystemGeneration")||"")}</div>
    <div class="muted">${he(TSR.file)} · 수집 ${he(TSR.meta&&TSR.meta.CollectionDateTime||"-")} <label class="btn small">다른 파일<input type="file" data-load accept=".zip,.xml,.json,.txt" hidden></label></div></div><div class="loadStatus"></div>`;
  if (TPAGE==="overview") h += tsrOverview(nb);
  else if (TPAGE==="hw") h += tsrHw(nb);
  else if (TPAGE==="logs") h += tsrLogs(nb);
  else if (TPAGE==="smart") h += tsrSmart(nb);
  else h += tsrScreen(nb);
  el.innerHTML = h;
}
function sysv(k){ const v=(TSR.view||[]).find(x=>x.cls==="DCIM_SystemView"); return v?v[k]:null; }
function attrByKey(re){ return TSR.attrs.find(a=>re.test(a.key)); }

function tsrOverview(nb){
  const hits = lastResult?lastResult.hits:[];
  const dh = TSR.descHits||[]; const red = hits.filter(h=>gOf(h)==="r").concat(dh.filter(h=>gOf(h)==="r")), amb = hits.filter(h=>gOf(h)==="a").concat(dh.filter(h=>gOf(h)==="a"));
  const diffN = TSR.attrs.filter(a=>a.diff).length;
  const lcC = TSR.lc.filter(e=>e.sev==="Critical").length, lcW = TSR.lc.filter(e=>e.sev==="Warning").length;
  const cpu = (TSR.view.find(v=>v.cls==="DCIM_CPUView")||{}).Model;
  const memN = TSR.view.filter(v=>v.cls==="DCIM_MemoryView");
  const memT = sysv("SysMemTotalSize");
  const bios = sysv("BIOSVersionString") || (attrByKey(/^SystemBiosVersion$/)||{}).v;
  const idr = (TSR.view.find(v=>v.cls==="DCIM_iDRACCardView")||{});
  let h = `<section><h2>서버 개요·점검 결과 <button class="btn small noprint" data-print-report>보고서 PDF로 저장</button></h2>`;
  if (nb) h += `<div class="intro" style="display:block"><b class="t">이 화면 읽는 법</b>위에서부터 <b>① 서버가 무엇인지 → ② 지금 건강한지 → ③ 설정 중 확인이 필요한 것</b> 순서입니다. 빨간색은 바로 선배에게 공유하고, 노란색은 의도한 값인지 확인하세요. 항목을 누르면 그 설정이 있는 화면으로 이동합니다.</div>`;
  h += `<table><tr><th>항목</th><th>값</th></tr>
   <tr><td class="name">모델 / 세대</td><td>${he(sysv("Model")||TSR.meta&&TSR.meta.Model||"-")} / ${he(sysv("SystemGeneration")||"-")}</td></tr>
   <tr><td class="name">CPU</td><td>${he(cpu||"-")}</td></tr>
   <tr><td class="name">메모리</td><td>${memT?(+memT/1024)+" GB":"-"} (${memN.length}개 장착${memN[0]?` · ${he(memN[0].Model||"")} ${he(memN[0].Speed||"")}MT/s`:""})</td></tr>
   <tr><td class="name">BIOS / iDRAC 펌웨어</td><td>${he(bios||"-")} / ${he(idr.FirmwareVersion||TSR.meta&&TSR.meta.FirmwareVersion||"-")} (라이선스 ${he(idr.Model||"-")})</td></tr>
   <tr><td class="name">호스트명</td><td>${he(sysv("HostName")||TSR.meta&&TSR.meta.HostName||"-")}</td></tr>
   <tr><td class="name">전체 상태</td><td>${stChip(sysv("PrimaryStatus"))} 전원 ${stChip(sysv("PSRollupStatus"))} 팬 ${stChip(sysv("FanRollupStatus"))} 스토리지 ${stChip(sysv("StorageRollupStatus"))} 온도 ${stChip(sysv("TempRollupStatus"))} 전압 ${stChip(sysv("VoltRollupStatus"))}</td></tr>
  </table>`;
  if (TSR.missing.length) h += `<p class="notice" style="margin-top:10px">이 파일에 없는 정보: ${TSR.missing.join(", ")}</p>`;
  h += `<div class="sum" style="margin-top:14px"><div>설정값 <b>${TSR.attrs.length}</b></div><div>해설 연결 <b>${hits.length+TSR.attrs.filter(a=>a.desc).length}</b></div><div><span class="chip c-r">위험</span> <b>${red.length}</b></div><div><span class="chip c-a">검토</span> <b>${amb.length}</b></div><div>기본값과 다른 설정 <b>${diffN}</b></div><div>로그 <span class="chip c-r">치명</span> <b>${lcC}</b> <span class="chip c-a">경고</span> <b>${lcW}</b></div></div>`;
  const line = x => { const a=x._a; return `<tr><td class="name"><a class="golink" data-tsr="${a?a.scr:""}" data-tsel="${a?a.i:""}">${x.it.n}</a><span class="key">${he(a?a.disp||a.key:x.k)}</span></td><td><code>${he(x.v)||"(빈 값)"}</code></td><td>${x.note?x.note:(x.o?x.o[1]:"")}${nb&&!x.note?`<div class="muted">${x.it.p}</div>`:""}</td><td>${verdictChip(gOf(x),false)}<div class="muted" style="font-size:12px;margin-top:3px">${gOf(x)==="r"?"1순위 · 바로 조치":"2순위 · 의도한 값인지 확인"}</div></td><td>${fixHtml(x,nb)}</td></tr>`; };
  if (red.length+amb.length){
    h += `<h3 style="margin-top:18px">확인이 필요한 설정</h3><table><tr><th>항목</th><th>현재 값</th><th>${nb?"뜻과 권장":"내용"}</th><th>판정·우선순위</th><th>조치 방법</th></tr>${red.map(line).join("")}${amb.map(line).join("")}</table>`;
  }
  const evs = TSR.lc.filter(e=>e.sev!=="Informational").slice(0,8);
  if (evs.length) h += `<h3 style="margin-top:18px">최근 경고·치명 로그</h3><table><tr><th>시각</th><th>등급</th><th>내용</th></tr>${evs.map(e=>`<tr><td style="white-space:nowrap">${fmtTime(e.time)}</td><td>${sevChip(e.sev)}</td><td><code>${he(e.id)}</code> ${he(e.msg)}${nb?`<div class="muted">${logGuide(e)}</div>`:""}</td></tr>`).join("")}</table><p><a class="golink" data-tsr="logs">로그 전체 보기</a></p>`;
  return h + `</section>`;
}

function tsrHw(nb){
  const V=TSR.view, by=c=>V.filter(v=>v.cls===c);
  let h=`<section><h2>하드웨어 상태</h2>`;
  if (nb) h+=`<div class="intro" style="display:block"><b class="t">이 화면 읽는 법</b>부품마다 <span class="chip c-g">정상</span> <span class="chip c-a">저하(경고)</span> <span class="chip c-r">오류</span> 중 하나가 표시됩니다. 정상이 아닌 부품이 있으면 '로그 풀이'에서 같은 시각의 기록을 찾아보세요.</div>`;
  if (!V.length) return h+`<p class="notice">이 파일에는 하드웨어 상태 정보가 없습니다.</p></section>`;
  const tbl=(t,rows,cols)=> rows.length?`<h3 style="margin-top:16px">${t} <span class="muted">${rows.length}개</span></h3><table><tr>${cols.map(c=>`<th>${c[0]}</th>`).join("")}</tr>${rows.map(r=>`<tr>${cols.map((c,i)=>`<td${i===0?' class="name"':""}>${c[1](r)}</td>`).join("")}</tr>`).join("")}</table>`:"";
  const RAIDLV={"1":"No RAID","2":"RAID-0","4":"RAID-1","64":"RAID-5","128":"RAID-6","2048":"RAID-10","8192":"RAID-50","16384":"RAID-60"};
  const RAIDST={"0":"Unknown","1":"Ready","2":"Online","3":"Foreign","4":"Offline","5":"Blocked","6":"Failed","7":"Degraded","8":"Non-RAID","9":"Missing"};
  h+=tbl("CPU",by("DCIM_CPUView"),[["위치",r=>he(r.DeviceDescription)],["모델",r=>he(r.Model)],["상태",r=>stChip(r.PrimaryStatus)]]);
  const mem=by("DCIM_MemoryView"); const bad=mem.filter(m=>m.PrimaryStatus!=="1");
  h+=tbl("메모리",bad.length?bad:mem.slice(0,1).map(m=>({...m,DeviceDescription:`전체 ${mem.length}개 (예: ${m.DeviceDescription})`})),[["위치",r=>he(r.DeviceDescription)],["종류·용량",r=>`${he(r.Model||"")} ${r.Size?(+r.Size/1024)+" GB":""} ${he(r.Speed||"")}MT/s`],["상태",r=>bad.length?stChip(r.PrimaryStatus):`${stChip("1")} 모두 정상`]]);
  h+=tbl("전원 공급 장치",by("DCIM_PowerSupplyView"),[["위치",r=>he(r.DeviceDescription)],["모델",r=>he(r.Model)],["펌웨어",r=>he(r.FirmwareVersion||"")],["상태",r=>stChip(r.PrimaryStatus)]]);
  const fans=by("DCIM_FanView"), fbad=fans.filter(f=>f.PrimaryStatus!=="1");
  h+= fans.length?`<h3 style="margin-top:16px">팬 <span class="muted">${fans.length}개</span></h3><p>${fbad.length?fbad.map(f=>`${he(f.DeviceDescription)} ${stChip(f.PrimaryStatus)}`).join(" · "):stChip("1")+" 모두 정상"}</p>`:"";
  h+=tbl("스토리지 컨트롤러",by("DCIM_ControllerView"),[["위치",r=>he(r.DeviceDescription)],["제품",r=>he(r.ProductName||"")],["상태",r=>stChip(r.PrimaryStatus)]]);
  h+=tbl("가상 디스크 (RAID 볼륨)",by("DCIM_VirtualDiskView"),[["위치",r=>he(r.DeviceDescription)],["RAID",r=>he(RAIDLV[r.RAIDTypes]||r.RAIDTypes||"")],["용량",r=>gb(r.SizeInBytes)],["RAID 상태",r=>he(RAIDST[r.RAIDStatus]||r.RAIDStatus||"")],["상태",r=>stChip(r.PrimaryStatus)]]);
  h+=tbl("디스크",[...by("DCIM_PhysicalDiskView"),...by("DCIM_PCIeSSDView")],[["위치",r=>he(r.DeviceDescription)],["모델",r=>he((r.Model||"").trim())],["용량",r=>gb(r.SizeInBytes)],["남은 쓰기 수명",r=>r.RemainingRatedWriteEndurance!=null?he(r.RemainingRatedWriteEndurance)+"%":""],["상태",r=>stChip(r.PrimaryStatus)+(r.PredictiveFailureState&&r.PredictiveFailureState!=="0"?' <span class="chip c-a">고장 예측</span>':"")]]);
  h+=tbl("네트워크 카드 포트",by("DCIM_NICView"),[["위치",r=>he(r.DeviceDescription)],["제품",r=>he((r.ProductName||"").replace(/ - [0-9A-F:]{17}$/i,""))],["링크",r=>r.LinkSpeed==="0"?'<span class="muted">연결 없음/확인 불가</span>':he(r.LinkSpeed)],["상태",r=>stChip(r.PrimaryStatus)]]);
  return h+`</section>`;
}

function tsrLogs(nb){
  const q=TLOG.q.toLowerCase();
  const list = TSR.lc.filter(e=>(TLOG.all||e.sev!=="Informational") && (!q || (e.id+" "+e.msg+" "+e.fqdd).toLowerCase().includes(q)));
  const cnt=s=>TSR.lc.filter(e=>e.sev===s).length;
  let h=`<section><h2>로그 풀이</h2>`;
  if (nb) h+=`<div class="intro" style="display:block"><b class="t">이 화면 읽는 법</b><b>Lifecycle Log</b>는 iDRAC가 남기는 서버 일기장입니다(장애·설정 변경·로그인·업데이트). <b>SEL</b>은 하드웨어 이벤트만 따로 모은 짧은 기록입니다. 메시지 ID 앞 글자로 어느 부품인지 알 수 있고(예: PSU=전원), 각 기록 아래에 '할 일'을 적어 두었습니다. 원문(영어)은 그대로 두었으니 Dell 지원에 문의할 때 그대로 전달하세요.</div>`;
  h+=`<div class="sum"><div>${sevChip("Critical")} <b>${cnt("Critical")}</b></div><div>${sevChip("Warning")} <b>${cnt("Warning")}</b></div><div>${sevChip("Informational")} <b>${cnt("Informational")}</b></div>
    <div><label><input type="checkbox" data-tlog="all" ${TLOG.all?"checked":""}> 정보성 기록도 보기</label></div><div><input type="search" id="tlogq" placeholder="ID·내용 검색" value="${he(TLOG.q)}"></div></div>`;
  h+=`<h3>Lifecycle Log <span class="muted">${list.length}건 표시</span></h3>`;
  if (!nb){
    h+=`<table><tr><th>시각</th><th>등급</th><th>ID</th><th>분류</th><th>내용</th></tr>${list.map(e=>`<tr><td style="white-space:nowrap">${fmtTime(e.time)}</td><td>${sevChip(e.sev)}</td><td><code>${he(e.id)}</code></td><td>${he(PFX_KO[pfx(e.id)]||"")}<div class="muted">${he(CAT_KO[e.cat]||e.cat)}</div></td><td>${he(e.msg)}${e.fqdd?`<span class="key">${he(e.fqdd)}</span>`:""}</td></tr>`).join("")}</table>`;
  } else {
    h+=`<div class="cards" style="display:grid">${list.map(e=>`<div class="card"><div>${sevChip(e.sev)} <code>${he(e.id)}</code> <span class="muted">${fmtTime(e.time)}</span></div>
      <div class="row"><span class="lbl what">무슨 기록이에요?</span><div>${he(PFX_KO[pfx(e.id)]||"기타")} · ${he(CAT_KO[e.cat]||e.cat)}<div style="margin-top:4px">${he(e.msg)}</div>${e.fqdd?`<div class="key">관련 부품: ${he(e.fqdd)}</div>`:""}</div></div>
      <div class="row"><span class="lbl pick">할 일</span><div>${logGuide(e)}</div></div></div>`).join("")}</div>`;
  }
  if (TSR.sel.length){
    h+=`<h3 style="margin-top:18px">SEL (시스템 이벤트 로그) <span class="muted">${TSR.sel.length}건</span></h3><table><tr><th>번호</th><th>시각</th><th>등급</th><th>내용</th></tr>${TSR.sel.map(s=>`<tr><td>${he(s.rec)}</td><td style="white-space:nowrap">${he(s.time)}</td><td>${sevChip(s.sev)}</td><td>${he(s.msg)}${nb?`<div class="muted">${logGuide({msg:s.msg,sev:s.sev})}</div>`:""}</td></tr>`).join("")}</table>`;
  }
  return h+`</section>`;
}

function tsrSmart(nb){
  let h=`<section><h2>디스크 수명 (SMART)</h2>`;
  if (nb) h+=`<div class="intro" style="display:block"><b class="t">이 화면 읽는 법</b>SSD는 쓸수록 닳습니다. <b>사용률(Percentage used)</b>이 100%에 가까울수록 수명 끝, <b>예비 공간(Available Spare)</b>이 기준값 아래로 내려가면 교체 대상입니다. <b>Critical Warning</b>은 0이 정상입니다.</div>`;
  if (!TSR.smart) return h+`<p class="notice">이 파일에는 SMART 정보가 없습니다.</p></section>`;
  Object.entries(TSR.smart).forEach(([k,d])=>{
    const n=x=>d[x]!=null?+d[x]:null;
    const cw=n("Critical Warning"), sp=n("Available Spare"), th=n("Available Spare Threshold"), used=n("Percentage used"), t=n("Composite Temperature");
    const g = (cw>0 || (sp!=null&&th!=null&&sp<th) || used>=100)?"r":(used>=80?"a":"g");
    h+=`<h3 style="margin-top:14px">${he(viewDesc(k.replace(/^SMARTData:/,"")))} ${verdictChip(g,false)}</h3><table><tr><th>항목</th><th>값</th><th>뜻</th></tr>
      <tr><td class="name">Critical Warning</td><td>${cw??"-"}</td><td>0이면 정상, 0이 아니면 디스크가 스스로 문제를 알린 상태</td></tr>
      <tr><td class="name">사용률</td><td>${used??"-"}%</td><td>제조사 보증 쓰기량 대비 사용한 비율</td></tr>
      <tr><td class="name">예비 공간</td><td>${sp??"-"}% (기준 ${th??"-"}%)</td><td>고장 셀을 대신할 여유 공간</td></tr>
      <tr><td class="name">온도</td><td>${t!=null?(t>200?(t-273)+" °C":t+" °C"):"-"}</td><td>NVMe는 켈빈(K)으로 기록되어 °C로 바꿔 표시</td></tr>
      <tr><td class="name">사용 시간 / 비정상 종료</td><td>${n("PowerOnHours Lower")??"-"}시간 / ${n("UnsafeShutdowns Lower")??"-"}회</td><td>비정상 종료가 많으면 전원 차단 이력을 확인</td></tr></table>
      <details><summary class="muted">원본 값 전체</summary><table>${Object.entries(d).map(([a,b])=>`<tr><td><code>${he(a)}</code></td><td>${he(b)}</td></tr>`).join("")}</table></details>`;
  });
  return h+`</section>`;
}

function tsrScreen(nb){
  const s = TSR.screens.find(x=>x.id===TPAGE); if(!s) return "";
  const rows = s.rows.filter(a=>(!TFILT.diff||a.diff)&&(!TFILT.known||a.hit||a.desc)&&(!TFILT.ro||!a.ro));
  let h = `<div class="scr root-tsr"><div class="scr-top">${he(s.path[0])}<span class="scr-mark">이 서버의 실제 값</span></div>
    <div class="scr-crumb">${s.path.map((p,i)=>i===s.path.length-1?`<b>${he(p)}</b>`:`<span>${he(p)}</span>`).join(" › ")}</div>
    <div class="scr-desc tsr-filters"><label><input type="checkbox" data-tf="diff" ${TFILT.diff?"checked":""}> 기본값과 다른 것만</label> <label><input type="checkbox" data-tf="known" ${TFILT.known?"checked":""}> 해설 있는 것만</label> <label><input type="checkbox" data-tf="ro" ${TFILT.ro?"checked":""}> 읽기 전용 숨기기</label> <span class="muted">${rows.length} / ${s.rows.length}개</span>
    ${nb?`<div class="how"><b>표시 읽는 법</b> ● = 지금 값, <span class="chip c-b">기본값과 다름</span> = 출고 기본값에서 누군가 바꾼 값, <span class="chip c-a">변경 예약</span> = 다음 재부팅 때 바뀔 값, 🔒 = 보기만 되는 값. 항목 밑 회색 글씨가 한 줄 해설이고, 누르면 오른쪽(좁은 화면은 아래) 도움말 칸에 전체 설명이 나옵니다.</div>`:""}</div><div class="scr-body"><div class="scr-rows">`;
  let sub=null;
  rows.forEach(a=>{
    if (a.sub && a.sub!==sub){ sub=a.sub; h+=`<div class="sub-h">${he(sub)}${/^Users\.\d+$/.test(sub)?userLabel(sub):""}</div>`; }
    let ctrl;
    if (a.poss && a.poss.length && a.poss.length<=8){
      ctrl = a.poss.map((p,i)=>{ const on=a.cur.includes(p); const g=on&&a.hit?chipFor(gOf(a.hit)):""; return `<span class="rad ${on?"on "+g:""}">${on?"●":"○"} ${he((a.possD&&a.possD[i])||p)}</span>`; }).join("");
    } else ctrl = `<span class="fld">${he(a.v)||"—"}</span>${a.poss&&a.poss.length>8?` <span class="muted">선택지 ${a.poss.length}개</span>`:""}`;
    const badges = (a.hit?`<span class="chip ${GRADE[gOf(a.hit)][0]}">${GRADE[gOf(a.hit)][1]}</span>`:(a.dg?`<span class="chip ${GRADE[a.dg][0]}">${GRADE[a.dg][1]}</span>`:""))+(a.diff?' <span class="chip c-b">기본값과 다름</span>':"")+(a.pend.length?` <span class="chip c-a">변경 예약 → ${he(a.pend.join(", "))}</span>`:"")+(a.ro?' <span title="읽기 전용">🔒</span>':"");
    h += `<div class="srow ${TSEL===a.i?"sel":""}" data-trow="${a.i}"><div class="sl">${he(a.disp||a.name)}<span class="key">${he(a.key)}</span></div><div class="sv">${ctrl}</div><div class="sb">${badges}</div>${tsrLine(a,nb)}</div>`;
  });
  if (!rows.length) h+=`<div class="muted" style="padding:14px 16px">조건에 맞는 항목이 없습니다.</div>`;
  h += `</div><div class="scr-help" id="tsrHelp">${tsrHelp(nb)}</div></div></div>`;
  return h;
}
function userLabel(gid){ const u=TSR.attrs.find(a=>a.gid===gid&&/#UserName$/.test(a.key)); return u&&u.v?` — <b>${he(u.v)}</b>`:" — (빈 계정 칸)"; }
function tsrHelp(nb){
  if (TSEL==null) return `<div class="help-h">도움말</div><div class="muted">항목을 누르면 설명이 나옵니다.</div>`;
  const a = TSR.attrs[TSEL]; const it = a.hit && a.hit.it;
  let h = `<div class="help-h">도움말 — ${he(a.disp||a.name)}</div><div class="key">${he(a.ctx)} · ${he(a.key)}</div>
    <div class="row"><span class="lbl">이 서버 값</span> <code>${he(a.v)||"(빈 값)"}</code>${a.def&&a.def.length?` <span class="muted">기본값: ${he(a.def.join(", "))}</span>`:""}${a.pend.length?` <span class="chip c-a">다음 재부팅 때 → ${he(a.pend.join(", "))}</span>`:""}${a.ro?' <span class="muted">🔒 읽기 전용(직접 바꾸는 값이 아님)</span>':""}</div>`;
  if (a.hit && a.hit.note) h += `<div class="warnbox" style="margin-top:6px">${a.hit.note}</div>`;
  if (it){
    const others = screenOf(it.n);
    h += nb ? itemCard(it).replace(/^<div class="card">/,'<div class="card flat">') : `<p style="margin:6px 0">${it.m}. <b>권장:</b> ${it.r}</p>${it.w?`<div class="warnbox">${it.w}</div>`:""}`;
    if (others.length) h += `<div class="row muted">일반 화면 위치: ${others.map(x=>`<a class="golink" data-go="${x.id}" data-sel="${he(it.n)}">${pathText(x)}</a>`).join(" / ")}</div>`;
  } else if (a.desc){
    const d=a.desc;
    h += `<div class="card flat"><h3 style="margin:0 0 6px">${he(d.n)}</h3><p style="margin:4px 0"><b>무엇인가:</b> ${d.m}</p>${nb&&d.e?`<p style="margin:4px 0"><b>쉽게 말하면:</b> ${d.e}</p>`:""}${d.r?`<p style="margin:4px 0"><b>권장:</b> ${d.r}</p>`:""}${d.w?`<div class="warnbox">${d.w}</div>`:""}${!nb&&d.e?`<p class="muted" style="margin:4px 0">${d.e}</p>`:""}</div>`;
    if (a.poss && a.poss.length) h += `<div class="row"><span class="lbl">선택 가능한 값</span><ul>${a.poss.map((p,i)=>`<li><code>${he(p)}</code>${a.possD&&a.possD[i]&&a.possD[i]!==p?` — ${he(a.possD[i])}`:""}${a.cur.includes(p)?" ●":""}</li>`).join("")}</ul></div>`;
  } else {
    h += `<div class="row"><span class="muted">이 항목은 아직 이 문서에 해설이 없습니다.</span></div>`;
    if (a.poss && a.poss.length) h += `<div class="row"><span class="lbl">선택 가능한 값</span><ul>${a.poss.map((p,i)=>`<li><code>${he(p)}</code>${a.possD&&a.possD[i]&&a.possD[i]!==p?` — ${he(a.possD[i])}`:""}${a.cur.includes(p)?" ●":""}</li>`).join("")}</ul></div>`;
    if (nb) h += `<div class="row muted">값의 뜻이 궁금하면 <b>${he(a.key)}</b> 를 그대로 선배에게 묻거나, Dell 'Attribute Registry' 문서에서 검색하세요. ${a.diff?"기본값과 다르므로 누군가 일부러 바꾼 값입니다. 이유를 확인해 두면 좋습니다.":"기본값 그대로라면 보통 신경 쓰지 않아도 됩니다."}</div>`;
  }
  return h;
}

/* TSR 화면 이벤트 */
document.addEventListener("click", e=>{
  const t=e.target.closest("[data-tsr]"); if (t && t.dataset.tsr){ e.preventDefault(); TPAGE=t.dataset.tsr; TSEL=t.dataset.tsel!==undefined&&t.dataset.tsel!==""?+t.dataset.tsel:null; if(VIEW!=="tsr") setView("tsr"); else { renderTsr(); buildTsrNav(); }
    const r=TSEL!=null&&document.querySelector(`[data-trow="${TSEL}"]`); if(r) r.scrollIntoView({block:"center"}); else window.scrollTo(0,0); return; }
  const r=e.target.closest("[data-trow]"); if (r){ TSEL=+r.dataset.trow; renderTsr(); const n=document.querySelector(`[data-trow="${TSEL}"]`); if(n) n.scrollIntoView({block:"nearest"}); if (window.innerWidth<1200) document.getElementById("tsrHelp").scrollIntoView({block:"nearest",behavior:"smooth"}); }
});
document.addEventListener("change", e=>{
  if (e.target.dataset.tf){ TFILT[e.target.dataset.tf]=e.target.checked; renderTsr(); }
  if (e.target.dataset.tlog){ TLOG.all=e.target.checked; renderTsr(); }
});
document.addEventListener("input", e=>{ if (e.target.id==="tlogq"){ TLOG.q=e.target.value; const pos=e.target.selectionStart; renderTsr(); const n=document.getElementById("tlogq"); n.focus(); n.setSelectionRange(pos,pos); } });

["VLAN (PXE)","Flow Control","Number of VFs Advertised","iSCSI / FCoE Offload","Legacy Boot Protocol","Link Speed","Wake on LAN","Virtualization Mode"].forEach(n=>{ const it=findItem(n); if(it) it.ctx=/^NIC\./i; });
["VLAN","IPv4 DHCP","NTP"].forEach(n=>{ const it=findItem(n); if(it) it.ctx=/^iDRAC/i; });
["가상 디스크 이름·용량","Span Depth / Length"].forEach(n=>{ const it=findItem(n); if(it) it.ctxStrict=true; });
