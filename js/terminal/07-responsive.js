/* ---- 반응형: 메뉴 서랍 · 헤더 높이 ---- */
(function(){
  const hd=document.querySelector("header");
  hd.insertAdjacentHTML("afterbegin", `<button id="navBtn" aria-label="메뉴 열기" title="메뉴">☰</button>`);
  document.body.insertAdjacentHTML("beforeend", `<div id="navShade"></div>`);
  const setH=()=>document.documentElement.style.setProperty("--hdr", hd.offsetHeight+"px");
  setH(); if (window.ResizeObserver) new ResizeObserver(setH).observe(hd); window.addEventListener("resize", setH);
  document.addEventListener("click", e=>{
    if (e.target.closest("#navBtn")){ document.body.classList.toggle("nav-open"); return; }
    if (e.target.id==="navShade" || (e.target.closest("nav a, nav [data-go], nav [data-topic], nav [data-tsr]") && matchMedia("(max-width:900px)").matches)) document.body.classList.remove("nav-open");
  });
})();

/* ---- 화면 테마: 어두운 모드(기본) · 밝은 모드 ---- */
function setTheme(t){ t = t==="light" ? "light" : "dark";
  document.documentElement.classList.toggle("light", t==="light");
  try{ localStorage.setItem("dellTheme", t); }catch(e){}
  document.querySelectorAll(".theme button").forEach(b=>b.classList.toggle("on", b.dataset.theme===t)); }
(function(){ let t="dark"; try{ t=localStorage.getItem("dellTheme")||"dark"; }catch(e){}
  const mode=document.querySelector("header .mode");
  if (mode && !document.querySelector("header .theme")){ const d=document.createElement("div"); d.className="theme"; d.title="화면 밝기";
    d.innerHTML=`<button data-theme="dark" title="어두운 모드">☾ 다크</button><button data-theme="light" title="밝은 모드">☀ 라이트</button>`;
    d.addEventListener("click", e=>{ const b=e.target.closest("button[data-theme]"); if (b) setTheme(b.dataset.theme); });
    mode.after(d); }
  setTheme(t); })();
CMDS.theme=function(a){ const t=(a[0]||"").toLowerCase();
  if (t==="light"||t==="밝게"||t==="라이트"){ setTheme("light"); tprint("밝은 모드로 바꿨습니다. 되돌리려면 theme dark"); }
  else if (t==="dark"||t==="어둡게"||t==="다크"){ setTheme("dark"); tprint("어두운 모드로 바꿨습니다. 밝게 하려면 theme light"); }
  else tprint(`지금 화면: ${document.documentElement.classList.contains("light")?"밝은 모드":"어두운 모드"} — theme light | theme dark (오른쪽 위 ☾ 다크 · ☀ 라이트 버튼도 같음)`); };
