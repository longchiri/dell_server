/* ===================== 로드 진입점 ===================== */
async function handleFile(file){
  const say = (m,cls)=>{ document.querySelectorAll(".loadStatus").forEach(st=>{ st.innerHTML=m; st.className="loadStatus notice "+(cls||""); }); };
  try{
    say(`<b>${he(file.name)}</b> 읽는 중… (브라우저 안에서만 처리합니다)`);
    if (/\.zip$/i.test(file.name)){
      TSR = await loadTsrZip(file);
    } else {
      const text = await file.text();
      if (/<INSTANCE\s+CLASSNAME=/.test(text)) TSR = attrsOnlyTsr(file.name, text);
      else { document.getElementById("cfg").value = text; analyze(); setView("topic"); document.getElementById("analyzer").scrollIntoView(); say(`<b>${he(file.name)}</b> 해석 완료`); return; }
    }
    tsrAnalyze(); TPAGE="overview"; TSEL=null;
    say(`<b>${he(file.name)}</b> 읽기 완료 — 설정값 ${TSR.attrs.length}개, 로그 ${TSR.lc.length}건`);
    setView("tsr"); window.scrollTo(0,0);
  }catch(err){ say("읽기 실패: "+he(err.message||err),"err"); }
}
document.addEventListener("dragover", e=>{ e.preventDefault(); document.body.classList.add("dragging"); });
document.addEventListener("dragleave", e=>{ if(!e.relatedTarget) document.body.classList.remove("dragging"); });
document.addEventListener("drop", e=>{ e.preventDefault(); document.body.classList.remove("dragging"); const f=e.dataTransfer&&e.dataTransfer.files[0]; if(f) handleFile(f); });
document.addEventListener("change", e=>{ if(e.target.matches("input[type=file][data-load]") && e.target.files[0]) handleFile(e.target.files[0]); });
