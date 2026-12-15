/* ---- 초기화: 저장된 선택 복원 후 다시 그리기 ---- */
(function(){
  let saved = ""; try{ saved = localStorage.getItem("dellSrv")||""; }catch(e){}
  const box = document.querySelector("header .view");
  if (box) box.insertAdjacentHTML("beforebegin", `<div class="srvpick"><span class="srvlbl">서버 모델</span><div class="srvbox"><input id="srvQ" type="search" autocomplete="off" spellcheck="false" placeholder="모델 검색 (R760, 17G, XE, AMD)" aria-label="서버 모델 검색"><div id="srvList" class="srvlist" hidden></div></div></div>`);
  setSrv(saved || null, "select");
})();
