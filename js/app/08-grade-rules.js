/* SNMP 에이전트가 꺼져 있으면 SNMP 버전·Trap 형식은 판정하지 않음 */
adjustGrades=(orig=>function(hits){
  orig(hits);
  const agentOff=(VALS["SNMP Agent"]||[]).some(h=>/disabled/i.test(h.v));
  if (!agentOff) return;
  hits.forEach(h=>{
    if (/^SNMP (Protocol|Trap Format)$/.test(h.it.n) && gOf(h)){ h.o=[...h.o]; h.o[3]=""; h.note="SNMP 에이전트가 꺼져 있어 이 값은 지금 쓰이지 않습니다. 켤 때 함께 정하세요."; }
  });
})(adjustGrades);
