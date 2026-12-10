export function saveFile(name:string,contents:string,mime:string) {
  downloadBlob(name,new Blob([contents],{type:mime}));
}
export function downloadBlob(name:string,blob:Blob) {
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;link.download=name;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function shareUrl(value:unknown) {
  const url=new URL(location.href);
  url.hash='plan='+encodeURIComponent(JSON.stringify(value));
  return url.href;
}
export function readShare(hash:string):unknown {
  try {return hash.startsWith('#plan=') ? JSON.parse(decodeURIComponent(hash.slice(6))) : undefined;}
  catch {return undefined;}
}
