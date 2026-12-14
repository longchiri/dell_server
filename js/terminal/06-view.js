/* ---- 보기 전환에 CLI 추가 ---- */
setView = (orig=>function(v){
  document.body.classList.toggle("view-cli", v==="cli");
  if (v==="cli"){
    VIEW="cli"; document.body.classList.remove("view-screen","view-tsr");
    document.querySelectorAll(".view button").forEach(b=>b.classList.toggle("on", b.dataset.view==="cli"));
    renderCli(); setTimeout(focusTerm,0); return;
  }
  return orig.apply(this, arguments);
})(setView);
(function(){
  document.getElementById("main").insertAdjacentHTML("afterbegin", `<div id="cliView"></div>`);
  const vb=document.querySelector("header .view");
  vb.insertAdjacentHTML("afterbegin", `<button data-view="cli" title="CLI 메인 화면">&gt;_ 터미널</button>`);
  vb.querySelector('[data-view="cli"]').onclick=()=>{ setView("cli"); window.scrollTo(0,0); };
  if (!location.hash || location.hash==="#cli") (document.readyState==="loading"?document.addEventListener("DOMContentLoaded",()=>setView("cli")):queueMicrotask(()=>setView("cli")));  /* 실습 모듈(part_lab)이 다 읽힌 뒤 시작 */
})();
