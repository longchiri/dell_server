/* ===================== 터미널 실습 5: 랜덤 하드웨어 이벤트 (SEL·LC 로그·센서가 살아 움직이게) ===================== */
/* SIM.sel      : 이 세션의 SEL (처음 열 때 과거 이력을 랜덤 생성)
   SIM.inc      : 지금 진행 중인 장애 {type, until}  — 센서·omreport·ipmitool 에 반영
   SIM.fault    : 랜덤 장애 켜기/끄기 (기본 켬)                                        */
const EVT={
  psu:  {typ:"Power Supply", sev:"Critical", msg:"Power supply redundancy is lost.", ok:"The power supplies are redundant.", ko:"파워서플라이 이중화 끊김 (PS2 입력 전원 없음)"},
  fan:  {typ:"Fan", sev:"Critical", msg:"Fan redundancy is lost.", ok:"The fans are redundant.", ko:"팬 이중화 끊김 (Fan3 멈춤)"},
  temp: {typ:"Temperature", sev:"Warning", msg:"The system inlet temperature is greater than the upper warning threshold.", ok:"The system inlet temperature is within range.", ko:"흡기 온도 경고 (서버실 냉방 이상)"},
  mem:  {typ:"Memory", sev:"Warning", msg:"Correctable memory error rate exceeded for DIMM_A3.", ok:"Correctable memory error logging disabled for DIMM_A3.", ko:"메모리 DIMM_A3 정정 가능 오류 다수"},
  disk: {typ:"Drive Slot", sev:"Critical", msg:"Fault detected on drive 3 in disk drive bay 1.", ok:"Drive 3 is installed in disk drive bay 1.", ko:"디스크 3번 장애 (교체 후 복구)"},
  door: {typ:"Physical Security", sev:"Critical", msg:"The chassis is open while the power is on.", ok:"The chassis is closed while the power is on.", ko:"서버 덮개 열림"},
};
const LIVE=["psu","fan","temp","mem","door"];     // 실습 중 실시간으로 생기는 종류 (disk 는 과거 이력에만)
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1)), pick=arr=>arr[Math.floor(Math.random()*arr.length)];
function selTime(ms){ const d=new Date(ms), p=n=>String(n).padStart(2,"0"); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; }
function selGen(){                                   // 과거 이력: Log cleared + 랜덤 장애·복구 1~4쌍
  const now=Date.now(), start=now-rnd(20,45)*86400000, R=[{t:start, sev:"Ok", typ:"Event Logging", msg:"Log cleared."}];
  const n=rnd(1,4), kinds=Object.keys(EVT);
  for (let i=0;i<n;i++){ const k=pick(kinds), e=EVT[k], t=start+rnd(1,(now-start)/86400000-1|0)*86400000+rnd(0,86399)*1000;
    R.push({t, sev:e.sev, typ:e.typ, msg:e.msg});
    if (k!=="mem" || Math.random()<.5) R.push({t:t+rnd(20,3600)*1000, sev:"Ok", typ:e.typ, msg:e.ok}); }
  R.sort((a,b)=>a.t-b.t); return R.map((r,i)=>({rec:String(i+1), time:selTime(r.t), src:"system", sev:r.sev, typ:r.typ, msg:r.msg}));
}
function selEnsure(){ if (!Array.isArray(SIM.sel)){ SIM.sel=selGen(); SIM.selAdd=[]; simSave(); } if (!SIM.selAdd) SIM.selAdd=[]; if (SIM.fault===undefined) SIM.fault=true; }
const hasTsrSel=()=>typeof TSR!=="undefined"&&TSR&&TSR.sel&&TSR.sel.length&&!SIM.selClr;
selRows=function(){ selEnsure();
  const base=hasTsrSel()?TSR.sel.map(x=>({...x})):SIM.sel.slice();
  const add=hasTsrSel()?SIM.selAdd:[]; const all=base.concat(add);
  return all.map((r,i)=>({...r, rec:String(i+1), src:r.src||"system"})); };
function selPush(sev, typ, msg){ selEnsure(); const r={time:selTime(Date.now()), src:"system", sev, typ, msg}; if (hasTsrSel()) SIM.selAdd.push(r); else SIM.sel.push(r); }
function selClear(){ SIM.selClr=true; SIM.sel=[{rec:"1", time:selTime(Date.now()), src:"system", sev:"Ok", typ:"Event Logging", msg:"Log cleared."}]; SIM.selAdd=[]; simSave(); }

