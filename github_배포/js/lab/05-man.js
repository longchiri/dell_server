/* ---- 6. man 설명서 ---- */
const MAN={
  pwd:["pwd","지금 있는 폴더의 전체 경로를 출력합니다 (print working directory).","pwd"],
  ls:["ls [-l] [-a] [-R] [경로]","폴더 안 목록을 봅니다. -l 자세히(종류·값), -a 숨김(. ..) 포함, -R 하위 폴더까지. 옵션은 -la 처럼 붙여 쓸 수 있습니다.","ls\nls -l\nls -la /setup\nls -R /topics"],
  cd:["cd [경로]","폴더를 옮깁니다. ..(위) .(여기) ~(홈) -(직전 폴더). / 로 시작하면 절대경로, 아니면 지금 위치 기준 상대경로.","cd setup\ncd ..\ncd /setup/system-bios\ncd -"],
  cat:["cat <파일>","파일 내용을 출력합니다. 여기서는 설정 항목 설명·선택지·racadm 명령이 나옵니다.","cat logical-processor\ncat /setup/system-bios/system-profile-settings/c-states"],
  grep:["grep [-r] [-i] [-n] [-v] [-c] <패턴> [파일|폴더]","파일 내용에서 패턴이 있는 줄을 찾습니다. -r 하위 폴더 전부, -i 대소문자 무시, -n 줄 번호, -v 반대(없는 줄), -c 개수만. 파이프 뒤에서도 씁니다.","grep -ri disabled /setup\nracadm get BIOS.ProcSettings | grep -i numa\nls -l | grep -c Enabled"],
  find:["find <단어>","이름으로 화면·설정 항목을 찾습니다. (내용 검색은 grep)","find raid"],
  tree:["tree [경로]","폴더 구조를 나무 모양으로 보여 줍니다.","tree /setup"],
  head:["head [-n 개수] [파일]","앞에서부터 n줄만 (기본 10).","racadm getsel | head -n 12"],
  tail:["tail [-n 개수] [파일]","뒤에서부터 n줄만 (기본 10). 로그 끝(최근)을 볼 때 씁니다.","racadm lclog view -n 20 | tail -n 7"],
  wc:["wc [-l]","줄·단어·글자 수를 셉니다. -l 은 줄 수만.","ls /models/16g | wc -l"],
  sort:["sort [-r] [-n]","줄을 정렬합니다. -r 거꾸로, -n 숫자 순.","racadm get iDRAC.SNMP | sort"],
  uniq:["uniq [-c]","바로 이웃한 같은 줄을 하나로 합칩니다. 보통 sort 뒤에 씁니다.","… | sort | uniq -c"],
  history:["history · !! · !번호","입력 기록을 보고, 직전 명령(!!)이나 번호(!3)로 다시 실행합니다. ↑ 키도 같은 기능.","history\n!!\n!3"],
  open:["open [경로|파일]","그림 화면(설정 화면 따라가기·해설 페이지)으로 엽니다. 파일을 주면 그 항목이 선택된 채로 열립니다.","open .\nopen logical-processor"],
  learn:["learn [번호] · hint · skip","단계별 실습 미션입니다. 목표 명령을 직접 입력하면 다음 단계로 넘어갑니다.","learn\nlearn 4\nhint"],
  pipe:["명령 | 명령 · 명령 && 명령 · 명령 ; 명령","| 앞 명령의 출력을 뒤 명령으로 넘김 · && 앞이 성공하면 뒤 실행 · ; 결과와 상관없이 차례로 실행","ls -l | grep Disabled\nracadm set BIOS.ProcSettings.LogicalProc Disabled && racadm jobqueue create BIOS.Setup.1-1 -r pwrcycle -s TIME_NOW"],
  racadm:["racadm [-r IP -u 사용자 -p 암호] <하위명령> [옵션]","Dell iDRAC 명령줄 도구. 서버 OS 안(로컬), iDRAC SSH 접속 뒤(펌웨어 racadm), 다른 PC에서 -r 로(원격) 씁니다. 속성 이름은 FQDD.그룹[.번호].속성 형식이고 대소문자를 구분합니다. 이 셸은 연습용 가상 iDRAC에 연결돼 있습니다.","racadm help\nracadm getsysinfo\nracadm get BIOS.SysProfileSettings\nracadm set iDRAC.Time.Timezone Asia/Seoul"],
};
CMDS.man=function(args){
  const c=(args[0]||"").toLowerCase(); if(!c){ tprint(`man: 어떤 명령의 설명서를 볼까요? <span class="tdim">예) man ls · man grep · man racadm · man pipe</span>`); return; }
  if (c==="racadm" && args[1]) return RAC.help([args[1]]);
  const m=MAN[c]; if(!m){ if (RHELP[c]) return RAC.help([c]); tprint(`man: ${esc(c)} 설명서가 없습니다. <span class="tdim">있는 것: ${Object.keys(MAN).join(" ")}</span>`,"terr"); return; }
  pre([`${c.toUpperCase()}(1)`,"","NAME / 하는 일",`    ${m[1]}`,"","SYNOPSIS / 사용법",...m[0].split("\n").map(x=>"    "+x),"","EXAMPLES / 예시",...m[2].split("\n").map(x=>"    "+x)]);
};
