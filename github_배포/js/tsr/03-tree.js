/* ===================== TSR 화면 트리 ===================== */
const IDRAC_CAT = [
 ["네트워크",/^(NIC|NICStatic|IPv4|IPv4Static|IPv6|IPv6Static|IPv6URL|Network|ARP|8021XSecurity|SwitchConnectionView|Autodiscovery|OS-BMC|DNS)$/],
 ["서비스(접속 방법)",/^(WebServer|SSH|Telnet|VNCServer|Racadm|Redfish|RedfishEventing|IPMILan|IPMISOL|IPMISerial|Serial|SerialRedirection|VirtualConsole|VirtualMedia|RFS|SNMP|LocalSecurity|GUI|USB|SerialCapture)$/],
 ["사용자·인증",/^(Users|Roles|ActiveDirectory|ADGroup|LDAP|LDAPRoleGroup|DelegatedAuth|DelegatedAuthConfig|DelegatedAuthDCM|SmartCard|DefaultCredentialMitigationConfigGroup|ACE|UserDomain)$/],
 ["보안",/^(IPBlocking|Lockdown|SEKM|SEKMCert|SEKMServices|KMS|CertificateManagement|SPDM|SCV|Security|SecureDefaultPassword|AutoOSLockGroup)$/],
 ["알림·로그",/^(EmailAlert|SNMPAlert|SNMPTrapIPv4|SNMPTrapIPv6|SysLog|RemoteHosts|Logging|RSM)$/],
 ["시간",/^(NTPConfigGroup|Time)$/]
];
const SYS_CAT = [["전원",/^(ServerPwr|ServerPwrMon)$/],["냉각",/^(Thermal.*)$/],
 ["자산 정보",/^(CustomAsset|AcquisitionInfo|DepreciationInfo|ExtWarrantyInfo|LeaseInfo|MaintenanceInfo|OutsourceInfo|OwnerInfo|ServiceContract|SupportInfo|WarrantyInfo)$/]];
const BIOS_FAMILY = /^(PXE Device|HTTP Device|ISCSI Device|NVMe-oF SubSystem|Connection \d|TLS Authentication)/;
function viewDesc(fqdd){ const v=(TSR.view||[]).find(x=>x.FQDD===fqdd); return v&&v.DeviceDescription?v.DeviceDescription:fqdd; }
function buildTsrScreens(){
  const map = new Map();
  const add = (path, a, sub) => { const id=path.join(" › "); if(!map.has(id)) map.set(id,{id:"t"+map.size, path, rows:[], order:a.order}); const s=map.get(id); s.rows.push(a); a.sub=sub||""; s.order=Math.min(s.order,a.order); };
  TSR.attrs.forEach(a=>{
    if (/^DCIM_BIOS/.test(a.cls)){
      const g=a.gname||a.gid||"기타";
      if (BIOS_FAMILY.test(g)) add(["System BIOS","장치별 네트워크 부팅 세부", g+(/TLS/.test(g)?` (${a.gid})`:"")], a);
      else add(["System BIOS", g], a);
    } else if (/^DCIM_iDRACCard/.test(a.cls)){
      const c=(IDRAC_CAT.find(x=>x[1].test(a.base))||["기타"])[0]; add(["iDRAC Settings", c, a.base], a, a.gid);
    } else if (/^DCIM_System/.test(a.cls)){
      const c=(SYS_CAT.find(x=>x[1].test(a.base))||["시스템 정보"])[0]; add(["System (전원·냉각·정보)", c, a.base], a, a.gid);
    } else if (/^DCIM_LC/.test(a.cls)){
      add(["Lifecycle Controller", a.base||"LCAttributes"], a);
    } else if (/^DCIM_NIC/.test(a.cls)){
      add(["Device Settings", "NIC · "+viewDesc(a.ctx), a.gname||"기타"], a);
    } else if (/^DCIM_RAID/.test(a.cls)){
      add(["Device Settings", "스토리지", viewDesc(a.ctx)], a);
    } else add(["기타", a.cls], a);
  });
  TSR.screens = [...map.values()];
  const rootOrder = ["System BIOS","iDRAC Settings","System (전원·냉각·정보)","Lifecycle Controller","Device Settings","기타"];
  TSR.screens.sort((x,y)=> (rootOrder.indexOf(x.path[0])-rootOrder.indexOf(y.path[0])) || (x.path.length===3&&y.path.length===3&&x.path[0]!=="System BIOS"? x.path[1].localeCompare(y.path[1]) : 0) || (x.order-y.order) || x.path.join().localeCompare(y.path.join()));
  TSR.screens.forEach(s=>{ s.rows.sort((a,b)=>(a.sub||"").localeCompare(b.sub||"",undefined,{numeric:true}) || a.order-b.order); s.rows.forEach(a=>a.scr=s.id); });
}
