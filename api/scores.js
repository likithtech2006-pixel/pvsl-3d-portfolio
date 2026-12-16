import {get,put} from '@vercel/blob';
import {validScore,validLap} from '../countries.js';
const file='circuit-city/records-v1.json';
const store={
 async read(){
   const response=await get(file,{access:'private',useCache:false});
   if(!response)return {scores:{}};
   return {scores:await new Response(response.stream).json(),etag:response.blob.etag};
 },
 async write(scores,etag){
   await put(file,JSON.stringify(scores),{access:'private',contentType:'application/json',addRandomSuffix:false,
     ...(etag?{ifMatch:etag}:{allowOverwrite:false})});
 }
};
// Compare-and-swap prevents two players on different servers from losing a record.
export async function record(storage,code,score,lap=false){
 if(!(lap?validLap:validScore)(code,score))throw new RangeError('Invalid score');
 for(let tries=0;tries<4;tries++){
   const {scores,etag}=await storage.read();
   const records=lap?(scores.laps??={}):scores;
   if(lap?(records[code]||Infinity)<=score:(records[code]||0)>=score)return scores;
   records[code]=score;
   try{await storage.write(scores,etag);return scores}
   catch(error){
     if(tries===3||etag&&error.name!=='BlobPreconditionFailedError')throw error;
   }
 }
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 try{
   if(req.method==='GET'){
     const {scores}=await store.read();
     res.setHeader('Vercel-CDN-Cache-Control','public, s-maxage=20');
     return res.status(200).json({scores});
   }
   if(req.method!=='POST')return res.status(405).end();
   if(req.headers['content-type']?.split(';')[0]!=='application/json'||Number(req.headers['content-length'])>256)return res.status(400).end();
   if(req.headers.origin!=='https://'+req.headers.host)return res.status(403).end();
   const {code,score,lap}=req.body||{};
   if(lap===undefined?!validScore(code,score):!validLap(code,lap))return res.status(400).end();
   const scores=await record(store,code,lap??score,lap!==undefined);
   return res.status(200).json({scores});
 }catch{return res.status(503).json({error:'Scores unavailable'})}
}
