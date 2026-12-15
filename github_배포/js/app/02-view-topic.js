/* ===== 주제별 보기 렌더링 ===== */
function renderSection(s, idx){
  let h = `<section id="${s.id}" data-sec><h2><span class="num">${idx}</span>${s.t}</h2><p class="lead normal-only">${s.lead||""}</p>`;
  if (s.intro) h += `<div class="intro"><b class="t">이 장은 무엇인가요?</b>${s.intro}</div>`;
  if (s.table) h += tableHtml(s.table);
  if (s.items){
    h += `<div class="tbl"><table><tr><th style="width:21%">설정 항목</th><th style="width:29%">선택값</th><th>의미</th><th style="width:20%">권장</th><th style="width:9%">화면</th></tr>`;
    s.items.forEach(it=>{
      const opts = it.o.map(o=>`<span class="opt ${chipFor(o[3])}" title="${he(o[1])}">${o[0]}</span>`).join("");
      const sc = screenOf(it.n)[0];
      h += `<tr data-item data-text="${he((it.n+" "+it.k+" "+it.m).toLowerCase())}"><td class="name">${it.n}${it.k?`<span class="key">${it.k.split(",")[0]}</span>`:""}</td><td>${opts}</td><td>${it.m}</td><td>${it.r}</td><td>${sc?`<a class="golink" data-go="${sc.id}" data-sel="${he(it.n)}">위치 보기</a>`:""}</td></tr>`;
    });
    h += `</table></div><div class="cards">`;
    s.items.forEach(it=>{
      const scs = screenOf(it.n);
      const where = scs.length?`<div class="where">설정 위치: ${scs.map(sc=>`<a class="golink" data-go="${sc.id}" data-sel="${he(it.n)}">${pathText(sc)}</a>`).join(" / ")}</div>`:"";
      h += `<div data-item data-text="${he((it.n+" "+it.k+" "+it.m+" "+it.e).toLowerCase())}">${itemCard(it).replace('<div class="card">','<div class="card">'+where)}</div>`;
    });
    h += `</div>`;
  }
  if (s.extra){ h += `<h3 style="margin-top:20px">${s.extra.t}</h3>` + tableHtml(s.extra) + (s.extra.note?`<p class="notice" style="margin-top:10px">${s.extra.note}</p>`:""); }
  if (s.tables) s.tables.forEach(t=>{ if(t.t) h+=`<h3 style="margin-top:18px">${t.t}</h3>`; h+=tableHtml(t); });
  if (s.html) h += s.html;
  if (s.newbieExtra) h += `<div class="newbie-only" style="margin-top:14px">${s.newbieExtra}</div>`;
  return h + `</section>`;
}
function tableHtml(t){
  return `<table><tr>${t.h.map(x=>`<th>${x}</th>`).join("")}</tr>${t.rows.map(r=>`<tr data-item data-text="${r.join(" ").replace(/<[^>]+>/g,"").replace(/"/g,"").toLowerCase()}">${r.map((c,i)=>`<td${i===0?' class="name"':""}>${c}</td>`).join("")}</tr>`).join("")}</table>`;
}
document.getElementById("dyn").innerHTML = SECTIONS.map((s,i)=>renderSection(s,i+1)).join("");
