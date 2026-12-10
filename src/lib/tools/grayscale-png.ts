const encoder=new TextEncoder();
const crcTable=Uint32Array.from({length:256},(_,index)=>{
  let value=index;
  for(let bit=0;bit<8;bit++)value=value&1?0xedb88320^(value>>>1):value>>>1;
  return value>>>0;
});
function chunk(type:string,data:Uint8Array) {
  const bytes=new Uint8Array(data.length+12);
  const view=new DataView(bytes.buffer);
  view.setUint32(0,data.length);
  bytes.set(encoder.encode(type),4);
  bytes.set(data,8);
  let crc=0xffffffff;
  for(let i=4;i<bytes.length-4;i++)crc=crcTable[(crc^bytes[i])&255]^(crc>>>8);
  view.setUint32(bytes.length-4,(crc^0xffffffff)>>>0);
  return bytes;
}
export async function grayscalePng(pixels:Uint8Array,size:number) {
  const header=new Uint8Array(13);
  const view=new DataView(header.buffer);
  view.setUint32(0,size);view.setUint32(4,size);header[8]=8;
  const scanlines=new Uint8Array(size*(size+1));
  for(let row=0;row<size;row++) scanlines.set(pixels.subarray(row*size,(row+1)*size),row*(size+1)+1);
  const compressed=new Blob([scanlines]).stream().pipeThrough(new CompressionStream('deflate'));
  const data=new Uint8Array(await new Response(compressed).arrayBuffer());
  return new Blob([new Uint8Array([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',data),chunk('IEND',new Uint8Array())],{type:'image/png'});
}
