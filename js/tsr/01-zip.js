/* ===================== ZIP 읽기 (외부 라이브러리 없음) ===================== */
async function streamConv(u8, fmt){
  if (typeof DecompressionStream==="undefined") throw new Error("이 브라우저는 압축 해제를 지원하지 않습니다. 최신 Chrome·Edge·Safari로 열어 주세요.");
  const s = new Blob([u8]).stream().pipeThrough(new DecompressionStream(fmt));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
function readZip(u8){
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let e=-1; for(let i=u8.length-22;i>=Math.max(0,u8.length-65557);i--){ if(dv.getUint32(i,true)===0x06054b50){e=i;break;} }
  if (e<0) throw new Error("zip 파일 형식이 아닙니다.");
  const n=dv.getUint16(e+10,true); let off=dv.getUint32(e+16,true); const out={};
  for(let k=0;k<n;k++){
    if (dv.getUint32(off,true)!==0x02014b50) break;
    const flag=dv.getUint16(off+8,true), method=dv.getUint16(off+10,true), csize=dv.getUint32(off+20,true),
          nl=dv.getUint16(off+28,true), xl=dv.getUint16(off+30,true), cl=dv.getUint16(off+32,true), lho=dv.getUint32(off+42,true);
    const name=new TextDecoder().decode(u8.subarray(off+46,off+46+nl));
    const start=lho+30+dv.getUint16(lho+26,true)+dv.getUint16(lho+28,true);
    out[name]={flag,method,data:u8.subarray(start,start+csize)};
    off+=46+nl+xl+cl;
  }
  return out;
}
async function zipGet(z,name){
  const e=z[name]; if(!e) return null;
  if (e.flag & 1) throw new Error("암호가 걸린 zip입니다. 암호 없이 수집한 TSR을 넣어 주세요.");
  if (e.method===0) return e.data;
  if (e.method===8) return streamConv(e.data,"deflate-raw");
  throw new Error("지원하지 않는 압축 방식입니다: "+e.method);
}
const dec = u8 => new TextDecoder("utf-8").decode(u8);
