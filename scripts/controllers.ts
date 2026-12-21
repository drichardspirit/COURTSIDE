// Live smoke test for the same Online game loop used by the renderer.
// Run with two devnet-only wallets. No extension or browser is simulated.
import {Keypair,SystemProgram} from '@solana/web3.js'
import {readFileSync} from 'node:fs'
import {homedir} from 'node:os'
import assert from 'node:assert/strict'
import {Online} from '../src/online'
import {signer,sendBase,sleep,base,read} from '../src/chain'

async function test(){
 assert.equal(await base.getGenesisHash(),'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG')
 const host=Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(process.env.SOLANA_KEYPAIR_PATH||homedir()+'/.config/solana/id.json','utf8'))))
 const guest=Keypair.generate()
 const storage=new Map<string,string>()
 Object.defineProperty(globalThis,'sessionStorage',{value:{getItem:(k:string)=>storage.get(k),setItem:(k:string,v:string)=>storage.set(k,v)}})
 console.log('Guest fee funding',await sendBase(signer(host),SystemProgram.transfer({fromPubkey:host.publicKey,toPubkey:guest.publicKey,lamports:1000000})))
 const a=await Online.enter(signer(host))
 const b=await Online.enter(signer(guest),a.code)
 console.log('Controllers',a.code,a.link)
 a.connect();b.connect()
 let tick=0
 const timer=setInterval(()=>{a.step(.016);b.step(.016)},16)
 try{
 const until=Date.now()+140000
 while(Date.now()<until){
 if(a.verified&&b.verified)break
 if(tick++%8===0)console.log(a.message,b.message,a.time,b.time,a.state?.score,b.state?.score)
 if(a.live&&b.live){
 if(a.state?.winner||b.state?.winner)break
 if(a.state?.owner!==b.state?.owner){await sleep(250);continue}
 const active=a.owner===0?a:b
 if(!a.state?.shot&&a.state?.pos[0][0]===-1){
 a.keys.add('KeyD');await sleep(360);a.keys.delete('KeyD')
 await sleep(1000)
 }
 active.keys.add('Space')
 await sleep(active===a?680:230)
 active.keys.delete('Space');active.shoot(0)
 await sleep(2300)
 }else await sleep(500)
 }
 assert(a.verified&&b.verified,'No dual confirmation')
 assert.deepEqual(a.state?.points,b.state?.points)
 assert.equal(a.winner,1-b.winner)
 assert.deepEqual(a.state?.score,b.state?.score)
 assert.notEqual(a.state?.pos[0][0],-1)
 assert.deepEqual(a.state?.pos,b.state?.pos)
 assert.deepEqual((await read(base,a.code))?.score,a.state?.score)
 console.log('Controllers confirmed',a.state?.score,a.state?.points)
 }finally{clearInterval(timer);a.close();b.close()}
}
test().then(()=>process.exit(0)).catch(e=>{console.error(e.message);process.exit(1)})
