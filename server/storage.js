import {S3Client,GetObjectCommand,PutObjectCommand,DeleteObjectCommand} from '@aws-sdk/client-s3'
import {randomUUID} from 'node:crypto'

const env=process.env
const Bucket=env.NEON_STORAGE_BUCKET
export const storage = Bucket&&env.NEON_STORAGE_ENDPOINT&&env.NEON_STORAGE_REGION&&env.NEON_STORAGE_KEY_ID&&env.NEON_STORAGE_SECRET ? 'neon-s3':'postgres'
const s3=storage==='neon-s3'?new S3Client({
  endpoint:env.NEON_STORAGE_ENDPOINT,region:env.NEON_STORAGE_REGION,forcePathStyle:true,
  credentials:{accessKeyId:env.NEON_STORAGE_KEY_ID,secretAccessKey:env.NEON_STORAGE_SECRET}
}):null
const target=id=>({Bucket,Key:'portfolio/'+id})
export const mediaUrl=id=>'/api/portfolio?action=file&id='+id
export const validId=id=>/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id)
export const signatures={
  'image/jpeg':'ffd8ff','image/png':'89504e470d0a1a0a','image/webp':'52494646','application/pdf':'255044462d'
}
export async function saveAsset(query,{filename,mime,data}){
  if(typeof data!=='string'||typeof filename!=='string'||!filename.trim()||!Object.hasOwn(signatures,mime))return
  const buffer=Buffer.from(data,'base64')
  if(buffer.length>3000000||buffer.length<16||!buffer.subarray(0,10).toString('hex').startsWith(signatures[mime]))return
  if(mime==='image/webp'&&buffer.toString('ascii',8,12)!=='WEBP')return
  const id=randomUUID()
  if(s3)await s3.send(new PutObjectCommand({...target(id),Body:buffer,ContentType:mime}))
  try{
    await query(`INSERT INTO prince_portfolio.media (id,filename,mime,backend,bytes,data)
      VALUES ($1,$2,$3,$4,$5,decode($6,'base64'))`,[id,filename.slice(0,140),mime,storage,buffer.length,s3?null:data])
  }catch(err){
    if(s3)await s3.send(new DeleteObjectCommand(target(id))).catch(()=>{})
    throw err
  }
  return {id,url:mediaUrl(id)}
}
export async function fetchAsset(query,id){
  if(!validId(id))return
  const [asset]=await query("SELECT mime,backend,data FROM prince_portfolio.media WHERE id=$1",[id])
  if(!asset)return
  if(asset.backend==='neon-s3'){
    if(!s3)throw Error('Missing object storage settings')
    const file=await s3.send(new GetObjectCommand(target(id)))
    asset.data=await file.Body.transformToByteArray()
  }
  return asset
}
export async function deleteAsset(query,id){
  if(!validId(id))return false
  const [asset]=await query(`SELECT backend FROM prince_portfolio.media
    WHERE id=$1 AND NOT EXISTS (SELECT 1 FROM prince_portfolio.site WHERE
      strpos(content::text, $2)>0 OR strpos(previous::text, $2)>0)`,[id,mediaUrl(id)])
  if(!asset)return false
  if(asset.backend==='neon-s3')await s3.send(new DeleteObjectCommand(target(id)))
  await query('DELETE FROM prince_portfolio.media WHERE id=$1',[id])
  return true
}
