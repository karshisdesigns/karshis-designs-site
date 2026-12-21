/* Store unmodified design files in a single, local ZIP. */
function makeZip(items) {
  const encoder = new TextEncoder();
  const crcTable = Uint32Array.from({length:256},(_,i)=>{
    for(let j=0;j<8;j++) i=(i&1)?(0xedb88320^(i>>>1)):(i>>>1);
    return i;
  });
  const blocks=[], directory=[];
  let position=0,dirSize=0;
  const header=(size,code)=>{
    const bytes=new Uint8Array(size),view=new DataView(bytes.buffer);
    const word=(o,n)=>view.setUint16(o,n,true),dword=(o,n)=>view.setUint32(o,n,true);
    dword(0,code);
    return {bytes,word,dword};
  };
  for(const {name,bytes} of items){
    const key=encoder.encode(name);
    let sum=0xffffffff;
    for(const byte of bytes) sum=crcTable[(sum^byte)&255]^(sum>>>8);
    const h=header(30,0x04034b50);
    h.word(4,20);h.word(6,0x0800);h.word(12,(46<<9)|(12<<5)|21);
    h.dword(14,sum^0xffffffff);h.dword(18,bytes.length);h.dword(22,bytes.length);h.word(26,key.length);
    const d=header(46,0x02014b50);
    d.word(4,20);d.bytes.set(h.bytes.subarray(4),6);d.dword(42,position);
    blocks.push(h.bytes,key,bytes);directory.push(d.bytes,key);
    position+=30+key.length+bytes.length;
    dirSize+=46+key.length;
  }
  const end=header(22,0x06054b50);
  end.word(8,items.length);end.word(10,items.length);
  end.dword(12,dirSize);end.dword(16,position);
  return new Blob([...blocks,...directory,end.bytes],{type:'application/zip'});
}
