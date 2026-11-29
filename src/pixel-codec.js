import {deflateSync,inflateSync} from "node:zlib";
const own=(o,k)=>Object.hasOwn(o,k);
const maxPixels=4000000;
function lengthOf(x){
  if(!x||!Number.isSafeInteger(x.width)||!Number.isSafeInteger(x.height)||x.width<1||x.height<1||x.width*x.height>maxPixels)throw TypeError("Invalid or oversized RGBA observation");
  return x.width*x.height*4;
}
export function encodePixels(image){
  const length=lengthOf(image);
  if(!(image.data instanceof Uint8Array)||image.data.length!==length)throw Error("Invalid captured pixel data");
  const bytes=Buffer.from(image.data);
  if(length>4096){const packed=deflateSync(bytes,{level:6});if(packed.length<bytes.length)return {width:image.width,height:image.height,rgbaDeflateBase64:packed.toString("base64")};}
  return {width:image.width,height:image.height,rgbaBase64:bytes.toString("base64")};
}
function base64(s,max){
  if(typeof s!=="string"||s.length>4*Math.ceil(max/3)||s.length%4)throw TypeError("Invalid RGBA encoding");
  const bytes=Buffer.from(s,"base64");if(bytes.length>max||bytes.toString("base64")!==s)throw TypeError("Invalid RGBA encoding");return bytes;
}
export function decodePixels(x){
  const length=lengthOf(x),keys=["rgba","rgbaBase64","rgbaDeflateBase64"].filter(k=>own(x,k));
  if(keys.length!==1)throw TypeError("Invalid RGBA encoding");
  let data;
  if(keys[0]==="rgbaDeflateBase64"){
    const packed=base64(x.rgbaDeflateBase64,length+65536);
    try{const result=inflateSync(packed,{maxOutputLength:length,info:true});if(result.engine.bytesWritten!==packed.length)throw Error("Trailing data");data=result.buffer;}catch{throw TypeError("Invalid compressed RGBA encoding");}
  }else if(keys[0]==="rgbaBase64")data=base64(x.rgbaBase64,length);
  else{if(!Array.isArray(x.rgba)||x.rgba.length!==length||length>4000000||!Array.from(x.rgba).every(v=>Number.isInteger(v)&&v>=0&&v<=255))throw TypeError("Invalid or oversized RGBA observation");data=Uint8Array.from(x.rgba);}
  if(data.length!==length)throw TypeError("Invalid RGBA encoding length");
  return {width:x.width,height:x.height,data};
}
