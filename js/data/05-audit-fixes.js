/* ===================== 정확성 검수 반영 (2026-12-14, Dell 공식 문서 대조) ===================== */
patchItem("System Profile",it=>{
  it.r="회사 표준 우선. DB·가상화·지연 민감: Performance / 일반: DAPC(14G~16G Intel) 또는 Performance Per Watt (OS)(DAPC가 없는 모델)";
  it.p="회사 표준이 있으면 그대로 따릅니다. 없으면 DB·가상화 서버는 Performance, 일반 서버는 DAPC가 무난합니다. 17G AMD 등 일부 모델에는 DAPC·Workstation 항목이 없고 Performance Per Watt (OS)가 Dell 기본값이므로, 이 경우에는 기본값을 그대로 두어도 됩니다.";
  it.o=it.o.map(x=>/PerfPerWattOptimizedDapc|PerfWorkstationOptimized/.test(x[2])?[x[0],x[1]+" (모델에 따라 없음)",x[2],x[3]||""]:x);
});
patchItem("C States",it=>{
  it.o=[["Enabled","유휴 시 CPU 절전 진입 (Dell 기본값)","Enabled",""],["Disabled","절전 진입 안 함, 응답 빠름","Disabled","g"]];
  it.r="일반: Enabled (Dell 기본값) / 지연 민감: Disabled";
});
patchItem("C1E",it=>{
  it.o=[["Enabled","가벼운 절전 허용 (Dell 기본값)","Enabled",""],["Disabled","가벼운 절전도 끔","Disabled","g"]];
  it.r="일반: Enabled (Dell 기본값) / 지연 민감: Disabled";
});
patchItem("CPU Interconnect Bus Link Power",it=>{
  it.o=[["Enabled","한가할 때 CPU 간 링크 절전 (기본값)","Enabled",""],["Disabled","항상 최대 상태 유지","Disabled","g"]];
  it.r="일반: Enabled / 지연 민감: Disabled";
});
patchItem("Determinism Slider (AMD)",it=>{
  it.r="System Profile을 따라 자동으로 정해짐 (Performance Per Watt (OS) → Performance Determinism, Performance → Power Determinism). 직접 바꾸려면 Custom + Determinism Control: Manual";
});
patchItem("Workload Profile",it=>{
  it.o=[["Not Configured","사용 안 함 (기본값)","NotConfigured"],["HPC Profile","고성능 계산(HPC)용 묶음 설정","HpcProfile"],["기타 용도별 프리셋","모델에 따라 가상화·DB 등","*"]];
});
patchItem("Boot Mode",it=>{
  it.r="UEFI (17G는 UEFI만 지원, 16G 이하는 BIOS 방식도 선택 가능)";
});
patchItem("Boot Sequence Retry",it=>{
  it.o=[["Enabled","부팅 실패 시 30초 뒤 부팅 순서 재시도 (Dell 기본값)","Enabled","g"],["Disabled","재시도 안 함","Disabled","a"],["Reset","부팅 실패 시 즉시 재부팅","Reset",""]];
  it.e="부팅할 장치를 못 찾으면 Enabled는 30초 뒤 부팅 순서를 처음부터 다시 시도하고, Reset은 서버를 바로 재부팅합니다.";
});
patchItem("USB Ports",it=>{
  it.o=[["All Ports On","모든 USB 사용 (Dell 기본값)","AllOn"],["Only Back Ports On","후면만 사용","OnlyBackPortsOn","g"],["All Ports Off","앞·뒤 USB 모두 끔","AllOff","g"],["All Ports Off (Dynamic)","부팅(POST) 중엔 모두 끄고, 앞면 포트는 권한 있는 사용자가 재부팅 없이 켜고 끌 수 있음","AllOffDynamic","g"]];
  it.w="All Ports Off로 두면 앞면 iDRAC Direct USB 포트 사용에도 영향이 있을 수 있습니다(Dell KB 000434735).";
});
patchItem("UEFI Variable Access",it=>{
  it.o=[["Standard","UEFI 규격대로 OS에서 변수 변경 허용 (Dell 기본값)","Standard"],["Controlled","일부 부팅 관련 변수를 OS에서 못 바꾸게 보호","Controlled","g"],["Read-only","OS에서 UEFI 변수를 읽기만 가능 (최신 모델)","Read-only,ReadOnly","g"]];
  it.w="Controlled·Read-only는 Linux용 Dell 업데이트 패키지(DUP)가 BootNext 같은 변수를 못 써서 실패할 수 있습니다.";
});
patchItem("Secure Boot Policy",it=>{
  it.o=[["Standard","Dell(제조사) 키·인증서 사용 (기본값)","Standard","g"],["Custom","사용자가 등록한 키·인증서 사용","Custom"],["Linux / VMware / Microsoft Boot","해당 OS 부팅에 필요한 인증서만 남김 (16G 이후)","LinuxBoot,VmwareBoot,MicrosoftBoot",""]];
  it.w="OS별 정책(Linux·VMware·Microsoft Boot)을 쓰는 중에 BIOS를 올리면 새 인증서가 들어가지 않아 PERC 등 카드 펌웨어를 못 불러오는(UEFI0072) 사례가 있습니다(Dell KB 000510643). 업데이트 전 Standard로 바꿨다가 되돌리세요.";
});
patchItem("Integrated RAID Controller",it=>{
  it.o=[["Enabled","PERC 사용","Enabled","g"],["Disabled","PERC 비활성","Disabled","a"]];
  it.r="Enabled (PERC 없이 HBA·NVMe 직결만 쓰는 구성은 Disabled도 정상)";
});
patchItem("Controller Mode",it=>{
  it.k="RequestedControllerMode,CurrentControllerMode";
});
patchItem("Patrol Read",it=>{
  it.o=[["Auto","주기적 자동 점검 (Dell 기본값)","Auto,Automatic","g"],["Manual","수동 실행","Manual"],["Disabled","점검 안 함 (SSD만 있는 경우 정상일 수 있음)","Disabled",""]];
  it.r="Auto (HDD 볼륨은 반드시 Auto. SSD는 Dell이 기본으로 점검 대상에서 뺌)";
});
patchItem("Legacy Boot Protocol",it=>{
  it.o=[["PXE","네트워크 부팅","PXE"],["iSCSI","iSCSI 부팅","iSCSI"],["PXE / iSCSI without fail-over","실패해도 다른 방법으로 넘어가지 않음","PXEWithoutFailOver,iSCSIWithoutFailOver"],["None","부팅에 사용 안 함","NONE,None","g"]];
});
patchItem("PSU Redundancy Policy",it=>{
  it.o=[["Grid Redundant (A/B)","두 전원 계통으로 이중화","A/B Grid Redundant,Grid Redundant,GridRedundant","g"],["Not Redundant","이중화 정책 없음","Not Redundant,NotRedundant","a"]];
  it.w="iDRAC10 1.30.x에서 RDU0012·PWR1007 경고가 반복되면 Dell이 임시로 Not Redundant를 안내합니다(Dell KB 000521854). 이 경우에는 의도된 값입니다.";
});
patchItem("IPv4 DHCP",it=>{
  it.o=[["Disabled (Static)","고정 IP","Disabled","g"],["Enabled (DHCP)","자동 할당 (DHCP 예약을 쓰면 문제 없음)","Enabled",""]];
  it.r="Static 권장 (DHCP 예약으로 주소가 고정돼 있으면 Enabled도 무방)";
});
patchItem("SNMP Trap Format",it=>{
  it.o=[["SNMPv3","암호화된 알림","SNMPv3","g"],["SNMPv1 / v2","구형 알림 (수신 시스템이 v3 미지원이면 정상)","SNMPv1,SNMPv2",""]];
});
patchItem("Correctable Error Logging",it=>{
  it.k="CECriticalSEL";
  it.o=[["Disabled","정정된 오류를 로그에 남기지 않음 (Dell 기본값·권장)","Disabled","g"],["Enabled","정정된 오류도 SEL·LC 로그에 남김","Enabled",""]];
  it.m="ECC로 고쳐진(정정 가능) 메모리 오류를 로그에 남길지"; it.r="Disabled (2022년 3월 이후 BIOS의 Dell 기본값·권장)";
  it.e="메모리는 작은 오류를 스스로 고칩니다(ECC). Dell은 2022년 3월 이후 BIOS부터 이 기록을 기본으로 끕니다. 꺼 두어도 문제 메모리 영역 자가 복구(PPR)와 재부팅 시 재조정은 그대로 동작하고, 고칠 수 없는 오류는 계속 기록됩니다.";
  it.p="Disabled가 정상입니다. Enabled면 정정 오류 경고가 자주 떠 불필요한 메모리 교체로 이어질 수 있습니다.";
});
patchItem("System / Setup Password",it=>{ it.k+=",SysPassword"; });
patchItem("알림 수신처 (Email / SNMP Trap)",it=>{ it.k+=",SNMPTrapIPv4.1#State,SNMPTrapIPv6.1#State"; });
patchItem("iDRAC IP 주소 정보",it=>{ it.k+=",IPv4.1#StaticAddress,IPv4.1#StaticNetmask,IPv4.1#StaticGateway,IPv4.1#StaticDNS1,IPv4.1#StaticDNS2,IPv4.1#StaticDNS3"; });
