'use strict';
// Small, offline reader limited to the four-column template. Reject formulas.
async function readWorkbook(buffer){
 const view=new DataView(buffer),u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
 const decode=new TextDecoder('utf-8',{fatal:true}),zip=new Map();
 function check(ok,msg='工作簿格式不支持，请另存为 UTF-8 CSV。'){if(!ok)throw Error(msg)}
 let end=buffer.byteLength-22;
 while(end>=0&&u32(end)!==0x06054b50)end--;check(end>=0);
 let off=u32(end+16);check(u16(end+10)<=100);
 for(let i=0;i<u16(end+10);i++){
  check(u32(off)===0x02014b50);
  const name=decode.decode(buffer.slice(off+46,off+46+u16(off+28)));
  const method=u16(off+10),n=u32(off+20),size=u32(off+24),start=u32(off+42);
  zip.set(name,{method,n,size,start});off+=46+u16(off+28)+u16(off+30)+u16(off+32)
 }
 async function xml(name){
   const meta=zip.get(name);check(meta);const {method,n,size,start}=meta;
   check(size<=3000000&&u32(start)===0x04034b50);
   const index=start+30+u16(start+26)+u16(start+28);
   let data=buffer.slice(index,index+n);
   if(method===8){
    const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    let len=0,parts=[];
    while(true){const {value,done}=await reader.read();if(done)break;len+=value.length;check(len<=3000000);parts.push(value)}
    data=await new Blob(parts).arrayBuffer()
   }else check(method===0);
   check(data.byteLength===size);const raw=decode.decode(data);
   check(!/<!DOCTYPE|<!ENTITY/i.test(raw));
   const obj=new DOMParser().parseFromString(raw,'application/xml');
   check(!obj.querySelector('parsererror'));return obj
 }
 const shared=zip.has('xl/sharedStrings.xml')?[...(await xml('xl/sharedStrings.xml')).querySelectorAll('si')].map(s=>s.textContent):[];
 const sheet=await xml('xl/worksheets/sheet1.xml');
 check(!sheet.querySelector('f,mergeCell'),'请移除公式、合并单元格，再以纯数值导入。');
 return [...sheet.querySelectorAll('sheetData row')].map(row=>{
  const vals=['','','',''];
  for(const c of row.querySelectorAll('c')){
    const ref=c.getAttribute('r');check(/^[A-D]\d+$/.test(ref),'只支持 A 至 D 四列。');
    const val=c.textContent.trim();vals[ref.charCodeAt(0)-65]=c.getAttribute('t')==='s'?shared[+val]:val
  }return vals
 })
}
