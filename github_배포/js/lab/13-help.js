/* ---- 7. 설명서·도움말 보강 ---- */
Object.assign(MAN,{
  mkdir:["mkdir [-p] <폴더>","폴더를 만듭니다. -p 는 중간 폴더까지 한 번에. 홈(~)·/tmp·직접 만든 폴더 안에서만 됩니다.","mkdir work\nmkdir -p /tmp/check/2026"],
  rm:["rm [-r] [-f] <파일|폴더>","지웁니다. 폴더는 -r. 리눅스 rm 은 휴지통이 없어 되돌릴 수 없습니다.","rm memo.txt\nrm -r work"],
  cp:["cp <원본> <대상>","파일을 복사합니다. 설정 항목 파일도 내 폴더로 복사할 수 있습니다.","cp sysinfo.txt backup.txt"],
  mv:["mv <원본> <대상>","파일을 옮기거나 이름을 바꿉니다.","mv memo.txt note.txt"],
  echo:["echo <내용> [> 파일 | >> 파일]","글자를 출력합니다. > 는 파일에 새로 쓰기, >> 는 뒤에 덧붙이기.","echo 점검 시작 > memo.txt\necho $USER"],
  redirect:["명령 > 파일 · 명령 >> 파일","명령의 출력을 화면 대신 파일에 저장합니다.","racadm getsysinfo > sysinfo.txt\nracadm getsel >> check.log"],
  cut:["cut -d<구분자> -f<번호> · cut -c<위치>","줄을 잘라 원하는 칸만 봅니다.","racadm get iDRAC.NIC | cut -d= -f2"],
  awk:["awk [-F구분자] '{print $1, $2}'","칸(필드) 단위로 골라 출력합니다.","racadm get BIOS.ProcSettings | awk -F= '{print $1}'"],
  sed:["sed 's/찾을/바꿀/g' · sed -n '/패턴/p'","글자를 바꾸거나 특정 줄만 봅니다.","racadm get BIOS.ProcSettings | sed 's/Enabled/ON/g'"],
  tr:["tr <집합1> <집합2> · tr -d <집합>","글자를 바꾸거나 지웁니다.","hostname | tr a-z A-Z"],
  tee:["명령 | tee <파일>","화면에도 보이고 파일에도 저장합니다.","racadm getsel | tee sel.txt"],
  ping:["ping [-c 횟수] <호스트>","네트워크로 상대가 응답하는지 확인합니다.","ping -c 3 192.168.0.120"],
  ssh:["ssh [사용자@]<호스트>","다른 장비에 원격 접속합니다. iDRAC 에 접속하면 racadm>> 프롬프트가 됩니다.","ssh root@192.168.0.120"],
  ipmitool:["ipmitool [-I lanplus -H IP -U 사용자 -P 암호] <명령>","IPMI 표준 관리 도구. Dell 외 서버에서도 똑같이 씁니다.","ipmitool power status\nipmitool sdr type Temperature\nipmitool sel list"],
  reboot:["reboot · shutdown -r now · init 6","서버를 재시작합니다. 예약된 BIOS 작업이 있으면 부팅 중에 적용됩니다.","reboot"],
  shutdown:["shutdown -r now | -h now | -c","재부팅(-r)·끄기(-h)·예약 취소(-c).","shutdown -h now"],
  df:["df [-h]","디스크(파일시스템) 사용량.","df -h"], free:["free [-h]","메모리 사용량.","free -h"], lscpu:["lscpu","CPU 구성(소켓·코어·스레드·NUMA).","lscpu | grep -i thread"],
  dmidecode:["dmidecode [-t system|bios|memory] [-s 키워드]","BIOS 가 알려 주는 하드웨어 정보(모델·서비스태그).","dmidecode -s system-serial-number"],
  systemctl:["systemctl status|start|stop|restart <서비스>","서비스 상태 확인·제어.","systemctl status sshd"],
  journalctl:["journalctl [-n 개수] [-p err]","시스템 로그.","journalctl -n 20"],
  alias:["alias 이름='명령'","긴 명령에 짧은 이름을 붙입니다.","alias bios='racadm get BIOS.SysProfileSettings'"],
});
CMDS.help=(orig=>function(a){ orig(a); if (a&&a[0]) return;
  const sec=(t,rows)=>`<span class="th">${t}</span><table class="ttab">${rows.map(([x,y])=>`<tr><td><code>${x}</code></td><td>${y}</td></tr>`).join("")}</table>`;
  tprint(sec("파일 만들기·다루기 (홈 ~ 과 /tmp 에서)",[["mkdir [-p] · rmdir","폴더 만들기·지우기"],["touch · rm [-r] · cp · mv","파일 만들기·지우기·복사·이동"],["echo 내용 &gt; 파일 · &gt;&gt; 파일","파일에 쓰기 · 덧붙이기 (아무 명령 뒤에나)"],["cut · awk · sed · tr · nl · tee","칸 자르기·고르기·바꾸기·번호·저장 (파이프 뒤)"],["alias · env · export · echo $USER","별칭 · 환경변수"]])
   + sec("서버 OS 점검",[["uname -a · hostnamectl · uptime","OS·커널·가동 시간"],["df -h · free -h · lscpu · lsblk · lspci","디스크·메모리·CPU·장치"],["dmidecode -s system-serial-number","모델·서비스태그"],["ip a · ip r · ping -c 3 호스트","네트워크"],["ps aux · top · systemctl status sshd","프로세스·서비스"],["dmesg · journalctl -n 20 · cat /var/log/messages","로그"]])
   + sec("원격 관리·전원",[["ssh root@iDRAC-IP","iDRAC 접속 (racadm&gt;&gt; 프롬프트, exit 로 나옴)"],["ipmitool power|sdr|sel|lan print","IPMI 표준 도구"],["reboot · shutdown -r now · poweroff","재부팅 (예약된 BIOS 작업 적용) · 끄기"]]));
})(CMDS.help);
