import {get,put} from '@vercel/blob';

// Kept separate from race records. Only the aggregate is stored.
const file='portfolio/page-loads-v1.json';
async function read(){
  const response=await get(file,{access:'private',useCache:false});
  if(!response)return {total:0};
  const {total}=await new Response(response.stream).json();
  if(!Number.isSafeInteger(total)||total<0)throw Error('Invalid counter');
  return {total,etag:response.blob.etag};
}
async function increment(){
  for(let i=0;i<5;i++){
    const {total,etag}=await read();
    try{
      await put(file,JSON.stringify({total:total+1}),{
        access:'private',addRandomSuffix:false,contentType:'application/json',
        ...(etag?{ifMatch:etag}:{allowOverwrite:false})
      });
      return total+1;
    }catch(error){
      if(i===4||(etag&&error.name!=='BlobPreconditionFailedError'))throw error;
      await new Promise(resolve=>setTimeout(resolve,40+Math.random()*100));
    }
  }
}
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  try{
    if(req.method==='GET')return res.status(200).json({total:(await read()).total});
    if(req.method!=='POST')return res.status(405).end();
    if(req.headers.origin!=='https://pvsl-portfolio.vercel.app'||req.headers['sec-fetch-site']!=='same-origin'||req.headers['x-portfolio-load']!=='1')return res.status(403).end();
    return res.status(200).json({total:await increment()});
  }catch{return res.status(503).json({error:'View count unavailable'})}
}
