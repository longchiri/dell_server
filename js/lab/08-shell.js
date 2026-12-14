/* ---- 2. 리다이렉트(> >>) 와 별칭·환경변수·ssh·전원 꺼짐 처리 ---- */
function splitRedir(str){ let q=null;
  for (let i=0;i<str.length;i++){ const ch=str[i]; if (q){ if(ch===q) q=null; continue; } if (ch==='"'||ch==="'"){ q=ch; continue; }
    if (ch===">" && str[i-1]!=="2"){ const app=str[i+1]===">"; return {cmd:str.slice(0,i), app, path:tokenize(str.slice(i+(app?2:1)))[0]||""}; } }
  return null; }
runPipeline=(orig=>function(str){
  const r=splitRedir(str); if (!r) return orig(str);
  if (!r.path){ tprint("bash: 리다이렉트(>) 뒤에 파일 이름이 없습니다","terr"); return false; }
  const sv=CAP; CAP=[]; ERRF=false; let ok, html;
  try{ ok=orig(r.cmd); } finally { html=CAP; CAP=sv; }
  if (!ok){ html.forEach(h=>tprint(h,"terr")); }
  const notes=html.filter(h=>/class="tnote"/.test(h)), body=html.filter(h=>!/class="tnote"/.test(h));
  if (ok) notes.forEach(h=>tprint(h));
  const e=ufsWrite(normPath(r.path), htmlToLines(ok?body.join("\n"):"").join("\n"), r.app);
  if (e){ tprint(`bash: ${esc(e)}`,"terr"); return false; }
  ufsSave(); return ok;
})(runPipeline);
var SSH=false, SSH_HOST="";
var ALIAS=(()=>{ try{ return JSON.parse(localStorage.getItem("dellAlias"))||null; }catch(e){ return null; } })() || {ll:"ls -l", la:"ls -la"};
var ENV={USER:"engineer", HOME:"/home/engineer", SHELL:"/bin/bash", HOSTNAME:"dell-server", LANG:"ko_KR.UTF-8", PATH:"/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/opt/dell/srvadmin/sbin"};
const OFF_OK=["racadm","ipmitool","ssh","help","man","learn","hint","skip","clear","reset","history","explain","model","mode","gui","open","exit"];
exec1=(orig=>function(str){
  let t=str.trim();
  t=t.replace(/\$\{?([A-Za-z_]\w*)\}?/g,(m,k)=>k==="PWD"?nodePath(CWD):(k in ENV?ENV[k]:m));
  const f0=tokenize(t)[0]||"";
  if (ALIAS[f0] && !SSH) t=ALIAS[f0]+t.slice(t.indexOf(f0)+f0.length);
  const c=(tokenize(t)[0]||"").toLowerCase();
  if (SSH){ ERRF=false;
    if (/^(exit|quit|logout)$/.test(c)){ SSH=false; tprint(`Connection to ${esc(SSH_HOST)} closed.`); note("iDRAC SSH 에서 나와 서버 OS 셸로 돌아왔습니다."); return true; }
    if (c==="racadm") return orig(t);
    if (RAC[c]) return orig("racadm "+t);
    if (["clear","reset","learn","hint","skip","history","man","explain"].includes(c)) return orig(t);
    tprint("ERROR: Invalid subcommand specified.","terr"); note("iDRAC SSH(racadm&gt;&gt;) 안에서는 racadm 하위 명령만 됩니다 (앞의 racadm 은 생략 가능). 리눅스 명령은 exit 로 나간 뒤에 쓰세요."); return false; }
  if (SIM.power==="OFF" && c && !OFF_OK.includes(c)){ ERRF=false; tprint(`${esc(c)}: 서버 전원이 꺼져 있어 OS 가 응답하지 않습니다.`,"terr"); note("전원이 꺼져도 iDRAC 은 살아 있습니다. racadm serveraction powerup 이나 ipmitool power on 으로 켜세요."); return false; }
  return orig(t);
})(exec1);
CMDS.alias=function(args,raw){ const s=raw.replace(/^\s*alias\s*/,""); if(!s){ tprint(Object.entries(ALIAS).map(([k,v])=>`alias ${esc(k)}='${esc(v)}'`).join("<br>")); return; }
  const m=s.match(/^([\w.-]+)=(.*)$/); if(!m){ tprint(ALIAS[s]?`alias ${esc(s)}='${esc(ALIAS[s])}'`:`alias: ${esc(s)}: not found`, ALIAS[s]?"":"terr"); return; }
  ALIAS[m[1]]=tokenize(m[2]).join(" "); try{ localStorage.setItem("dellAlias", JSON.stringify(ALIAS)); }catch(e){} note(`이제 ${esc(m[1])} 만 쳐도 '${esc(ALIAS[m[1]])}' 가 실행됩니다. 자주 치는 긴 racadm 명령에 붙여 두면 편합니다.`); };
