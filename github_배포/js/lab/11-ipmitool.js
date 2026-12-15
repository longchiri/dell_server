/* ---- 5. ipmitool ---- */
/* 센서 값: 부하 테스트(stress-ng) 중이면 온도·팬·전력이 올라감 */
function loadOn(){ return !!(SIM.load && Date.now()<SIM.load.until); }
function SENS(){ const h=loadOn(); return h ? {inlet:23, exhaust:47, cpu:[79,77], fans:[11760,11640,11880,11760], watt:812, cpuPct:99.8}
  : {inlet:22, exhaust:35, cpu:[48,46], fans:[6240,6120,6360,6240], watt:294, cpuPct:0.4}; }
function selRows(){ return (typeof TSR!=="undefined"&&TSR&&TSR.sel&&TSR.sel.length&&!SIM.selClr) ? TSR.sel :
  SIM.selClr ? [{rec:"1",time:nowStr(),sev:"Ok",msg:"Log cleared."}] :
  [{rec:"1",time:"2026-12-01 09:12:03",sev:"Ok",msg:"Log cleared."},{rec:"2",time:"2026-12-08 02:41:17",sev:"Critical",msg:"Power supply redundancy is lost."},{rec:"3",time:"2026-12-08 02:44:50",sev:"Ok",msg:"The power supplies are redundant."}]; }
