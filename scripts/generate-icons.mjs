import {writeFileSync,mkdirSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
// Repository-native app icon; no network assets or rendering dependency required.
function crc32(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function chunk(type,data){const name=Buffer.from(type);const length=Buffer.alloc(4);length.writeUInt32BE(data.length);const crc=Buffer.alloc(4);crc.writeUInt32BE(crc32(Buffer.concat([name,data])));return Buffer.concat([length,name,data,crc]);}
mkdirSync('public',{recursive:true});
for(const size of [192,512]){
 const pixels=Buffer.alloc((size*4+1)*size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size;let color=[136,19,55,255];
  const page=(u>.245&&u<.48&&v>.31&&v<.70)||(u>.52&&u<.755&&v>.31&&v<.70);
  const line=((v>.30&&v<.32)||(v>.68&&v<.70))&&u>.24&&u<.76;
  if(page||line)color=[255,249,245,255];
  if(u>.49&&u<.51&&v>.31&&v<.72)color=[255,224,209,255];
  if(u>.65&&u<.69&&v>.30&&v<.48)color=[216,166,109,255];
  const at=y*(size*4+1)+1+x*4;for(let k=0;k<4;k++)pixels[at+k]=color[k];
 }
 const header=Buffer.alloc(13);header.writeUInt32BE(size,0);header.writeUInt32BE(size,4);header[8]=8;header[9]=6;
 writeFileSync(`public/icon-${size}.png`,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]));
}
