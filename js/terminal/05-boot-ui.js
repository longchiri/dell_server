/* ---- 터치용 빠른 버튼 ---- */
function renderChips(){
  const c=document.getElementById("termChips"); if(!c||!FS) return;
  const dirs = CWD.kids.filter(isDir).slice(0,12), files=CWD.kids.filter(k=>k.file);
  c.innerHTML = `${CWD!==FS?`<button class="tchip" data-run="cd ..">cd ..</button>`:""}<button class="tchip" data-run="ls">ls</button>${files.length?`<button class="tchip" data-run="ls -l">ls -l</button>`:""}<button class="tchip" data-tab>Tab ⇥</button>`
    + dirs.map(k=>`<button class="tchip dir" data-run="cd ${esc(k.name)}">${esc(k.name)}/</button>`).join("")
    + files.slice(0,8).map(k=>`<button class="tchip file" data-run="cat ${esc(k.name)}">cat ${esc(k.name)}</button>`).join("")
    + (CWD.act&&CWD.act.type!=="model"?`<button class="tchip" data-run="open .">open</button>`:"")
    + `<button class="tchip" data-run="learn">learn</button><button class="tchip" data-run="help">help</button>`;
}

/* ---- 부팅·첫 화면 ---- */
function motd(){
  tprint(`<pre class="tbanner">  ____  _____ _     _        ____
 |  _ \\| ____| |   | |      / ___|  ___ _ ____   _____ _ __
 | | | |  _| | |   | |      \\___ \\ / _ \\ '__\\ \\ / / _ \\ '__|
 | |_| | |___| |___| |___    ___) |  __/ |   \\ V /  __/ |
 |____/|_____|_____|_____|  |____/ \\___|_|    \\_/ \\___|_|   완전정복</pre>`);
  tprint(`<span class="tdim">14G~17G 전 모델 · iDRAC9/10 · PERC 9~13 · 핵심 항목 ${ITEMS.length}개 + TSR 전체 항목 해설</span>`);
  tprint(`<span class="tdim">※ Dell 공식 자료가 아닌 개인 학습용 해설서입니다. racadm·ipmitool 은 실제 장비가 아닌 연습용 가상 서버에 연결됩니다.</span>`);
  tprint(`서버 모델: ${SRV?`<b>${esc(srvLabel(SRV))}</b>`:`<span class="tdim">미선택 (model r760 처럼 입력하거나 위 「서버 모델」에서 검색)</span>`}`);
  tprint(`<span class="th">어디로 갈까요?</span> 이름을 누르거나 <b>cd 이름</b> 을 입력하세요.`);
  CMDS.ls([]);
  tprint(`<span class="tdim">예) cd profile setting · ls -l · cat logical-processor · racadm get BIOS.ProcSettings · model xe9680 · help</span>`);
  tprint(`<span class="tnote"># 터미널이 처음이면 <span class="tlink" data-run="learn">learn</span> 을 입력하세요. 리눅스 기본 명령부터 racadm 까지 단계별 미션으로 연습합니다.</span>`);
}
const BOOT = [
 ["Dell PowerEdge POST","th"],["[  OK  ] 메모리 점검 · DDR4/DDR5","ok"],["[  OK  ] BIOS 설정 해설 불러오기 (SECTIONS·SCREENS)","ok"],
 ["[  OK  ] iDRAC9 / iDRAC10 화면 구조 연결","ok"],["[  OK  ] 14G~17G 서버 모델 100종 등록","ok"],["[  OK  ] PERC · BOSS · NIC 해설 준비","ok"],["[  OK  ] 실습용 가상 iDRAC 연결 — racadm 사용 가능","ok"],
 ["[  OK  ] 셸 시작 — /bin/dell-sh","ok"]];
