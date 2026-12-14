/* ===================== 주제별 해설: 메뉴 + 목록 + 오른쪽 설명 ===================== */
var TOPIC_PAGE = "s-summary", TOPIC_SEL = null;
function topicRow(it, nb){
  const opts = it.o.filter(o=>o[2]!=="*"||it.o.length===1).map(o=>`<span class="opt ${chipFor(o[3])}">${o[0]}</span>`).join("");
  const vals = (typeof VALS!=="undefined" && VALS[it.n]) || [];
  const g = vals[0]&&vals[0].o ? (vals[0].o[3]||"") : null;
  const badge = vals.length ? `<span class="chip ${GRADE[g||""][0]}">내 서버: ${he(vals[0].v)||"(빈 값)"}</span>` : "";
  return `<div class="srow ${TOPIC_SEL===it.n?"sel":""}" data-item data-text="${he((it.n+" "+(it.k||"")+" "+it.m+" "+(it.e||"")).toLowerCase())}" data-titem="${he(it.n)}">
    <div class="sl">${it.n}${it.w?' <span class="warnmark" title="잘못 건드리면 위험">!</span>':""}${it.k?`<span class="key">${he(it.k.split(",")[0])}</span>`:""}</div>
    <div class="sv">${opts}</div><div class="sb">${badge}</div><div class="sd">${oneLine(it,nb)}</div></div>`;
}
function topicHelp(sec, nb){
  const it = TOPIC_SEL && (sec.items||[]).find(x=>x.n===TOPIC_SEL);
  if (!it) return `<div class="help-h">도움말</div><div class="muted">왼쪽 목록에서 항목을 누르면 여기에 설명이 나옵니다.${nb?" 신입모드에서는 비유·고르는 법·주의할 점까지 자세히 나옵니다.":""}</div>`;
  const scs = screenOf(it.n);
  const where = scs.length?`<div class="row"><span class="lbl">설정 위치</span> ${scs.map(sc=>`<a class="golink" data-go="${sc.id}" data-sel="${he(it.n)}">${pathText(sc)}</a>`).join(" / ")}</div>`:"";
  const vals = (typeof VALS!=="undefined" && VALS[it.n]) || [];
  const cur = vals.length?`<div class="row"><span class="lbl">내 서버 값</span><ul>${vals.map(v=>`<li><code>${he(v.v)||"(빈 값)"}</code> ${v.o?`— ${v.o[1]}`:""}</li>`).join("")}</ul></div>`:"";
  if (nb) return `<div class="help-h">도움말 — ${it.n}</div>${cur}${itemCard(it).replace(/^<div class="card">/,'<div class="card flat">')}${where}`;
  return `<div class="help-h">도움말 — ${it.n}</div>${it.k?`<div class="key">${he(it.k.split(",")[0])}</div>`:""}
    <p style="margin:6px 0"><b>무엇인가:</b> ${it.m}</p><p style="margin:6px 0"><b>권장:</b> ${it.r}</p>
    ${it.e?`<p class="muted" style="margin:6px 0">${it.e}</p>`:""}
    <div class="row"><span class="lbl">선택지별 의미</span><ul>${it.o.map(o=>`<li><span class="opt ${chipFor(o[3])}">${o[0]}</span> ${o[1]}</li>`).join("")}</ul></div>
    ${it.p?`<div class="row"><span class="lbl">고르는 법</span> ${it.p}</div>`:""}
    ${it.w?`<div class="warnbox" style="margin-top:8px">${it.w}</div>`:""}${cur}${where}`;
}
function renderSection(s, idx){
  const nb = document.body.classList.contains("newbie");
  let h = `<section id="${s.id}" data-sec><h2><span class="num">${idx}</span>${s.t}</h2><p class="lead normal-only">${s.lead||""}</p>`;
  if (s.intro) h += `<div class="intro"><b class="t">이 장은 무엇인가요?</b>${s.intro}</div>`;
  if (s.table) h += tableHtml(s.table);
  if (s.items){
    h += `<div class="scr-body topic-body"><div class="scr-rows">${s.items.map(it=>topicRow(it,nb)).join("")}</div><div class="scr-help topic-help">${topicHelp(s,nb)}</div></div>`;
  }
  if (s.extra){ h += `<h3 style="margin-top:20px">${s.extra.t}</h3>` + tableHtml(s.extra) + (s.extra.note?`<p class="notice" style="margin-top:10px">${s.extra.note}</p>`:""); }
  if (s.tables) s.tables.forEach(t=>{ if(t.t) h+=`<h3 style="margin-top:18px">${t.t}</h3>`; h+=tableHtml(t); });
  if (s.html) h += s.html;
  if (s.newbieExtra) h += `<div class="newbie-only" style="margin-top:14px">${s.newbieExtra}</div>`;
  return h + `</section>`;
}
function renderTopic(){
  document.getElementById("dyn").innerHTML = SECTIONS.map((s,i)=>renderSection(s,i+1)).join("");
  applyTopic();
}
function applyTopic(){
  if (!document.getElementById(TOPIC_PAGE)) TOPIC_PAGE="s-summary";
  document.querySelectorAll("#topic section[id]").forEach(sec=>sec.classList.toggle("cur", sec.id===TOPIC_PAGE));
}
function goTopic(id, sel){
  TOPIC_PAGE=id; TOPIC_SEL=sel||null;
  if (VIEW!=="topic") setView("topic");
  const q=document.getElementById("q"); if (q.value){ q.value=""; q.dispatchEvent(new Event("input")); }
  renderTopic(); buildNav(); window.scrollTo(0,0);
  if (sel){ const r=document.querySelector(`#topic [data-titem="${CSS.escape(sel)}"]`); if(r) r.scrollIntoView({block:"center"}); }
}
function topicNav(){
  const cnt = s => (s.items||[]).length;
  let nav = `<div class="grp">시작</div><a class="tree ${TOPIC_PAGE==="s-summary"?"on":""}" data-topic="s-summary">0. 한눈에 보기</a>`;
  let lastGrp="";
  SECTIONS.forEach((s,i)=>{
    if (s.grp!==lastGrp){ nav+=`<div class="grp">${s.grp}</div>`; lastGrp=s.grp; }
    nav += `<a class="tree ${TOPIC_PAGE===s.id?"on":""}" data-topic="${s.id}">${i+1}. ${s.t.replace(/^.*— /,"")}${cnt(s)?` <span class="cnt">${cnt(s)}</span>`:""}</a>`;
  });
  nav += `<div class="grp">도구</div><a class="tree ${TOPIC_PAGE==="analyzer"?"on":""}" data-topic="analyzer">★ 내 서버 설정 해석기</a>`;
  return nav;
}
document.addEventListener("click", e=>{
  const t=e.target.closest("[data-topic]"); if (t){ e.preventDefault(); goTopic(t.dataset.topic); return; }
  const r=e.target.closest("[data-titem]");
  if (r && !e.target.closest("a")){
    TOPIC_SEL=r.dataset.titem;
    const sec=r.closest("section"); const s=SECTIONS.find(x=>x.id===sec.id); const nb=document.body.classList.contains("newbie");
    sec.querySelectorAll("[data-titem]").forEach(x=>x.classList.toggle("sel", x===r));
    const hp=sec.querySelector(".topic-help"); hp.innerHTML=topicHelp(s,nb); hp.scrollTop=0;
    if (window.innerWidth<1200) hp.scrollIntoView({block:"nearest",behavior:"smooth"});
  }
}, true);

DESC.unshift({re:/#RAIDMode$/,n:"Software RAID 모드 (BIOS)",m:"BIOS의 소프트웨어 RAID(S150 등) 메타데이터 방식",e:"PERC(하드웨어 RAID)와 관계없는 항목입니다. 칩셋에 붙은 디스크를 소프트웨어 RAID로 쓸 때 어떤 OS 방식으로 묶을지 정합니다.",r:"소프트웨어 RAID를 안 쓰면 None"});
