import { neon } from '@neondatabase/serverless'
import seed from './seed.json' with {type:'json'}
import {createHash} from 'node:crypto'

export const digest = value => createHash('sha256').update(value).digest('hex')
export function connect(direct=false){
  const url=new URL(process.env.DATABASE_URL)
  if(direct)url.hostname=url.hostname.replace('-pooler.', '.')
  const sql=neon(url.href)
  return (statement,params=[])=>sql.query(statement,params)
}

// Only the explicit setup command or a test runs DDL. Existing data is never reset.
const schema = [
  'CREATE SCHEMA IF NOT EXISTS prince_portfolio',
  'REVOKE ALL ON SCHEMA prince_portfolio FROM PUBLIC',
  `CREATE TABLE IF NOT EXISTS prince_portfolio.site (
    id boolean PRIMARY KEY DEFAULT true CHECK(id),
    revision integer NOT NULL DEFAULT 1,
    content jsonb NOT NULL, previous jsonb,
    published timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS prince_portfolio.owner (
    id boolean PRIMARY KEY DEFAULT true CHECK(id), setup_hash text,
    password text, session_hash text, expires timestamptz,
    otp_hash text, otp_expires timestamptz
  )`,
  `CREATE TABLE IF NOT EXISTS prince_portfolio.throttle (
    key text PRIMARY KEY, started timestamptz NOT NULL, attempts integer NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS prince_portfolio.media (
    id uuid PRIMARY KEY, filename text NOT NULL, mime text NOT NULL,
    backend text NOT NULL, bytes int NOT NULL, data bytea,
    uploaded timestamptz NOT NULL DEFAULT now()
  )`
]
export async function migrate(query,secret){
  if(!secret||secret.length<30)throw Error('Provide a random setup key of 30 characters or more.')
  for(const sql of schema)await query(sql)
  await query('INSERT INTO prince_portfolio.site (content) VALUES ($1::jsonb) ON CONFLICT DO NOTHING',[JSON.stringify(seed)])
  await query('INSERT INTO prince_portfolio.owner (setup_hash) VALUES ($1) ON CONFLICT DO NOTHING',[digest(secret)])
  const [state]=await query(`SELECT revision, password IS NOT NULL AS configured,
    setup_hash=$1 AS matched FROM prince_portfolio.owner CROSS JOIN prince_portfolio.site`,[digest(secret)])
  return state
}