/* racadm getsel / clrsel 을 이 저장소로 */
RAC.getsel=function(a){ const rows=selRows();
  if (a.includes("-i")){ pre([`Total Records: ${rows.length}`]); return; }
  pre(rows.flatMap(r=>["-------------------------------------------------------------------------------",`Record:      ${r.rec}`,`Date/Time:   ${r.time}`,`Source:      ${r.src}`,`Severity:    ${r.sev}`,`Description: ${r.msg}`]).concat(["-------------------------------------------------------------------------------"]));
  note(hasTsrSel()?"TSR에서 읽은 실제 SEL + 이 실습 중에 생긴 이벤트입니다.":"연습용 SEL 입니다. 세션마다 과거 이력이 랜덤으로 만들어지고, 실습 중에도 장애가 생겼다가 복구됩니다. Critical·Warning 줄과 그 뒤 복구 줄을 짝지어 보세요.");
};
RAC.clrsel=function(){ selClear(); pre(["The SEL was cleared successfully."]); note("실무에서는 장애 원인을 다 확인하고 TSR 을 받아 둔 다음에만 지웁니다."); };
CMDS.ipmitool=(orig=>function(a){ const s=(a.find(x=>!/^-/.test(x)&&!/^\d/.test(x))||"").toLowerCase();
  if (a.map(x=>x.toLowerCase()).includes("sel") && a.map(x=>x.toLowerCase()).includes("clear")){ selClear(); tprint("Clearing SEL.  Please allow a few seconds to erase."); return; }
  return orig(a); })(CMDS.ipmitool);

/* ---- 진행 중 장애 → 센서 값 ---- */
const incOn=k=>!!(SIM.inc && SIM.inc.type===k);
SENS=(orig=>function(){ const S=orig(); S.st={inlet:"Ok", exhaust:"Ok", cpu:["Ok","Ok"], fans:S.fans.map(()=>"Ok"), ps:["Ok","Ok"], psRed:"Full", fanRed:"Full", mem:"Ok", door:"Ok"};
  if (incOn("psu")){ S.st.ps[1]="Critical"; S.st.psRed="Lost"; }
  if (incOn("fan")){ S.fans=S.fans.map((f,i)=>i===2?0:f+1500); S.st.fans[2]="Critical"; S.st.fanRed="Lost"; S.cpu=S.cpu.map(c=>c+4); }
  if (incOn("temp")){ S.inlet=43; S.exhaust+=8; S.cpu=S.cpu.map(c=>c+6); S.st.inlet="Warning"; S.fans=S.fans.map(f=>f+2400); }
  if (incOn("mem")) S.st.mem="Non-Critical";
  if (incOn("door")) S.st.door="Critical";
  return S; })(SENS);
const worst=arr=>arr.includes("Critical")?"Critical":arr.some(x=>x&&x!=="Ok")?"Non-Critical":"Ok";
function chassisHealth(){ const S=SENS(), st=S.st;
  return [["Fans",worst(st.fans.concat(st.fanRed==="Full"?[]:["Critical"]))],["Intrusion",st.door],["Memory",st.mem],["Power Supplies",worst(st.ps)],["Power Management","Ok"],["Processors","Ok"],["Temperatures",st.inlet==="Ok"?"Ok":"Non-Critical"],["Voltages","Ok"],["Hardware Log","Ok"],["Batteries","Ok"]]; }

/* ---- 장애 발생·복구 ---- */
function incStart(k, quiet){
  const e=EVT[k]; SIM.inc={type:k, until:Date.now()+rnd(90,240)*1000}; selPush(e.sev, e.typ, e.msg);
  lcAdd({psu:"PSU",fan:"FAN",temp:"TMP",mem:"MEM",door:"SEC"}[k]+"(연습)", "System Health", e.sev, e.msg); sysLog(`(연습) iDRAC 이벤트: ${e.msg}`); simSave();
  if (!quiet) tprint(`[iDRAC 알림] ${e.sev}: ${esc(e.msg)} <span class="tdim">— 확인: <span class="tlink" data-run="racadm getsel | grep -i -A1 -E 'critical|warning'">racadm getsel</span> · <span class="tlink" data-run="racadm getsensorinfo">getsensorinfo</span></span>`, "twarn");
}
function incEnd(quiet){ if (!SIM.inc) return; const k=SIM.inc.type, e=EVT[k]; SIM.inc=null; selPush("Ok", e.typ, e.ok); lcAdd("-","System Health","Informational",e.ok); simSave();
  if (!quiet) tprint(`[iDRAC 알림] 복구: ${esc(e.ok)}`, "tok"); }
