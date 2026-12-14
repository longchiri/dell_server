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
