/* ===== 목차 ===== */
function buildNav(){
  if (VIEW==="tsr"){ buildTsrNav(); return; }
  const q = (document.getElementById("q").value||"").trim().toLowerCase();
  let nav = "";
  if (VIEW==="topic"){
    nav += topicNav();
  } else {
    Object.keys(ROOTS).forEach(rk=>{
      nav += `<div class="grp">${ROOTS[rk].t}</div>`;
      let prev = [];
      SCREENS.filter(s=>s.root===rk).forEach(s=>{
        const text = (s.path.join(" ")+" "+(s.items||[]).join(" ")).toLowerCase();
        if (q && !text.includes(q)) return;
        s.path.slice(0,-1).forEach((p,i)=>{ if(prev[i]!==p){ nav+=`<div class="tree-h" style="padding-left:${10+i*12}px">${p}</div>`; prev=prev.slice(0,i); prev[i]=p; } });
        prev = s.path.slice(0,-1);
        const cnt = (s.items||[]).filter(n=>VALS[n]).length;
        nav += `<a class="tree ${s.id===CUR?"on":""}" data-go="${s.id}" style="padding-left:${10+(s.path.length-1)*12}px">${s.path[s.path.length-1]}${cnt?` <span class="cnt">${cnt}</span>`:""}</a>`;
      });
    });
  }
  document.getElementById("nav").innerHTML = nav;
}

/* ===== 보기·모드 전환 ===== */
function setView(v){
  VIEW=v; document.body.classList.toggle("view-screen", v==="screen"); document.body.classList.toggle("view-tsr", v==="tsr");
  document.querySelectorAll(".view button").forEach(b=>b.classList.toggle("on", b.dataset.view===v));
  if (v==="screen") renderScreen(); if (v==="tsr") renderTsr(); if (v==="topic") applyTopic();
  buildNav();
}
function setMode(m){
  document.body.classList.toggle("newbie", m==="newbie");
  document.querySelectorAll(".mode button").forEach(b=>b.classList.toggle("on", b.dataset.mode===m));
  try{localStorage.setItem("dellMode", m);}catch(e){}
  if (lastResult) renderResult(lastResult);
  if (VIEW==="screen") renderScreen();
  if (VIEW==="tsr") renderTsr();
  renderTopic();
}
let lastResult = null;
document.addEventListener("click",e=>{
  const g = e.target.closest("[data-go]"); if (g){ e.preventDefault(); goScreen(g.dataset.go, g.dataset.sel); return; }
  if (e.target.closest("[data-goto-analyzer]")){ goTopic("analyzer"); return; }
  const row = e.target.closest("[data-row]"); if (row){ SEL=row.dataset.row; renderScreen(); const r=document.querySelector(`#screenView [data-row="${CSS.escape(SEL)}"]`); if(r) r.scrollIntoView({block:"nearest"}); if (window.innerWidth<1200) document.getElementById("scrHelp").scrollIntoView({block:"nearest",behavior:"smooth"}); return; }
  const a=e.target.closest('a[href^="#"]'); if(a){ const t=document.getElementById(a.getAttribute("href").slice(1)); if(t){e.preventDefault(); if(t.matches("#topic section[id]")){ goTopic(t.id); } else { if(VIEW!=="topic") setView("topic"); t.scrollIntoView({behavior:"smooth"}); }} }
});
document.querySelectorAll(".mode button").forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
document.querySelectorAll(".view button").forEach(b=>b.onclick=()=>{ setView(b.dataset.view); window.scrollTo(0,0); });
const __baseInit=()=>{ setMode(location.hash==="#newbie"?"newbie":location.hash==="#normal"?"normal":(()=>{try{return localStorage.getItem("dellMode")||"normal"}catch(e){return "normal"}})()); setView(location.hash==="#topic"?"topic":location.hash==="#tsr"?"tsr":"screen"); };
if (document.readyState==="loading") document.addEventListener("DOMContentLoaded", __baseInit); else queueMicrotask(__baseInit);

// 검색
document.getElementById("q").addEventListener("input", e=>{
  const q = e.target.value.trim().toLowerCase();
  document.body.classList.toggle("searching", !!q);
  document.querySelectorAll("#topic [data-item]").forEach(el=>el.classList.toggle("hidden", !!q && !el.dataset.text.includes(q)));
  document.querySelectorAll("section[data-sec]").forEach(sec=>{
    const any = [...sec.querySelectorAll("[data-item]")].some(el=>!el.classList.contains("hidden"));
    sec.classList.toggle("hidden", !!q && !any && !sec.textContent.toLowerCase().includes(q));
  });
  if (VIEW==="screen") buildNav();
});
