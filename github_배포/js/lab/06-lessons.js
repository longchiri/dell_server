/* ---- 7. 단계별 실습 미션 ---- */
var LAB=(()=>{ try{ return JSON.parse(localStorage.getItem("dellLab"))||{}; }catch(e){ return {}; } })();
LAB.done=LAB.done||{}; if (LAB.explain===undefined) LAB.explain=true;
function labSave(){ try{ localStorage.setItem("dellLab", JSON.stringify(LAB)); }catch(e){} }
function scrPath(re){ const s=SCREENS.find(x=>x.root==="f2" && re.test(x.path[x.path.length-1])); if(!s||!FS) return "/setup"; const n=allNodes().find(x=>x.act&&x.act.type==="screen"&&x.act.id===s.id); return n?nodePath(n):"/setup"; }
const PROC=()=>scrPath(/^Processor Settings$/i);
const isCmd=(x,c)=>x.tk[0]===c, has=(x,...w)=>w.every(s=>x.tk.includes(s)), rac=(x,...w)=>x.tk[0]==="racadm" && w.every((s,i)=>(x.tk[i+1]||"").toLowerCase()===s.toLowerCase());
const LESSONS=[
 {t:"셸 첫걸음 — 위치 확인과 이동", s:[
  {g:"지금 있는 위치를 확인하세요", c:"pwd", ok:x=>isCmd(x,"pwd"), tip:"pwd(print working directory)는 현재 폴더 경로를 보여 줍니다. 서버에 SSH로 처음 들어가면 습관처럼 치는 명령입니다."},
  {g:"현재 폴더의 목록을 보세요", c:"ls", ok:x=>isCmd(x,"ls"), tip:"ls(list)는 폴더 안 내용을 보여 줍니다. 이름 뒤에 / 가 붙은 파란 이름은 폴더입니다."},
  {g:"setup 폴더로 들어가세요", c:"cd setup", ok:x=>x.cwd==="/setup", tip:"cd(change directory)로 폴더를 옮깁니다. 프롬프트가 ~/setup 으로 바뀐 것을 확인하세요."},
  {g:"한 단계 위 폴더로 돌아가세요", c:"cd ..", ok:x=>isCmd(x,"cd")&&x.tk[1]==="..", tip:".. 은 '바로 위 폴더', . 은 '지금 폴더'입니다. cd ../.. 처럼 두 단계도 갈 수 있습니다."},
  {g:"들어가지 않고 idrac 폴더 안만 보세요", c:"ls idrac", ok:x=>isCmd(x,"ls")&&x.tk.some(t=>/^idrac/.test(t)), tip:"ls 뒤에 경로를 주면 이동하지 않고 그 폴더 내용만 볼 수 있습니다."},
  {g:"setup 으로 갔다가 홈(맨 위)으로 바로 돌아오세요", c:"cd setup ; cd ~", ok:x=>/(^|[;&]\s*)cd(\s+~|\s+\/)?\s*$/.test(x.raw)&&x.cwd==="/", tip:"~ 는 홈 폴더입니다. cd 만 쳐도 홈으로 갑니다. ; 로 명령 두 개를 한 줄에 이어 쓸 수 있습니다."},
 ]},
 {t:"경로 · 자동완성 · 옵션", s:[
  {g:"절대경로로 Processor Settings 폴더에 한 번에 가세요", c:()=>"cd "+PROC(), ok:x=>x.cwd===PROC()&&/\//.test(x.raw), tip:"/ 로 시작하는 경로는 맨 위부터 적는 절대경로라 어디에 있든 같은 곳으로 갑니다."},
  {g:"Tab 자동완성: cd /setup/sy 까지만 치고 Tab 키(휴대폰은 Tab ⇥ 버튼)로 채운 뒤 Enter", c:"cd /setup/sy", ok:x=>isCmd(x,"cd")&&x.tab, tip:"Tab 은 이름을 끝까지 채워 줍니다. 후보가 여럿이면 Tab 을 두 번 눌러 목록을 봅니다. 오타를 줄이는 가장 좋은 습관입니다."},
  {g:"Processor Settings 폴더의 파일을 값까지 자세히 보세요 (ls -l)", c:()=>"ls -l "+PROC(), ok:x=>isCmd(x,"ls")&&x.tk.some(t=>/^-\w*l/.test(t)), tip:"-l(long) 옵션은 종류(d=폴더, -=파일)와 상세 정보를 보여 줍니다. 리눅스 명령은 대부분 - 로 시작하는 옵션을 붙입니다."},
  {g:"setup 아래 구조를 한눈에 보세요", c:"tree /setup", ok:x=>isCmd(x,"tree"), tip:"tree 는 폴더 구조를 나무 모양으로 보여 줍니다. 처음 보는 서버·폴더에서 지도를 그릴 때 씁니다."},
  {g:"직전에 있던 폴더로 되돌아가세요", c:"cd -", ok:x=>isCmd(x,"cd")&&x.tk[1]==="-", tip:"cd - 는 두 폴더를 왔다 갔다 할 때 편합니다."},
 ]},
 {t:"파일 읽기와 검색 — cat · find · grep · 파이프", s:[
  {g:"Processor Settings 폴더로 가서 파일 목록을 보세요", c:()=>"cd "+PROC()+" && ls", ok:x=>isCmd(x,"ls")&&x.cwd===PROC()||/&&\s*ls/.test(x.raw)&&x.cwd===PROC(), tip:"&& 는 앞 명령이 성공하면 뒤 명령을 이어서 실행합니다."},
  {g:"Logical Processor 항목 파일을 읽으세요", c:"cat logical-processor", ok:x=>isCmd(x,"cat")&&/Logical Processor/.test(x.out), tip:"cat 은 파일 내용을 출력합니다. 서버에서는 설정 파일·로그를 볼 때 가장 많이 씁니다. 카드 아래 racadm 명령은 눌러서 바로 쓸 수 있습니다."},
  {g:"이름에 raid 가 들어간 화면·항목을 찾으세요", c:"find raid", ok:x=>isCmd(x,"find"), tip:"find 는 '이름'으로 찾습니다."},
  {g:"setup 아래 모든 파일에서 'Disabled' 가 들어간 줄을 찾으세요", c:"grep -r Disabled /setup", ok:x=>isCmd(x,"grep")&&x.tk.some(t=>/^-\w*r/i.test(t)), tip:"grep 은 '내용'으로 찾고 -r 은 하위 폴더까지 다 뒤집니다. -i 를 더하면 대소문자를 무시합니다 (grep -ri)."},
  {g:"파이프: ls -l 결과에서 Enabled 인 줄만 걸러 보세요", c:"ls -l | grep Enabled", ok:x=>/\|\s*grep/.test(x.raw), tip:"| (파이프)는 앞 명령의 출력을 뒤 명령의 입력으로 넘깁니다. 긴 출력에서 원하는 줄만 볼 때 필수입니다."},
  {g:"16G 서버 모델이 몇 개인지 세어 보세요", c:"ls /models/16g | wc -l", ok:x=>/\|\s*wc/.test(x.raw), tip:"wc -l 은 줄 수를 셉니다. '몇 개인지'를 셀 때 grep -c 와 함께 자주 씁니다."},
 ]},
 {t:"racadm 첫걸음 — 조회", intro:"racadm 은 iDRAC 에 명령을 보내는 도구입니다. 서버 OS 안(로컬), iDRAC 에 SSH 로 들어가서, 또는 다른 PC에서 -r IP -u 사용자 -p 암호 로(원격) 씁니다. 지금 셸은 연습용 가상 iDRAC 에 연결돼 있어 무엇을 바꿔도 안전합니다.", s:[
  {g:"서버 기본 정보를 보세요", c:"racadm getsysinfo", ok:x=>rac(x,"getsysinfo"), tip:"모델·서비스태그·iDRAC IP·전원 상태를 한 번에 봅니다. 원격지원 요청 때 가장 먼저 보내는 정보입니다."},
  {g:"펌웨어 버전을 보세요", c:"racadm getversion", ok:x=>rac(x,"getversion"), tip:"펌웨어 업데이트 전후로 꼭 확인합니다."},
  {g:"BIOS 안의 그룹 목록을 보세요", c:"racadm get BIOS", ok:x=>rac(x,"get","bios"), tip:"속성 이름은 FQDD.그룹.속성 형식입니다. 그룹 → 속성 순서로 내려가며 찾습니다."},
  {g:"System Profile 그룹 전체 값을 보세요 (BIOS.Sys 까지 치고 Tab 을 눌러 보세요)", c:"racadm get BIOS.SysProfileSettings", ok:x=>rac(x,"get","bios.sysprofilesettings"), tip:"줄 앞 # 은 읽기 전용입니다. System Profile 이 Custom 이 아니면 아래 세부 항목 상당수가 # 로 잠깁니다."},
  {g:"Logical Processor(하이퍼스레딩) 속성 하나만 보세요", c:"racadm get BIOS.ProcSettings.LogicalProc", ok:x=>rac(x,"get","bios.procsettings.logicalproc"), tip:"속성 하나만 보면 출력이 짧아 스크립트에서 쓰기 좋습니다."},
  {g:"set 명령 사용법을 확인하세요", c:"racadm help set", ok:x=>rac(x,"help","set")||(isCmd(x,"man")&&/set/.test(x.raw)), tip:"모르는 하위 명령은 racadm help 하위명령 으로 바로 확인합니다."},
 ]},
 {t:"racadm 으로 BIOS 바꾸기 — set → jobqueue → 재부팅", s:[
  {g:"System Profile 을 성능 우선(PerfOptimized)으로 바꾸세요", c:"racadm set BIOS.SysProfileSettings.SysProfile PerfOptimized", ok:x=>rac(x,"set")&&/sysprofile$/i.test(x.tk[2]||"")&&/RAC1017/.test(x.out), tip:"BIOS 값은 set 만으로는 '대기(Pending)'일 뿐 아직 적용 전입니다."},
  {g:"다시 조회해서 Pending Value 를 확인하세요", c:"racadm get BIOS.SysProfileSettings.SysProfile", ok:x=>rac(x,"get")&&/Pending Value/.test(x.out), tip:"현재값 옆 (Pending Value=…) 가 '재부팅하면 바뀔 값'입니다."},
  {g:"설정 작업을 만들고 바로 재부팅하세요", c:"racadm jobqueue create BIOS.Setup.1-1 -r pwrcycle -s TIME_NOW", ok:x=>rac(x,"jobqueue","create")&&/RAC1024/.test(x.out), tip:"-r pwrcycle 은 즉시 전원 재시작, -s TIME_NOW 는 지금 실행입니다. -r 을 빼면 작업만 예약되고 다음 재부팅 때 적용됩니다. 곧 재부팅 화면이 지나갑니다."},
  {g:"작업이 Completed 될 때까지 진행 상태를 확인하세요 (↑ 키로 다시 실행)", c:"racadm jobqueue view", ok:x=>rac(x,"jobqueue","view")&&/Status=Completed[\s\S]*Configure|Configure[\s\S]*Status=Completed/.test(x.out)&&!/Status=Running/.test(x.out), tip:"실무에서는 Completed 를 확인하기 전에는 다른 set 이나 재부팅을 하지 않습니다. 작업이 꼬이는 가장 흔한 원인입니다."},
  {g:"바뀐 값을 확인하세요", c:"racadm get BIOS.SysProfileSettings.SysProfile", ok:x=>rac(x,"get")&&/SysProfile=PerfOptimized(?! \(Pending)/.test(x.out), tip:"set → jobqueue create → 재부팅 → Completed 확인 → get 확인. 이 다섯 단계가 BIOS 변경의 기본 순서입니다."},
 ]},
 {t:"iDRAC 설정 — 바로 적용되는 값", s:[
  {g:"iDRAC 네트워크 그룹 값을 보세요", c:"racadm get iDRAC.NIC", ok:x=>rac(x,"get","idrac.nic"), tip:"iDRAC 은 서버 OS 와 별개의 관리용 컴퓨터라 자기만의 네트워크가 있습니다."},
  {g:"iDRAC IP 설정 요약을 보세요", c:"racadm getniccfg", ok:x=>rac(x,"getniccfg"), tip:"IP·DHCP·Dedicated/공유 포트를 한 번에 봅니다."},
  {g:"NTP(시간 동기화)를 켜세요", c:"racadm set iDRAC.NTPConfigGroup.NTPEnable Enabled", ok:x=>rac(x,"set")&&/ntpenable$/i.test(x.tk[2]||"")&&/modified successfully/.test(x.out)&&!/RAC1017/.test(x.out), tip:"iDRAC 값은 BIOS 와 달리 jobqueue 없이 바로 적용됩니다."},
  {g:"NTP 서버 주소를 넣으세요", c:"racadm set iDRAC.NTPConfigGroup.NTP1 pool.ntp.org", ok:x=>rac(x,"set")&&/ntp1$/i.test(x.tk[2]||"")&&/modified successfully/.test(x.out), tip:"시간이 틀리면 로그 시각이 어긋나 장애 분석이 어려워집니다. 서버 설치 때 꼭 맞춥니다."},
  {g:"시간대를 서울로 바꾸세요", c:"racadm set iDRAC.Time.Timezone Asia/Seoul", ok:x=>rac(x,"set")&&/timezone$/i.test(x.tk[2]||"")&&/modified successfully/.test(x.out), tip:"값에 띄어쓰기가 있으면 \"따옴표\"로 감쌉니다."},
  {g:"기본 관리자 계정(2번)을 확인하세요", c:"racadm get iDRAC.Users.2", ok:x=>rac(x,"get","idrac.users.2"), tip:"Users 는 번호 칸이 여러 개인 그룹이라 번호를 붙입니다(racadm get iDRAC.Users 로 번호 목록 확인). 2번이 기본 root 계정이고, 암호는 ****** 로 가려져 나옵니다."},
 ]},
 {t:"전원 · 로그 · 스토리지 점검", s:[
  {g:"서버 전원 상태를 확인하세요", c:"racadm serveraction powerstatus", ok:x=>rac(x,"serveraction","powerstatus"), tip:"원격에서 서버를 다루기 전에 전원부터 확인합니다."},
  {g:"하드웨어 이벤트 로그(SEL)를 보세요", c:"racadm getsel", ok:x=>rac(x,"getsel"), tip:"SEL 은 전원·온도·메모리 같은 하드웨어 이벤트 기록입니다."},
  {g:"Critical 인 SEL 만 걸러 보세요", c:"racadm getsel | grep -i -B4 critical", ok:x=>rac(x,"getsel")&&/\|\s*grep/.test(x.raw), tip:"파이프 + grep -i 로 긴 로그에서 심각한 줄만 봅니다. (이 셸의 grep 은 -B 같은 앞뒤 줄 옵션은 무시합니다)"},
  {g:"Lifecycle 로그 최근 5건을 보세요", c:"racadm lclog view -n 5", ok:x=>rac(x,"lclog","view"), tip:"Lifecycle 로그에는 설정 변경·펌웨어·로그인 기록이 남습니다. 방금 바꾼 NTP 설정도 보입니다."},
  {g:"RAID 컨트롤러를 보세요", c:"racadm storage get controllers", ok:x=>rac(x,"storage","get","controllers"), tip:"이 이름(FQDD)이 RAID 작업의 대상 이름입니다."},
  {g:"물리 디스크 상태를 자세히 보세요", c:"racadm storage get pdisks -o", ok:x=>rac(x,"storage","get","pdisks")&&x.tk.includes("-o"), tip:"State 가 Online/Ready 가 아니거나 남은 수명(RemainingRatedWriteEndurance)이 낮으면 교체를 준비합니다."},
 ]},
 {t:"실전 응용 — 이어 쓰기 · 기록 · 걸러 보기", s:[
  {g:"전원 상태와 버전을 && 로 한 줄에 확인하세요", c:"racadm serveraction powerstatus && racadm getversion", ok:x=>/&&/.test(x.raw)&&/racadm/.test(x.raw), tip:"&& 로 이어 두면 앞이 실패했을 때 뒤가 실행되지 않아 안전합니다."},
  {g:"지금까지 입력한 명령 기록을 보세요", c:"history", ok:x=>isCmd(x,"history"), tip:"history 번호를 보고 !번호 로 그 명령을 다시 실행할 수 있습니다."},
  {g:"직전 명령을 그대로 다시 실행하세요", c:"!!", ok:x=>x.bang, tip:"!! 는 '방금 그 명령'입니다. sudo !! 처럼 앞에 붙여 쓰기도 합니다."},
  {g:"ProcSettings 에서 Enabled 인 속성이 몇 개인지 세어 보세요", c:"racadm get BIOS.ProcSettings | grep -c Enabled", ok:x=>/racadm\s+get/i.test(x.raw)&&/\|\s*grep\s+.*-\w*c|\|\s*grep[^|]*\|\s*wc/.test(x.raw), tip:"조회 → 걸러 보기 → 세기. 여러 서버 설정을 비교할 때 이 조합을 가장 많이 씁니다."},
  {g:"iDRAC SNMP 설정을 정렬해서 보세요", c:"racadm get iDRAC.SNMP | sort", ok:x=>/racadm\s+get\s+idrac\.snmp/i.test(x.raw)&&/\|\s*sort/.test(x.raw), tip:"sort 로 정렬하면 서버 두 대의 설정을 나란히 비교하기 쉬워집니다."},
 ]},
];
function labStep(){ if(!LAB.cur) return null; const L=LESSONS[LAB.cur[0]]; return L?L.s[LAB.cur[1]]:null; }
function exOf(st){ return typeof st.c==="function"?st.c():st.c; }
function renderMission(){
  const m=document.getElementById("termMission"); if(!m) return;
  const st=labStep(); if(!st){ m.hidden=true; m.innerHTML=""; return; }
  const [li,si]=LAB.cur, L=LESSONS[li];
  m.hidden=false;
  m.innerHTML=`<span class="tm-tag">미션 ${li+1}-${si+1}/${L.s.length}</span><span class="tm-goal">${esc(st.g)}</span>
    <span class="tm-act"><button class="tchip" data-hint>힌트</button><button class="tchip" data-run="skip">건너뛰기</button><button class="tchip" data-run="learn off">끝내기</button></span>`;
}
function labShowStep(){ const st=labStep(); if(!st) return; const [li,si]=LAB.cur;
  tprint(`<div class="tmis"><span class="th">[미션 ${li+1}-${si+1}]</span> ${esc(st.g)} <span class="tdim">(모르겠으면 hint)</span></div>`); renderMission(); }
var LAB_BANG=false;
function labAfter(raw, out, ok){
  const st=labStep(); if(!st) return;
  if (/^(learn|hint|skip)\b/.test(raw)) return;
  const tk=tokenize(((splitTop(raw,["|","&&",";"])[0]||{}).text||"").replace(/^\s*sudo\s+/,""));
  const x={raw, tk:[(tk[0]||"").toLowerCase(), ...tk.slice(1)], out, ok, cwd:nodePath(CWD), tab:USED_TAB, bang:LAB_BANG};
  let pass=false; try{ pass=!!st.ok(x); }catch(e){}
  USED_TAB=false; LAB_BANG=false;
  if (!pass) return;
  const [li,si]=LAB.cur; LAB.done[li+"-"+si]=1;
  tprint(`<div class="tsuc">✔ 미션 성공 — ${esc(st.tip)}</div>`);
  if (si+1<LESSONS[li].s.length){ LAB.cur=[li,si+1]; labSave(); labShowStep(); }
  else { const nx=li+1<LESSONS.length?li+1:null; LAB.cur=null; labSave(); renderMission();
    tprint(`<div class="tsuc"><b>레슨 ${li+1} 「${esc(LESSONS[li].t)}」 완료!</b> ${nx!=null?`다음: <span class="tlink" data-run="learn ${nx+1}">learn ${nx+1} — ${esc(LESSONS[nx].t)}</span>`:"모든 레슨을 마쳤습니다. 수고하셨습니다!"}</div>`); }
}
CMDS.learn=function(args){
  const a=(args[0]||"").toLowerCase();
  if (a==="off"||a==="stop"){ LAB.cur=null; labSave(); renderMission(); tprint("실습을 멈췄습니다. 이어 하려면 learn"); return; }
  if (a==="reset"){ LAB.done={}; LAB.cur=null; labSave(); SIM={set:{}, pend:{}, jobs:[], power:"ON", lc:[], selClr:false, seq:0}; simSave(); renderMission(); tprint("실습 진행 기록과 가상 서버 상태를 처음으로 돌렸습니다."); return; }
  if (/^\d+$/.test(a)){ const li=+a-1; if(!LESSONS[li]){ tprint(`learn: 레슨은 1~${LESSONS.length} 입니다`,"terr"); return; }
    LAB.cur=[li,0]; labSave(); const L=LESSONS[li];
    tprint(`<div class="tles"><span class="th">레슨 ${li+1}. ${esc(L.t)}</span>${L.intro?`<div class="tdim">${esc(L.intro)}</div>`:""}<div class="tdim">목표 명령을 직접 입력하면 다음 단계로 넘어갑니다. hint 를 치면 정답 명령이 입력칸에 채워집니다.</div></div>`);
    labShowStep(); return; }
  const total=LESSONS.reduce((s,L)=>s+L.s.length,0), done=Object.keys(LAB.done).length;
  tprint(`<span class="th">터미널 실습 — ${done}/${total} 단계 완료</span>`+LESSONS.map((L,i)=>{ const d=L.s.filter((_,j)=>LAB.done[i+"-"+j]).length;
    return `<div>${d===L.s.length?'<span class="tok">✔</span>':d?'<span class="twarn">◐</span>':'<span class="tdim">○</span>'} <span class="tlink" data-run="learn ${i+1}">learn ${i+1}</span>  ${esc(L.t)} <span class="tdim">(${d}/${L.s.length})</span></div>`; }).join("")
    + `<div class="tdim">learn 번호 로 시작 · learn off 멈춤 · learn reset 처음부터 · 가상 서버이므로 무엇을 바꿔도 안전합니다</div>`);
  if (LAB.cur) labShowStep();
};
CMDS.hint=function(){ const st=labStep(); if(!st){ tprint("진행 중인 미션이 없습니다. learn 으로 시작하세요.","terr"); return; }
  const ex=exOf(st); tprint(`<span class="tnote"># 힌트: <span class="tlink" data-fill="${esc(ex)}">${esc(ex)}</span> — 입력칸에 채웠습니다. Enter 를 누르세요.</span>`);
  setTimeout(()=>{ const i=document.getElementById("termIn"); if(i){ i.value=ex; i.focus(); } },0); };
CMDS.skip=function(){ const st=labStep(); if(!st){ tprint("진행 중인 미션이 없습니다.","terr"); return; }
  const [li,si]=LAB.cur; tprint(`<span class="tdim">건너뜀. 정답 예: ${esc(exOf(st))}</span>`);
  if (si+1<LESSONS[li].s.length){ LAB.cur=[li,si+1]; labSave(); labShowStep(); } else { LAB.cur=null; labSave(); renderMission(); tprint(`레슨 ${li+1} 끝. 다음은 learn ${li+2}`); } };
runCmd=(orig=>function(line, echo){ LAB_BANG=/^\s*!(!|\d+)\s*$/.test(line); try{ return orig.apply(this, arguments); } finally { USED_TAB=false; LAB_BANG=false; } })(runCmd);
document.addEventListener("click", e=>{ if (e.target.closest("#termMission [data-hint]")){ CMDS.hint(); scrollEnd(); } });
