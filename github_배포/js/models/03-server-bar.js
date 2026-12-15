/* ---- 화면 꾸미기: 서버 선택 바, 해당 없는 항목 표시, iDRAC10 표기 ---- */
function srvBar(){
  if (!SRV) return `<div class="srvbar"><span class="muted">서버 모델을 고르면(오른쪽 위 「서버 모델」) 그 세대·CPU에 없는 항목과 모델별 주의점이 표시됩니다. TSR·SCP 파일을 넣으면 자동으로 선택됩니다.</span> <a class="golink" data-topic="s-gen">세대별 차이 보기</a></div>`;
  const gi = GEN_INFO[SRV.gen];
  return `<div class="srvbar"><b>${he(srvLabel(SRV))}</b>${SRV.src==="tsr"?' <span class="chip c-b">TSR에서 자동 선택</span>':SRV.src==="scp"?' <span class="chip c-b">설정 파일에서 자동 선택</span>':""}
   <span class="muted">· ${FAM_INFO[SRV.fam]||""} · ${gi.mem} · PCIe ${gi.pcie} · ${gi.boss} · 부팅 ${gi.boot}</span>
   <a class="golink" data-topic="s-gen">세대별 차이</a>${SRV.fam==="XE"?' · <a class="golink" data-topic="s-xe">GPU 서버 점검</a>':""}</div>`;
}
function decorateRows(sel, attr){
  if (!SRV) return;
  document.querySelectorAll(sel).forEach(r=>{
    const x = genNote(r.getAttribute(attr));
    if (x && x.na){ r.classList.add("gen-na"); const l=r.querySelector(".sl"); if(l && !l.querySelector(".natag")) l.insertAdjacentHTML("beforeend",' <span class="natag">이 서버엔 없음</span>'); }
    else if (x){ const l=r.querySelector(".sl"); if(l && !l.querySelector(".gtag")) l.insertAdjacentHTML("beforeend",' <span class="gtag" title="이 서버 기준 안내 있음">'+SRV.gen+'G</span>'); }
  });
}
renderScreen = (orig=>function(){
  orig.apply(this, arguments);
  const v = document.getElementById("screenView");
  v.insertAdjacentHTML("afterbegin", srvBar());
  const top = v.querySelector(".scr-top");
  if (top && /Integrated Dell Remote Access Controller/.test(top.textContent) && SRV && SRV.idrac===10) top.firstChild.textContent = "Integrated Dell Remote Access Controller 10";
  const s = SCREENS.find(x=>x.id===CUR);
  if (s && s.root==="web" && SRV && SRV.idrac===10){
    const d = v.querySelector(".scr-desc");
    if (d) d.insertAdjacentHTML("beforeend", `<div class="gennote"><b>iDRAC10 화면 차이</b> 메뉴가 위쪽 가로 메뉴에서 <b>왼쪽 세로 메뉴</b>로 바뀌었습니다. 경로 이름(Configuration › BIOS Settings, Maintenance › Job Queue 등)은 대부분 같고, 고급 네트워크 설정은 <b>Connectivity</b> 아래로 옮겨졌습니다. 펌웨어 1.20.60.50 이후 화면이 새로 바뀌었으니 예전 즐겨찾기 주소 대신 iDRAC IP로 다시 접속하세요.</div>`);
  }
  decorateRows("#screenView .srow[data-row]","data-row");
})(renderScreen);
helpHtml = (orig=>function(s){ return orig.apply(this, arguments) + (SEL ? genNoteHtml(SEL) : ""); })(helpHtml);
topicHelp = (orig=>function(sec, nb){ return orig.apply(this, arguments) + (TOPIC_SEL && (sec.items||[]).some(x=>x.n===TOPIC_SEL) ? genNoteHtml(TOPIC_SEL) : ""); })(topicHelp);
tsrHelp = (orig=>function(nb){
  let h = orig.apply(this, arguments);
  const a = TSEL!=null && TSR && TSR.attrs[TSEL];
  if (a && a.hit) h += genNoteHtml(a.hit.it.n);
  return h;
})(tsrHelp);
renderTopic = (orig=>function(){
  orig.apply(this, arguments);
  const d = document.getElementById("dyn");
  d.querySelectorAll("section[id] > h2").forEach(h=>h.insertAdjacentHTML("afterend", srvBar()));
  decorateRows("#topic [data-titem]","data-titem");
})(renderTopic);
tsrAnalyze = (orig=>function(){
  const m = (typeof sysv==="function" && sysv("Model")) || (TSR && TSR.meta && TSR.meta.Model);
  const x = srvLookup(m);
  const r = orig.apply(this, arguments);   // 화면 트리(TSR.screens)를 먼저 만든 뒤 모델을 바꿔야 왼쪽 메뉴가 안 깨짐
  if (x) { SRV = {...x, src:"tsr"}; ROOTS.web.t = SRV.idrac===10?"iDRAC10 웹 화면":"iDRAC9 웹 화면"; srvShow(); }
  return r;
})(tsrAnalyze);
document.addEventListener("click", e=>{
  if (!e.target.closest("#run")) return;
  const t = (document.getElementById("cfg")||{}).value||"";
  const m = t.match(/<SystemConfiguration[^>]*\bModel="([^"]+)"/i) || t.match(/"Model"\s*:\s*"([^"]+)"/);
  if (m && srvLookup(m[1])) setSrv(m[1], "scp");
}, true);
