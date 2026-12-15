# DELL Server 완전정복

Dell PowerEdge 14G~17G 서버의 BIOS · iDRAC · PERC · NIC 설정값을 한국어로 풀어 주는 **웹 해설서 + 터미널 실습장**입니다.
설치 없이 브라우저에서 열면 바로 쓸 수 있습니다.

> Dell 공식 자료가 아닌 개인 학습용 자료입니다. 실제 장비에 적용하기 전에는 Dell 공식 문서를 함께 확인하세요.

## 주요 기능

| 기능 | 내용 |
|---|---|
| 터미널 메인 화면 | `cd` · `ls` · `cat` · `grep` · 파이프(`\|`) 로 설정 항목 파일을 탐색 |
| racadm 실습 | 가상 iDRAC 에 `racadm get/set/jobqueue/serveraction/storage` 등을 직접 입력 |
| 리눅스 실습 | 파일 만들기(`mkdir` `echo >` `cp` `rm`), 서버 점검(`df` `free` `lscpu` `dmidecode` `ip a`), `ipmitool`, `ssh`(iDRAC) |
| OMSA 실습 | Dell 문서 순서 그대로: 저장소 추가 → 서명 키(`apt-key`) → `apt update` → `srvadmin-all` 의존성 오류(sfcb) 재현 → CLI 묶음 설치 → `srvadmin-services.sh start` → PATH → `omreport`·`omconfig`(BIOS·LED·디스크 깜빡이기·로그 지우기). 17G 미지원·22.04 전용 안내 포함 |
| iSM 실습 | iSM 저장소(6100/5400 noble) → `apt install dcism` → `systemctl enable --now dcismeng` → iDRAC `ServiceModuleState` · `gethostnetworkinterfaces` · `Invoke-iDRACHardReset`, 오프라인 설치(`racadm exposeisminstallertohost` → `mount` → `ISM_Lx.sh`) |
| 펌웨어·SCP 실습 | `racadm update`(BIOS는 재부팅 후 적용, iDRAC은 재부팅 없이 적용), `racadm get/set -t xml\|json -f`(SCP 내보내기 → `sed` 수정 → `--preview` → 가져오기) |
| Redfish 실습 | `curl -k -u 사용자:암호 https://iDRAC/redfish/v1/...` 로 조회(GET)·BIOS 변경(PATCH Bios/Settings)·작업 생성(POST Jobs)·전원 제어(ComputerSystem.Reset), `\| jq` 로 값 뽑기 |
| RHEL 모드 · OMSA 오프라인 설치 | `setos rhel` 로 RHEL 9 폐쇄망 서버로 전환 → USB `mount` → `tar -xzf` → `./setup.sh`(사용권 동의 · 번호로 구성요소 선택) → 의존성 오류 → RHEL ISO 를 `dnf config-manager --add-repo` 로 저장소 등록 → `dnf install` → 재설치. `rpm -qa`, `lsblk`, `umount` 포함 |
| PERCCLI (RAID 컨트롤러) | USB 의 설치 파일을 `tar` 로 풀고 `rpm -ivh` 로 설치(Ubuntu 는 `alien` → `dpkg -i`) → PATH 에 없어 `cd /opt/MegaRAID/perccli` 후 `./perccli64` 실행. `show` · `/c0 show` · `/c0/vall show` · `/c0/eall/sall show`, 디스크 LED(`start/stop locate`), RAID 만들기·지우기(`add vd r1 drives=64:2,3` · `/c0/v1 del`), 핫스페어, 디스크 고장 → 리빌드(`fault disk` · `show rebuild`), 교체 디스크의 Foreign 정보 정리(`/c0/fall show/del`). 17G(PERC H965·H975)는 `perccli2`. omreport · racadm 화면과 디스크 상태가 같이 바뀜 |
| 장애 대응 훈련 (랜덤 시나리오) | 화면 위 「장애 훈련」 버튼 또는 `drill` — 시나리오 35개(네트워크 8 · 스토리지 7 · 전원·냉각 8 · 메모리 3 · OS·서비스 4 · iDRAC 2 · BIOS 3). 접수 내용만 보고 로그·명령으로 원인을 찾아 `hw`(현장 조치: LED 확인 · 디스크/PSU/팬/메모리 교체 · 광 커넥터 청소 · SFP 교체 · 네트워크팀 요청 등)로 고친 뒤 `drill answer` 로 보고 → 점수·해설·확인한 증거 표시. 광량 저하(커넥터 오염·케이블 꺾임·SFP 노후·상대편 송신 약함), 10G 모듈 혼입, MTU 불일치, PSU 같은 PDU, CacheVault 고장(WT), inode 고갈, 정정 오류 몇 건(교체 불필요) 같은 애매한 사례 포함. 불필요한 교체·동작 중인 디스크 뽑기·리빌드 중 재부팅은 감점. `drill list` · `drill hint` · `drill history` |
| 실제형 로그 | RHEL: `/var/log/messages` · `secure` · `cron`, Ubuntu: `/var/log/syslog` · `kern.log` · `auth.log`. `dmesg [-T] [-l err,warn]`, `journalctl -b [-1] -k -p -u -g --since -n`. 커널(bnxt_en 링크 Up/Down · megaraid_sas · EDAC · OOM · kvm) 메시지가 장애에 맞춰 남음. `ethtool -m`(광 모듈 수치) · `ethtool -S`(CRC) · `ip -s link` · `arping` · `du` · `df -i` · `timedatectl` · `chronyc` · `last -x` · `cpupower` · `virt-host-validate` 추가 |
| racadm 추가 명령 | `getsvctag` `getractime` `setled`/`getled` `getssninfo`/`closessn` `swinventory` `license view` `ifconfig` `arp` `ping` `traceroute` `getraclog` `systemperfstatistics` `nicstatistics` `sslcertview` `remoteimage` `clearpending` `testemail`/`testtrap` `racresetcfg` 등 |
| 서버 테스트 | `racadm diagnostics`(원격 진단), `racadm getsensorinfo`·`hwinventory`, `stress-ng`(번인 — 부하 중 온도·팬·전력 상승), `memtester`, `smartctl -d megaraid`, `fio`, `ethtool`, `iperf3` |
| 살아 있는 로그 | SEL 과거 이력이 세션마다 랜덤 생성. 실습 중 가끔 파워·팬·온도·메모리·덮개 장애가 생겼다 복구되며 SEL·LC 로그·센서·`omreport`·`ipmitool` 에 함께 반영. `fault` 로 켜기·끄기·바로 일으키기 |
| 재부팅 연출 | `reboot` 시 예약된 BIOS 작업이 부팅 중 적용되고, OS(`lscpu`)에서 결과 확인 |
| 단계별 미션 | `learn` — 24개 레슨 255단계 (셸 기초 → racadm → 재부팅으로 설정 적용 → OMSA → racadm·omreport 심화 → 서버 테스트 → 장애 대응 → iSM → 현장 명령 → 펌웨어 업데이트 → SCP → Redfish → RHEL 오프라인 OMSA 설치 → PERCCLI → 장애 대응 훈련 체험). `learn reset` 으로 전체·레슨별 초기화 |
| 설정 화면 따라가기 | System Setup(F2) · iDRAC 웹 화면 구조 그대로 항목별 해설 |
| 서버 모델 | 14G~17G 100여 종 검색·선택 (XE GPU 서버 포함) |
| 내 서버 (TSR) | TSR zip 을 넣으면 실제 설정값·로그·디스크 상태를 점검 |

