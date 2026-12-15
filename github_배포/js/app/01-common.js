/* ===== 공통 ===== */
const chipFor = g => g==="g"?"c-g":g==="a"?"c-a":g==="r"?"c-r":"";
const he = s => String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const GRADE = {r:["c-r","위험"],a:["c-a","검토"],g:["c-g","양호"],"":["c-b","참고"]};
let VIEW = "topic", CUR = "f2-main", SEL = null, VALS = {};
function itemCard(it, extraTop){
  return `<div class="card">${extraTop||""}<h3>${it.n}</h3>${it.k?`<div class="key">설정 파일 속성: ${it.k.split(",")[0]}</div>`:""}
    <div class="row"><span class="lbl what">이게 뭐예요?</span><div>${it.e}</div></div>
    ${it.a?`<div class="row"><span class="lbl ana">비유하면</span><div class="analogy">${it.a}</div></div>`:""}
    <div class="row"><span class="lbl">선택지별 의미</span><ul>${it.o.map(o=>`<li><span class="opt ${chipFor(o[3])}">${o[0]}</span> ${o[1]}</li>`).join("")}</ul></div>
    <div class="row"><span class="lbl pick">그래서 뭘 고르나요?</span><div>${it.p}</div></div>
    ${it.w?`<div class="row"><span class="lbl warn">잘못 건드리면</span><div class="warnbox">${it.w}</div></div>`:""}</div>`;
}
function screenOf(n){ return SCREENS.filter(s=>(s.items||[]).includes(n)); }
function pathText(s){ return ROOTS[s.root].t.replace(/ \(.*\)/,"")+" › "+s.path.join(" › "); }
