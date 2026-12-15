/* ---- Tab 자동완성 ---- */
var LASTTAB=null;
var USED_TAB=false;
const NOFILE_TAB=/^(sudo\s+)?(omreport|omconfig|ipmitool|systemctl|service|curl|dcismcfg|dmidecode|dmesg|free|lscpu|lspci|lsblk|uname|uptime|hostname|hostnamectl|ifconfig|ip|ethtool|ping|iperf3|top|ps|w|who|whoami|id|date|edac-util|neofetch|stress-ng|memtester|killall|pkill|journalctl|halt|poweroff|reboot|shutdown|sleep|invoke-\S+|srvadmin-services\.sh)\s/i;
const TAB_NOTED={};
function tabList(items, mk){   // bash 처럼: 이름순 정렬, 가장 긴 이름+2칸 폭, 위→아래로 채우는 열
  const names=items.slice().sort((a,b)=>a.show<b.show?-1:a.show>b.show?1:0), w=Math.max(...names.map(x=>x.show.length))+2;
  const W=Math.max(30,Math.floor(((term()&&term().clientWidth)||640)/8.6)), cols=Math.max(1,Math.floor(W/w)), rows=Math.ceil(names.length/cols), L=[];
  for (let r=0;r<rows;r++){ let line=""; for (let c=0;c<cols;c++){ const x=names[c*rows+r]; if(!x) continue; const last=!names[(c+1)*rows+r]; line+=mk(x)+(last?"":" ".repeat(w-x.show.length)); } L.push(line); }
  return `<pre class="tpre">${L.join("\n")}</pre>`; }
function complete(inp){
  USED_TAB=true;
  const v=inp.value, sp=v.lastIndexOf(" "), head=v.slice(0,sp+1), word=v.slice(sp+1);
  let cands=[];
  if (/^(sudo\s+)?racadm\s/i.test(v) && typeof racComplete==="function") cands = racComplete(v, word);
  else if (/^(man|help)\s/i.test(v)) cands = Object.keys(CMDS).filter(c=>c.startsWith(word.toLowerCase())).map(c=>({full:c, show:c}));
  else if (sp<0) cands = Object.keys(CMDS).filter(c=>c.startsWith(word.toLowerCase())).map(c=>({full:c+" ", show:c}));
  else if (/^model\s/i.test(v)) cands = srvMatches(word).slice(0,60).map(x=>({full:x.m.toLowerCase(), show:x.m}));
  else if (NOFILE_TAB.test(v)) {   // 실제 bash: 이 명령들은 Tab 완성 규칙이 없다 → 하위 명령 목록이 뜨지 않음
    const c=v.trim().split(/\s+/)[0].toLowerCase(); if (!TAB_NOTED[c]){ TAB_NOTED[c]=1; note(`${esc(c)} 에서는 Tab 으로 하위 명령이 채워지지 않습니다(실제 서버도 같음). 사용법은 ${/^om/.test(c)?esc(c)+" -?":"man "+esc(c)} 로 확인하세요.`); scrollEnd(); }
    return; }
  else if (/^(find|search)\s/i.test(v)) { const all=[]; SECTIONS.forEach(s=>(s.items||[]).forEach(it=>all.push(it.n))); const w=v.slice(v.indexOf(" ")+1).toLowerCase(); cands=all.filter(n=>n.toLowerCase().startsWith(w)).map(n=>({full:n, show:n, whole:true})); }
  else {
    const slash=word.lastIndexOf("/"), dirPart=word.slice(0,slash+1), base=word.slice(slash+1).toLowerCase();
    const dir = dirPart ? resolvePath(dirPart) : CWD;
    if (dir) cands = dir.kids.filter(k=>k.name.startsWith(base)).map(k=>({full:dirPart+k.name+(k.kids.length?"/":""), show:k.name+(k.kids.length?"/":"")}));
    if (!cands.length && word) cands = fuzzy(v.slice(v.indexOf(" ")+1).split(/[\s/]+/)).slice(0,10).map(x=>({full:nodePath(x.n), show:nodePath(x.n), whole:true}));
  }
  if (!cands.length) return;
  const set = (txt, whole)=>{ inp.value = (whole && sp>=0 ? v.slice(0,v.indexOf(" ")+1) : head) + txt; };
  if (cands.length===1){ set(cands[0].full, cands[0].whole); LASTTAB=0; return; }
  const pre = cands.map(c=>c.full).reduce((a,b)=>{ let i=0; while(i<a.length&&a[i]===b[i]) i++; return a.slice(0,i); });
  const cur = cands[0].whole ? v.slice(v.indexOf(" ")+1) : word;
  if (pre.length>cur.length){ set(pre, cands[0].whole); return; }
  if (LASTTAB===v || cands[0].whole){ tprint(promptStr()+esc(v),"tin"); tprint(cands[0].whole ? `<div class="tgrid">${cands.slice(0,60).map(c=>`<div><span class="tlink" data-fill="${esc((sp>=0?v.slice(0,v.indexOf(" ")+1):head)+c.full)}">${esc(c.show)}</span></div>`).join("")}</div>`
      : tabList(cands.slice(0,100), c=>`<span class="tlink" data-fill="${esc(head+c.full)}">${esc(c.show)}</span>`)); scrollEnd(); LASTTAB=0; }
  else LASTTAB=v;
}
