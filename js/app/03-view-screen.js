/* ===== 설정 화면 보기 ===== */
function renderScreen(){
  const s = SCREENS.find(x=>x.id===CUR) || SCREENS[0];
  const root = ROOTS[s.root];
  const nb = document.body.classList.contains("newbie");
  let h = `<div class="scr root-${s.root}">
   <div class="scr-top">${s.root==="f2"?"System Setup":s.root==="web"?"Integrated Dell Remote Access Controller 9":"Operating System"}<span class="scr-mark">PowerEdge</span></div>
   <div class="scr-crumb">${s.root==="f2"?"":`<span>${root.t}</span> › `}${s.path.map((p,i)=>i===s.path.length-1?`<b>${p}</b>`:`<span>${p}</span>`).join(" › ")}</div>
   <div class="scr-desc">${s.desc}${nb?`<div class="how"><b>들어가는 법</b> ${root.how}</div>`:""}</div>`;
  if (s.info) h += `<div class="scr-info">${s.info}</div>`;
  h += `<div class="scr-body">`;
  if (s.items){
    h += `<div class="scr-rows">`;
    s.items.forEach(n=>{
      const it = findItem(n); if(!it) return;
      const vals = VALS[n]||[];
      const cur = vals[0];
      const isFree = it.o.length===1 && it.o[0][2]==="*";
      let ctrl;
      if (isFree || !it.o.some(o=>o[2]!=="*")) ctrl = `<span class="fld">${cur?he(cur.v)||"(빈 값)":"—"}</span>`;
      else ctrl = it.o.filter(o=>o[2]!=="*"||(cur&&cur.o&&cur.o[0]===o[0])).map(o=>{ const on = cur && cur.o && cur.o[0]===o[0]; return `<span class="rad ${on?"on "+chipFor(o[3]):""}">${on?"●":"○"} ${o[0]}</span>`; }).join("");
      if (cur && !cur.o && !isFree) ctrl += `<span class="fld">${he(cur.v)}</span>`;
      const g = cur&&cur.o?(cur.o[3]||""):null;
      const badge = cur?`<span class="chip ${GRADE[g||""][0]}">${vals.length>1?`${vals.length}개 · `:""}${GRADE[g||""][1]}</span>`:"";
      h += `<div class="srow ${SEL===n?"sel":""}" data-row="${he(n)}"><div class="sl">${n}${it.w?' <span class="warnmark" title="잘못 건드리면 위험">!</span>':""}</div><div class="sv">${ctrl}</div><div class="sb">${badge}</div><div class="sd">${oneLine(it,nb)}</div></div>`;
    });
    h += `</div>`;
  }
  h += `<div class="scr-help" id="scrHelp">${helpHtml(s)}</div></div></div>`;
  const nv = Object.keys(VALS).length;
  h = `<div class="scr-bar">${nv?`<span class="chip c-b">내 서버 값 ${nv}개 항목 반영 중</span>`:`<span class="muted">해석기에 설정 파일을 넣으면 이 화면에 <b>내 서버의 실제 값</b>이 ● 로 표시됩니다.</span>`} <button class="btn" data-goto-analyzer>${nv?"설정 파일 다시 넣기":"설정 파일 넣기"}</button></div>` + h;
  document.getElementById("screenView").innerHTML = h;
  document.querySelectorAll("#screenView [data-go]").forEach(b=>{ const t=SCREENS.find(x=>x.id===b.dataset.go); if(t && b.tagName==="BUTTON") b.textContent=t.path[t.path.length-1]; });
}
function helpHtml(s){
  const nb = document.body.classList.contains("newbie");
  if (!SEL) return `<div class="help-h">도움말</div><div class="muted">${s.items?"항목을 누르면 여기에 설명이 나옵니다.":"이 화면은 정보 확인용입니다."}</div>`;
  const it = findItem(SEL); const vals = VALS[SEL]||[];
  let cur = "";
  if (vals.length){
    cur = `<div class="row"><span class="lbl">내 서버 값</span><ul>${vals.map(v=>`<li><code>${he(v.v)||"(빈 값)"}</code> ${v.o?`— ${v.o[1]}`:""} <span class="key">${he(v.ctx?v.ctx+" · ":"")}${he(v.k)}</span></li>`).join("")}</ul></div>`;
  }
  const others = screenOf(SEL).filter(x=>x.id!==CUR);
  const also = others.length?`<div class="row muted">같은 항목이 있는 다른 화면: ${others.map(x=>`<a class="golink" data-go="${x.id}" data-sel="${he(SEL)}">${pathText(x)}</a>`).join(" / ")}</div>`:"";
  if (nb) return `<div class="help-h">도움말 — ${it.n}</div>${cur}${itemCard(it).replace(/^<div class="card">/,'<div class="card flat">')}${also}`;
  return `<div class="help-h">도움말 — ${it.n}</div>${it.k?`<div class="key">${it.k.split(",")[0]}</div>`:""}
    <p style="margin:6px 0">${it.m}. <b>권장:</b> ${it.r}</p>
    <div>${it.o.map(o=>`<span class="opt ${chipFor(o[3])}" title="${he(o[1])}">${o[0]}</span>`).join("")}</div>
    ${it.w?`<div class="warnbox" style="margin-top:8px">${it.w}</div>`:""}${cur}${also}`;
}
function goScreen(id, sel){ CUR=id; SEL=sel||null; setView("screen"); renderScreen(); buildNav(); const r=document.querySelector(`#screenView [data-row="${CSS.escape(sel||"")}"]`); if(r) r.scrollIntoView({block:"center"}); else window.scrollTo(0,0); }