## 폴더 구조

```
index.html                화면 뼈대 (CSS·JS 를 불러옴)
css/                      스타일
  01-base.css               기본 화면
  02-tsr.css                TSR 분석 화면
  03-models.css             서버 모델 선택·세대 안내
  04-theme-terminal.css     터미널 테마 (다크)
  05-terminal-ui.css        터미널·반응형·실습 화면
js/data/                  해설 데이터 (항목·선택지·권장값·TSR 속성 해설·검수 반영)
js/app/                   주제별 해설·설정 화면 따라가기·목차·해석기
js/tsr/                   TSR zip 읽기·분석·화면
js/models/                14G~17G 서버 모델·세대별 안내·모델 검색
js/terminal/              터미널 메인 화면 (가상 폴더·명령·자동완성·부팅)
js/lab/                   실습 (racadm·리눅스 명령·ipmitool·ssh·재부팅·OMSA·iSM·서버 테스트·미션)
```

스크립트는 `index.html` 에 적힌 순서대로 읽힙니다. 앞 번호 파일이 뒤 파일보다 먼저 읽혀야 합니다.

## 개인정보

TSR·SCP 파일 분석은 **브라우저 안에서만** 처리되고 어디에도 전송·저장되지 않습니다.
실습 진행 기록은 사용하는 브라우저(localStorage)에만 남습니다.

## 로컬에서 열기

`index.html` 을 더블클릭하거나:

```bash
python3 -m http.server 8000
```

후 `http://localhost:8000` 접속.