function evtTick(){ selEnsure(); if (SIM.power!=="ON" || REBOOTING) return;
  const now=Date.now();
  if (SIM.inc && now>=SIM.inc.until){ incEnd(); return; }
  if (!SIM.fault || SIM.inc) return;
  if (!SIM.lastRoll){ SIM.lastRoll=now; simSave(); return; }
  if (now-SIM.lastRoll < 75000) return;
  SIM.lastRoll=now; simSave();
  if (Math.random() < .18) incStart(pick(LIVE));
}
runCmd=(orig=>function(){ const r=orig.apply(this, arguments); try{ evtTick(); }catch(e){} return r; })(runCmd);
CMDS["stress-ng"]=(orig=>function(a){ const was=loadOn(); orig(a); if (!was && loadOn() && SIM.fault && !SIM.inc && Math.random()<.35){ const k=pick(["fan","temp"]); setTimeout(()=>{ incStart(k); scrollEnd(); }, rnd(8,20)*1000); } })(CMDS["stress-ng"]);
doReboot=(orig=>function(kind, quiet){ if (SIM.inc && SIM.inc.type==="mem"){ SIM.inc=null; simSave(); } return orig(kind, quiet); })(doReboot);

/* ---- fault: 연습용 장애 조절 ---- */
CMDS.fault=function(a){ selEnsure(); const sub=(a[0]||"").toLowerCase(), k=(a[1]||"").toLowerCase();
  if (!sub){ tprint(`<span class="th">랜덤 장애 (연습용 명령, 실제 서버에는 없음)</span>`
    + `<div>상태: <b>${SIM.fault?"켜짐":"꺼짐"}</b> · 지금 장애: ${SIM.inc?`<span class="twarn">${esc(EVT[SIM.inc.type].ko)} (약 ${Math.max(0,Math.ceil((SIM.inc.until-Date.now())/1000))}초 뒤 자동 복구)</span>`:"없음"}</div>`
    + `<div class="tdim">fault on|off 켜기·끄기 · fault now [${Object.keys(EVT).filter(x=>LIVE.includes(x)).join("|")}] 지금 장애 내기 · fault clear 바로 복구</div>`
    + `<div class="tdim">켜 두면 명령을 치는 동안 가끔(1분 남짓마다 약 20%) 장애가 생겼다가 몇 분 뒤 복구됩니다. SEL·LC 로그·센서·omreport·ipmitool 에 모두 반영됩니다.</div>`); return; }
  if (sub==="on"||sub==="off"){ SIM.fault=sub==="on"; simSave(); tprint(`랜덤 장애를 ${SIM.fault?"켰습니다":"껐습니다"}.`); return; }
  if (sub==="now"){ if (SIM.power!=="ON"){ tprint("서버가 꺼져 있습니다.","terr"); return; } if (SIM.inc) incEnd(true);
    const kk=LIVE.includes(k)?k:pick(LIVE); incStart(kk); note(`장애를 냈습니다: ${EVT[kk].ko}. 어떤 명령으로 찾을 수 있는지 연습해 보세요.`); return; }
  if (sub==="clear"){ if (!SIM.inc){ tprint("진행 중인 장애가 없습니다."); return; } incEnd(); return; }
  tprint("사용법: fault [on|off|now 종류|clear]","terr");
};
OFF_OK.push("fault");
Object.assign(MAN,{ fault:["fault · fault on|off · fault now [psu|fan|temp|mem|door] · fault clear","(연습 전용) 랜덤 하드웨어 장애를 켜고 끄거나 바로 일으킵니다. 장애는 SEL·LC 로그·센서에 남고 몇 분 뒤 복구됩니다.","fault now psu\nracadm getsel | grep -i critical"] });
CMDS.help=(orig=>function(a){ orig(a); if (a&&a[0]) return;
  tprint(`<span class="th">랜덤 장애 (로그·센서가 살아 움직임)</span><table class="ttab">${[["fault","지금 상태 · 켜기/끄기 안내"],["fault now psu","파워 장애를 바로 일으켜 찾아보기 (fan·temp·mem·door)"],["racadm getsel | grep -i -E 'critical|warning'","장애 로그 찾기"]].map(([x,y])=>`<tr><td><code>${esc(x)}</code></td><td>${y}</td></tr>`).join("")}</table>`);
})(CMDS.help);