function boot(){
  const out=term(); out.innerHTML="";
  let seen=false; try{ seen=sessionStorage.getItem("dellBoot")==="1"; }catch(e){}
  let fin=false;
  const skip=e=>{ if(e && e.key==="Tab") e.preventDefault(); done(); };
  const done=()=>{ if(fin) return; fin=true; clearTimeout(BOOTT); document.removeEventListener("keydown",skip,true);
    try{sessionStorage.setItem("dellBoot","1");}catch(e){} out.innerHTML=""; motd(); updPrompt(); scrollEnd(); focusTerm(); };
  if (seen || matchMedia("(prefers-reduced-motion: reduce)").matches){ done(); return; }
  document.addEventListener("keydown",skip,true);
  let i=0; const tick=()=>{ if(fin) return; if(i>=BOOT.length){ BOOTT=setTimeout(done,350); return; } tprint(BOOT[i][1]==="ok"?BOOT[i][0].replace("[  OK  ]",'[<span class="tok">  OK  </span>]'):`<span class="th">${BOOT[i][0]}</span>`, "tboot"); i++; scrollEnd(); BOOTT=setTimeout(tick, 110); };
  tick();
}
var BOOTT=null;
function focusTerm(){ const i=document.getElementById("termIn"); if(i && VIEW==="cli" && matchMedia("(hover:hover)").matches) i.focus({preventScroll:true}); }
function renderCli(){
  const v=document.getElementById("cliView");
  if (!v.dataset.ready){
    v.innerHTML = `<div class="term"><div class="term-bar"><span class="term-dots"></span><span class="term-title">dell-sh — DELL Server 완전정복</span><span class="term-hint">Tab 자동완성 · help</span></div>
      <div class="term-mission" id="termMission" hidden></div><div class="term-body" id="termBody"><div id="termOut"></div><div class="term-line"><span id="termPs"></span><input id="termIn" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="명령 입력"></div></div>
      <div class="term-chips" id="termChips"></div></div>`;
    v.dataset.ready="1"; buildFS();
    try{ HIST=JSON.parse(sessionStorage.getItem("dellHist")||"[]"); HPOS=HIST.length; }catch(e){}
    boot(); if (typeof renderMission==="function") renderMission();
  } else { buildFS(); updPrompt(); }
}
document.addEventListener("keydown", e=>{
  if (e.target.id!=="termIn") return;
  if (typeof REBOOTING!=="undefined" && REBOOTING){ e.preventDefault(); return; }
  const inp=e.target;
  if (e.key==="Enter"){ e.preventDefault(); const v=inp.value; inp.value=""; runCmd(v); }
  else if (e.key==="Tab"){ e.preventDefault(); complete(inp); }
  else if (e.key==="ArrowUp"){ e.preventDefault(); if(HPOS>0){ HPOS--; inp.value=HIST[HPOS]; } }
  else if (e.key==="ArrowDown"){ e.preventDefault(); if(HPOS<HIST.length-1){ HPOS++; inp.value=HIST[HPOS]; } else { HPOS=HIST.length; inp.value=""; } }
  else if (e.key==="l" && e.ctrlKey){ e.preventDefault(); CMDS.clear(); }
  else if (e.key==="c" && e.ctrlKey && !window.getSelection().toString()){ e.preventDefault(); tprint(promptStr()+esc(inp.value)+"^C","tin"); inp.value=""; scrollEnd(); }
});
document.addEventListener("click", e=>{
  const a=e.target.closest("#cliView [data-cd]"); if (a){ runCmd("cd "+a.dataset.cd); return; }
  const r=e.target.closest("#cliView [data-run]"); if (r){ runCmd(r.dataset.run); focusTerm(); return; }
  const c=e.target.closest("#cliView [data-cat]"); if (c){ runCmd("cat "+c.dataset.cat); return; }
  const f=e.target.closest("#cliView [data-fill]"); if (f){ const i=document.getElementById("termIn"); i.value=f.dataset.fill; i.focus(); return; }
  if (e.target.closest("#cliView [data-tab]")){ const i=document.getElementById("termIn"); complete(i); i.focus(); return; }
  if (e.target.closest("#termBody") && !window.getSelection().toString()) focusTerm();
});

setSrv = (orig=>function(){ const r=orig.apply(this, arguments); if (VIEW==="cli" && FS){ buildFS(); updPrompt(); } return r; })(setSrv);
