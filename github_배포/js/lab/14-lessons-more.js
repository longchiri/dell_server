/* ---- 8. 실습 레슨 추가 ---- */
const inHome=x=>x.cwd==="/"||x.cwd.startsWith("/work")||x.cwd.startsWith("/tmp");
LESSONS.push(
 {t:"서버 OS 기본 점검 — 처음 들어간 서버에서 치는 명령", s:[
  {g:"OS 와 커널 정보를 보세요", c:"uname -a", ok:x=>isCmd(x,"uname"), tip:"uname -a 는 커널 버전·아키텍처를 보여 줍니다. 드라이버·펌웨어 호환을 볼 때 먼저 확인합니다."},
  {g:"서버 모델과 OS 를 한 번에 보세요", c:"hostnamectl", ok:x=>isCmd(x,"hostnamectl"), tip:"Hardware Model 에서 어떤 PowerEdge 인지 OS 안에서도 확인할 수 있습니다."},
  {g:"서비스태그(시리얼)를 OS 에서 확인하세요", c:"dmidecode -s system-serial-number", ok:x=>isCmd(x,"dmidecode"), tip:"Dell 기술지원·보증 조회에 쓰는 서비스태그를 iDRAC 없이도 볼 수 있습니다."},
  {g:"디스크 사용량을 읽기 쉽게 보세요", c:"df -h", ok:x=>isCmd(x,"df")&&x.tk.some(t=>/h/.test(t)&&/^-/.test(t)), tip:"Use% 가 90% 를 넘는 파일시스템이 있으면 로그 정리나 증설을 검토합니다."},
  {g:"메모리 사용량을 보세요", c:"free -h", ok:x=>isCmd(x,"free"), tip:"available 이 실제로 더 쓸 수 있는 메모리입니다."},
  {g:"CPU 스레드 구성만 걸러 보세요", c:"lscpu | grep -i thread", ok:x=>isCmd(x,"lscpu"), tip:"Thread(s) per core 가 2 면 BIOS Logical Processor(하이퍼스레딩)가 켜져 있다는 뜻입니다."},
  {g:"OS 네트워크 주소를 보세요", c:"ip a", ok:x=>isCmd(x,"ip")||isCmd(x,"ifconfig"), tip:"OS IP 와 iDRAC IP 는 다릅니다. 장애 때 OS 가 안 되면 iDRAC IP 로 들어가 콘솔을 봅니다."},
  {g:"iDRAC 이 네트워크로 응답하는지 확인하세요", c:()=>"ping -c 3 "+IDRAC_IP(), ok:x=>isCmd(x,"ping"), tip:"ping 이 안 되면 케이블·VLAN·IP 설정부터 의심합니다."},
 ]},
 {t:"파일 만들고 다루기 — 점검 결과를 파일로 남기기", s:[
  {g:"홈 폴더로 가세요", c:"cd ~", ok:x=>x.cwd==="/", tip:"설정 해설 폴더는 읽기 전용이고, 홈(~)과 /tmp 에는 자유롭게 만들 수 있습니다."},
  {g:"work 폴더를 만드세요", c:"mkdir work", ok:x=>isCmd(x,"mkdir")&&x.ok, tip:"mkdir -p a/b/c 처럼 하면 중간 폴더까지 한 번에 만듭니다."},
  {g:"work 폴더로 들어가세요", c:"cd work", ok:x=>x.cwd!=="/"&&!!walkAbs(x.cwd)&&walkAbs(x.cwd).udir, tip:"프롬프트 경로가 바뀐 것을 확인하세요."},
  {g:"서버 정보를 화면 대신 파일로 저장하세요", c:"racadm getsysinfo > sysinfo.txt", ok:x=>/>/.test(x.raw)&&x.ok, tip:"> 는 출력을 파일로 보냅니다. 같은 이름이 있으면 덮어쓰니 주의하세요. 덧붙이려면 >>."},
  {g:"저장한 파일에서 서비스태그 줄만 찾으세요", c:"grep -i \"service tag\" sysinfo.txt", ok:x=>isCmd(x,"grep")&&x.ok&&/Service Tag/i.test(x.out), tip:"띄어쓰기가 있는 단어는 \"따옴표\"로 감쌉니다."},
  {g:"메모를 한 줄 덧붙여 기록하세요", c:"echo \"점검자: engineer\" >> sysinfo.txt", ok:x=>/>>/.test(x.raw)&&x.ok, tip:">> 는 기존 내용 뒤에 덧붙입니다. 점검 기록을 쌓을 때 씁니다."},
  {g:"백업 복사본을 만들고 목록을 확인하세요", c:"cp sysinfo.txt backup.txt && ls -l", ok:x=>/cp\s/.test(x.raw)&&x.ok, tip:"설정을 바꾸기 전에 원본을 복사해 두는 습관이 사고를 막습니다."},
  {g:"백업 파일을 지우세요", c:"rm backup.txt", ok:x=>isCmd(x,"rm")&&x.ok, tip:"리눅스 rm 은 휴지통이 없습니다. 지우기 전에 ls 로 이름을 한 번 더 확인하세요."},
 ]},
 {t:"ipmitool · iDRAC SSH · 재부팅으로 설정 적용", s:[
  {g:"IPMI 로 전원 상태를 보세요", c:"ipmitool power status", ok:x=>isCmd(x,"ipmitool"), tip:"ipmitool 은 IPMI 표준 도구라 Dell 외 서버에서도 그대로 씁니다."},
  {g:"온도 센서만 보세요", c:"ipmitool sdr type Temperature", ok:x=>isCmd(x,"ipmitool")&&/sdr|sensor/i.test(x.raw), tip:"Inlet Temp 는 서버실 냉방 상태를 보여 줍니다."},
  {g:"iDRAC 에 SSH 로 접속하세요", c:()=>"ssh root@"+IDRAC_IP(), ok:x=>SSH, tip:"프롬프트가 racadm>> 로 바뀌었습니다. 이제 iDRAC 안입니다."},
  {g:"iDRAC 안에서 racadm 없이 하위 명령만 쳐 보세요", c:"getsysinfo", ok:x=>SSH&&/getsysinfo|getversion|get\s/i.test(x.raw), tip:"iDRAC SSH 안에서는 racadm 을 생략할 수 있습니다."},
  {g:"iDRAC 에서 나오세요", c:"exit", ok:x=>!SSH&&/exit|quit|logout/.test(x.raw), tip:"다시 서버 OS 셸입니다."},
  {g:"하이퍼스레딩을 끄도록 BIOS 값을 바꾸세요", c:"racadm set BIOS.ProcSettings.LogicalProc Disabled", ok:x=>/logicalproc/i.test(x.raw)&&/RAC1017/.test(x.out), tip:"아직 대기(Pending)입니다."},
  {g:"재부팅 없이 작업만 예약하세요 (-r 없이)", c:"racadm jobqueue create BIOS.Setup.1-1", ok:x=>/jobqueue\s+create/i.test(x.raw)&&/RAC1024/.test(x.out)&&!/-r\s/.test(x.raw), tip:"작업이 Scheduled 상태로 다음 재부팅을 기다립니다. 업무 시간에 걸어 두고 점검 시간에 재부팅할 때 이렇게 합니다."},
  {g:"OS 에서 재부팅하세요 — 부팅 중 BIOS 작업이 적용되는 걸 지켜보세요", c:"reboot", ok:x=>/^(reboot|shutdown|init|systemctl)$/.test(x.tk[0])&&/reboot|-r|6/.test(x.raw), tip:"OS 에서 reboot 해도 예약된 iDRAC 작업은 부팅 중(Lifecycle Controller)에 실행됩니다."},
  {g:"OS 에서 스레드 수가 바뀌었는지 확인하세요", c:"lscpu | grep -i thread", ok:x=>isCmd(x,"lscpu")&&/Thread\(s\) per core:\s+1/.test(x.out), tip:"수료! BIOS 설정(racadm set) → 작업 예약(jobqueue) → 재부팅 → OS 에서 결과 확인(lscpu)까지, 실제 서버 작업 흐름을 끝까지 해 보셨습니다."},
 ]}
);
labAfter=(orig=>function(raw,out,ok){ const before=LAB.cur?LAB.cur.join("-"):null; orig(raw,out,ok);
  if (before && (!LAB.cur || LAB.cur.join("-")!==before)){ const els=[...term().querySelectorAll(".tsuc")]; const h=els.slice(-2).map(e=>e.outerHTML).join(""); LAST_SUC={t:Date.now(), h}; } })(labAfter);