CMDS.unalias=a=>{ a.forEach(k=>delete ALIAS[k]); try{ localStorage.setItem("dellAlias", JSON.stringify(ALIAS)); }catch(e){} };
CMDS.env=()=>printLines(Object.entries(ENV).map(([k,v])=>`${k}=${v}`));
CMDS.printenv=CMDS.env;
CMDS.export=function(args){ args.forEach(a=>{ const m=a.match(/^(\w+)=(.*)$/); if(m) ENV[m[1]]=m[2]; }); if(!args.length) CMDS.env(); else note("echo $이름 으로 값을 쓸 수 있습니다. 예) export IDRAC=192.168.0.120 → ping $IDRAC"); };
CMDS.whoami=()=>tprint("engineer");
CMDS.id=()=>tprint("uid=1000(engineer) gid=1000(engineer) groups=1000(engineer),27(sudo)");
CMDS.groups=()=>tprint("engineer sudo");
CMDS.who=()=>tprint(`engineer pts/0        ${new Date().toISOString().slice(0,16).replace("T"," ")} (192.168.0.10)`);
CMDS.w=()=>{ CMDS.uptime([]); printLines(["USER     TTY      FROM             LOGIN@   IDLE   WHAT","engineer pts/0    192.168.0.10     09:00    0.00s  -bash"]); };
CMDS.type=a=>a.forEach(x=>tprint(ALIAS[x]?`${esc(x)} is aliased to '${esc(ALIAS[x])}'`:CMDS[x]?`${esc(x)} is /usr/bin/${esc(x)}`:`bash: type: ${esc(x)}: not found`));
CMDS.history=(orig=>function(a){ if (a[0]==="-c"){ HIST=[]; HPOS=0; try{ sessionStorage.setItem("dellHist","[]"); }catch(e){} tprint("입력 기록을 지웠습니다"); return; } orig(a); })(CMDS.history);
CMDS.sleep=()=>{};
CMDS.true=()=>{}; CMDS.false=()=>{ ERRF=true; };
CMDS.ssh=function(args){
  const t=args.filter(a=>!/^-/.test(a))[0]||""; const host=t.includes("@")?t.split("@")[1]:t, user=t.includes("@")?t.split("@")[0]:"engineer";
  if (!host){ tprint("usage: ssh [사용자@]호스트   예) ssh root@"+esc(IDRAC_IP()),"terr"); return; }
  if (host===IDRAC_IP() || /^idrac/i.test(host)){
    SSH=true; SSH_HOST=host;
    tprint(`<span class="tdim">${esc(user)}@${esc(host)}'s password: (연습 환경이라 암호 입력은 건너뜁니다)</span>`);
    printLines(["",`Connected to iDRAC (${host}) — PowerEdge ${MODEL()}`,"Type \"racadm help\" to get racadm subcommands. Type \"exit\" to quit."]);
    note("iDRAC 에 SSH 로 들어오면 racadm&gt;&gt; 프롬프트가 됩니다. 여기선 racadm 을 빼고 getsysinfo 처럼 하위 명령만 쳐도 됩니다. 나갈 땐 exit."); return; }
  if (/^(localhost|127\.0\.0\.1|dell-server)$/.test(host)){ tprint("이미 이 서버(dell-server)에 접속해 있습니다."); return; }
  tprint(`ssh: connect to host ${esc(host)} port 22: Connection timed out`,"terr"); note(`연습 환경에서는 iDRAC(${esc(IDRAC_IP())}) 로만 SSH 접속할 수 있습니다. 예) ssh root@${esc(IDRAC_IP())}`);
};
