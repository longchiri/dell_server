/* ---- 검색형 서버 모델 선택 ---- */
function srvShow(){ const q=document.getElementById("srvQ"); if(q && document.activeElement!==q) q.value = SRV ? `${SRV.m} · ${SRV.gen}G · ${SRV.cpu}` : ""; }
const FAM_KO = {R:"랙",T:"타워",C:"멀티노드",MX:"블레이드 모듈형",XE:"GPU 가속기",XR:"엣지",HS:"클라우드"};
function srvHay(x){ return `${x.m} ${x.gen}g ${x.cpu} ${x.fam} ${FAM_KO[x.fam]||""} idrac${x.idrac} ${x.gen}세대`.toLowerCase(); }
var SRV_HI = 0;
function srvMatches(q){
  const t = q.toLowerCase().replace(/poweredge/g,"").split(/[\s·,]+/).filter(Boolean);
  const all = Object.values(MODELS).sort((a,b)=>b.gen-a.gen || a.m.localeCompare(b.m,"en",{numeric:true}));
  return t.length ? all.filter(x=>t.every(w=>srvHay(x).includes(w))) : all;
}
function srvList(open){
  const box=document.getElementById("srvList"), q=document.getElementById("srvQ"); if(!box||!q) return;
  if (!open){ box.hidden=true; return; }
  const list = srvMatches(q.value===(SRV?`${SRV.m} · ${SRV.gen}G · ${SRV.cpu}`:"")?"":q.value);
  SRV_HI = Math.min(SRV_HI, list.length);
  let h = `<div class="sopt ${SRV_HI===0?"hi":""}" data-srv="">전체 공통 <span class="muted">(선택 해제)</span></div>`, g=0;
  list.forEach((x,i)=>{ if(x.gen!==g){ g=x.gen; h+=`<div class="sgrp">${g}G · ${g>=17?"iDRAC10":"iDRAC9"}</div>`; }
    h+=`<div class="sopt ${SRV_HI===i+1?"hi":""} ${SRV&&SRV.m===x.m?"cur":""}" data-srv="${x.m}"><b>${x.m}</b><span class="muted">${x.cpu} · ${FAM_KO[x.fam]||x.fam}</span></div>`; });
  if (!list.length) h += `<div class="sgrp">"${he(q.value)}"에 맞는 모델이 없습니다</div>`;
  box.innerHTML=h; box.hidden=false;
  const hi=box.querySelector(".hi"); if(hi) hi.scrollIntoView({block:"nearest"});
}
document.addEventListener("focusin", e=>{ if(e.target.id==="srvQ"){ e.target.select(); SRV_HI=0; srvList(true); } });
document.addEventListener("input", e=>{ if(e.target.id==="srvQ"){ SRV_HI=1; srvList(true); } });
document.addEventListener("keydown", e=>{
  if (e.target.id!=="srvQ") return;
  const opts=[...document.querySelectorAll("#srvList .sopt")];
  if (e.key==="ArrowDown"||e.key==="ArrowUp"){ e.preventDefault(); SRV_HI=Math.max(0,Math.min(opts.length-1,SRV_HI+(e.key==="ArrowDown"?1:-1))); srvList(true); }
  else if (e.key==="Enter"){ e.preventDefault(); const o=opts[SRV_HI]; if(o){ e.target.blur(); setSrv(o.dataset.srv||null,"select"); srvList(false); } }
  else if (e.key==="Escape"){ e.target.blur(); srvList(false); srvShow(); }
});
document.addEventListener("mousedown", e=>{
  const o=e.target.closest("#srvList .sopt");
  if (o){ e.preventDefault(); document.getElementById("srvQ").blur(); setSrv(o.dataset.srv||null,"select"); srvList(false); return; }
  if (!e.target.closest(".srvpick")) { srvList(false); }
});
document.addEventListener("focusout", e=>{ if(e.target.id==="srvQ") setTimeout(()=>{ srvList(false); srvShow(); },120); });