/* ---- 레슨 16: 장애 찾기 ---- */
LESSONS.push(
 {t:"장애 대응 — 로그와 센서로 원인 찾기", intro:"연습용 장애를 일부러 일으키고, 실제 현장처럼 알림 → 로그 → 센서 → 부품 상태 순서로 원인을 찾습니다.", s:[
  {g:"파워서플라이 장애를 일으키세요 (연습용 명령)", c:"fault now psu", ok:x=>isCmd(x,"fault")&&incOn("psu"), tip:"실제 현장에서는 iDRAC 알림 메일이나 서버 앞 LED(주황색)로 처음 알게 됩니다."},
  {g:"하드웨어 로그에서 Critical 과 바로 다음 줄(내용)을 함께 보세요", c:"racadm getsel | grep -i -A1 critical", ok:x=>rac(x,"getsel")&&/critical/i.test(x.out), tip:"grep -A1 은 찾은 줄의 다음 1줄까지 보여 줍니다. Severity 아래 Description 에 무슨 장애인지 나옵니다."},
  {g:"센서에서 파워 이중화 상태를 확인하세요", c:"racadm getsensorinfo | grep -i -E 'ps|redundan'", ok:x=>rac(x,"getsensorinfo")&&/Lost|Critical|Failed/i.test(x.out), tip:"PS2 가 Failed, 이중화가 Lost 입니다. 실제로는 전원 케이블·PDU·차단기부터 확인합니다."},
  {g:"Lifecycle 로그에도 남았는지 보세요", c:"racadm lclog view -n 3", ok:x=>rac(x,"lclog","view")&&/redundancy is lost/i.test(x.out), tip:"실제 LC 로그에는 메시지 ID(파워는 PSU 로 시작)가 붙어 있어, 그 ID 로 Dell 문서에서 조치 방법을 찾습니다."},
  {g:"장애를 복구하세요 (실제로는 전원 케이블 재연결)", c:"fault clear", ok:x=>isCmd(x,"fault")&&!SIM.inc, tip:"복구되면 SEL 에 'redundant' 복구 줄이 남습니다."},
  {g:"SEL 에 복구 기록이 남았는지 확인하세요", c:"racadm getsel | tail -6", ok:x=>rac(x,"getsel")&&/power supplies are redundant/i.test(x.out), tip:"장애 줄과 복구 줄을 짝지어 보면 얼마 동안 장애였는지 알 수 있습니다."},
  {g:"이번엔 무작위 장애를 일으키세요", c:"fault now", ok:x=>isCmd(x,"fault")&&!!SIM.inc, tip:"무엇이 났는지는 화면 알림만 보지 말고 직접 찾아보세요."},
  {g:"Critical·Warning 로그를 내용까지 한 번에 찾으세요", c:"racadm getsel | grep -i -A1 -E 'critical|warning'", ok:x=>rac(x,"getsel")&&/critical|warning/i.test(x.out), tip:"grep -E 'A|B' 는 A 또는 B 가 들어간 줄을 찾습니다."},
  {g:"OS 쪽에서는 ipmitool 로 센서 상태를 보세요", c:"ipmitool sdr", ok:x=>isCmd(x,"ipmitool")&&/sdr|sensor/.test(x.raw), tip:"ok 가 아닌 줄(nc·cr)이 문제 센서입니다. 메모리·덮개 장애는 센서보다 SEL 에서 더 잘 보입니다."},
  {g:"정리: 장애를 복구하고 로그를 비우세요", c:"fault clear ; racadm clrsel", ok:x=>/clrsel|sel\s+clear/i.test(x.raw), tip:"수료! 알림 → SEL → 센서 → LC 로그 → 복구 확인. 실무에서는 로그를 지우기 전에 반드시 TSR(racadm techsupreport collect)을 받아 둡니다."},
 ]}
);