CMDS.ipmitool=function(args){
  let a=[...args], remote=false; for (let i=0;i<a.length;i++){ if (/^-(I|H|U|P|E|L)$/.test(a[i])){ remote=true; a.splice(i, a[i]==="-E"?1:2); i--; } }
  if (remote) note("원격 ipmitool(-I lanplus -H IP -U 사용자 -P 암호) 형식입니다. iDRAC 에서 IPMI over LAN 이 켜져 있어야 동작합니다. 연습 환경은 접속 정보를 쓰지 않습니다.");
  const s=(a[0]||"").toLowerCase(), t=(a[1]||"").toLowerCase();
  if (s==="power"){
    if (t==="status"){ tprint(`Chassis Power is ${SIM.power==="ON"?"on":"off"}`); return; }
    const map={on:"Up/On",off:"Down/Off",cycle:"Cycle",reset:"Reset",soft:"Soft"}; if(!map[t]){ tprint("사용법: ipmitool power status|on|off|cycle|reset|soft","terr"); return; }
    if (t==="on"&&SIM.power==="ON"){ tprint(`Chassis Power Control: Up/On`); note("이미 켜져 있습니다."); return; }
    if (t!=="on"&&SIM.power==="OFF"){ tprint("Set Chassis Power Control to "+map[t]+" failed: Command not supported in present state","terr"); return; }
    tprint(`Chassis Power Control: ${map[t]}`);
    setTimeout(()=>{ if(t==="on") doReboot("poweron"); else if(t==="off"||t==="soft") doHalt(t==="soft"); else doReboot(t==="reset"?"hard":"reboot"); }, 700); return; }
  if (s==="chassis" && t==="status"){ printLines([`System Power         : ${SIM.power==="ON"?"on":"off"}`,"Power Overload       : false","Main Power Fault     : false","Power Restore Policy : previous","Last Power Event     : command",`Chassis Intrusion    : ${(SENS().st||{}).door==="Critical"?"active":"inactive"}`,"Drive Fault          : false",`Cooling/Fan Fault    : ${(SENS().st||{}).fanRed==="Lost"}`]); return; }
  if (s==="sel"){ const R=selRows();
    if (t==="info"){ printLines(["SEL Information","Version          : 1.5 (v1.5, v2 compliant)",`Entries          : ${R.length}`,"Free Space       : 15960 bytes"]); return; }
    if (t==="clear"){ SIM.selClr=true; simSave(); tprint("Clearing SEL.  Please allow a few seconds to erase."); return; }
    if (t==="list"||t==="elist"||!t){ printLines(R.map(r=>{ const [d,tm]=String(r.time).split(/[ T]/); return `${String(r.rec).padStart(4)} | ${d||""} | ${(tm||"").slice(0,8)} | ${(r.typ||(r.sev==="Critical"?"Power Supply":"Event Logging Disabled"))+" #0x"+(0x60+(+r.rec%32)).toString(16)} | ${r.msg} | ${r.sev==="Ok"&&!/cleared/i.test(r.msg)?"Deasserted":"Asserted"}`; })); note("ipmitool sel 은 racadm getsel 과 같은 SEL 을 IPMI 방식으로 봅니다. Dell 이 아닌 서버에서도 똑같이 쓰는 표준 명령입니다."); return; } }
  if (s==="sdr"||s==="sensor"){ const lp=racGet("BIOS.ProcSettings.LogicalProc");
    const S=SENS(), st=S.st||{}, cs=x=>x==="Critical"?"cr":x&&x!=="Ok"?"nc":"ok", r=(n,v,x)=>`${n.padEnd(16)} | ${v.padEnd(17)} | ${cs(x)}`;
    let L=[r("Inlet Temp",S.inlet+" degrees C",st.inlet),r("Exhaust Temp",S.exhaust+" degrees C"),r("Temp",S.cpu[0]+" degrees C"),r("Temp",S.cpu[1]+" degrees C")].concat(S.fans.map((f,i)=>r("Fan"+(i+1),f+" RPM",(st.fans||[])[i])),[r("PS1 Status","0x01"),r("PS2 Status",(st.ps||[])[1]==="Critical"?"0x09":"0x01",(st.ps||[])[1]),r("Current 1",(S.watt/228).toFixed(2)+" Amps"),r("Voltage 1","228 Volts"),r("Pwr Consumption",S.watt+" Watts")]);
    if (/type/.test(t)){ const k=(a[2]||"").toLowerCase(); L=L.filter(l=>k.startsWith("temp")?/Temp/.test(l):k.startsWith("fan")?/Fan/.test(l):k.startsWith("power")||k.startsWith("current")?/PS|Pwr|Current/.test(l):k.startsWith("volt")?/Volt/.test(l):true); }
    printLines(L); void lp; note("Inlet Temp(흡기 온도)가 높으면 서버실 냉방을, Fan RPM 이 유난히 높으면 막힘·고장을 의심합니다."); return; }
  if (s==="lan" && t==="print"){ const v=racGet; printLines([`Set in Progress         : Set Complete`,`IP Address Source       : ${v("iDRAC.IPv4.DHCPEnable")==="Enabled"?"DHCP Address":"Static Address"}`,`IP Address              : ${IDRAC_IP()}`,`Subnet Mask             : ${v("iDRAC.IPv4.Netmask")||"255.255.255.0"}`,`MAC Address             : 00:00:5e:00:53:01`,`Default Gateway IP      : ${v("iDRAC.IPv4.Gateway")||"192.168.0.1"}`,`802.1q VLAN ID          : Disabled`]); note("IPMI 의 LAN 채널 1 = iDRAC 네트워크입니다."); return; }
  if (s==="mc" && t==="info"){ printLines(["Device ID                 : 32","Device Revision           : 1","Firmware Revision         : "+(SRV&&SRV.gen>=17?"1.xx":"7.xx"),"IPMI Version              : 2.0","Manufacturer ID           : 674","Manufacturer Name         : DELL Inc","Device Available          : yes"]); return; }
  if (s==="mc" && t==="reset"){ tprint("Sent cold reset command to MC"); note("BMC(=iDRAC) 재시작입니다. racadm racreset 과 같습니다."); return; }
  if (s==="fru"){ printLines(["FRU Device Description : Builtin FRU Device (ID 0)"," Board Mfg              : DELL",` Board Product          : PowerEdge ${MODEL()}`," Product Manufacturer   : DELL",` Product Name           : PowerEdge ${MODEL()}`,` Product Serial         : ${SVCTAG()}`]); return; }
  if (s==="user" && t==="list"){ printLines(["ID  Name             Callin  Link Auth  IPMI Msg   Channel Priv Limit","1                    true    false      false      NO ACCESS",`2   ${(racGet("iDRAC.Users.2.UserName")||"root").padEnd(16)} true    true       true       ADMINISTRATOR`,"3                    true    false      false      NO ACCESS"]); return; }
  printLines(["사용법: ipmitool [-I lanplus -H IP -U 사용자 -P 암호] <명령>","  power status|on|off|cycle|reset|soft    전원","  chassis status                          섀시 상태","  sel list|elist|info|clear               이벤트 로그","  sdr | sdr type Temperature|Fan|Power    센서","  lan print 1                             iDRAC 네트워크","  mc info | mc reset cold                 BMC(iDRAC) 정보·재시작","  fru                                     모델·시리얼","  user list 1                             IPMI 사용자"]);
};
