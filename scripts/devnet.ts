import {Connection,Keypair,SystemProgram} from '@solana/web3.js'
import {readFileSync} from 'node:fs'
import {homedir} from 'node:os'
import assert from 'node:assert/strict'
import {Channel,base,er,room,signer,validator,instruction,sendBase,read,sleep,program,delegation,type State} from '../src/chain'

async function run(){
 const identity=await fetch(er.rpcEndpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:1,jsonrpc:'2.0',method:'getIdentity'})}).then(r=>r.json())
 assert.equal(identity.result.identity,validator)
 console.log('ER identity',validator)
 assert.equal(await base.getGenesisHash(),'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG')
 assert((await base.getAccountInfo(program))?.executable,'Program unavailable on devnet')
 const host=Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(process.env.SOLANA_KEYPAIR_PATH||homedir()+'/.config/solana/id.json','utf8'))))
 const guest=Keypair.generate()
 const code=Keypair.generate().publicKey.toBase58().slice(0,8).toUpperCase()
 const players=[host,guest],sessions=[Keypair.generate(),Keypair.generate()]
 const [a,b]=sessions.map(k=>new Channel(code,k))
 const address=room(code)
 console.log('Room',code,address.toBase58())
 const create=instruction('create',code,host.publicKey,sessions[0].publicKey)
 // A separate test wallet pays its own devnet join fee.
 console.log('Create',await sendBase(signer(host),create,SystemProgram.transfer({fromPubkey:host.publicKey,toPubkey:guest.publicKey,lamports:1000000})))
 console.log('Join',await sendBase(signer(guest),instruction('join',code,guest.publicKey,sessions[1].publicKey)))
 assert.deepEqual((await read(base,code))?.players,players.map(p=>p.publicKey.toBase58()))
 console.log('Delegate',await sendBase(signer(host),instruction('delegate',code,host.publicKey)))
 assert((await base.getAccountInfo(address))?.owner.equals(delegation))
 async function wait(check:(s:State)=>boolean,layer=er){
 for(let n=0;n<45;n++){
 const s=await read(layer,code)
 if(s&&check(s))return s
 await sleep(layer===er?350:1600)
 }
 throw Error('Timed out '+check.toString())
 }
 await wait(s=>s.routed)
 console.log('Ready A',await a.post(4));await wait(s=>s.ready===1)
 console.log('Ready B',await b.post(4));await wait(s=>s.ready===3)
 const peer=new Connection(er.rpcEndpoint,'processed')
 console.log('Move',await b.post(0,25,0))
 const moved=await wait(s=>s.pos[1][0]>1)
 const observed=await wait(s=>s.seq[1]>=moved.seq[1],peer)
 assert.deepEqual(observed.pos,moved.pos)
 assert.equal(observed.end,moved.end)
 assert.equal(observed.owner,moved.owner)
 for(let n=0;n<16;n++){
 const s=await read(er,code)
 if(!s||s.winner)break
 const c=s.owner?b:a
 await c.renew()
 const t=Date.now()
 const [start,end]=await Promise.all([c.post(1),sleep(s.owner?240:680).then(()=>c.post(2))])
 console.log('Shot',s.owner,start,end,Date.now()-t)
 const result=await wait(v=>v.shot>s.shot||!!v.winner)
 const sync=await wait(v=>v.shot===result.shot,peer)
 assert.deepEqual(sync.score,result.score)
 assert.equal(sync.owner,result.owner)
 assert.equal(sync.winner,result.winner)
 console.log('Score',result.score)
 if(result.winner)break
 await sleep(1000)
 }
 const game=await wait(s=>s.winner>0)
 console.log('Finish',await a.post(4,0,0,true))
 const final=await wait(s=>s.winner>0,base)
 assert.deepEqual(final.score,game.score)
 assert.equal(final.winner,game.winner)
 assert.equal(final.points[final.winner-1],200)
 assert.equal(final.points[2-final.winner],0)
 console.log('Confirmed on devnet',final.winner,final.points,final.score)
}
run().catch(e=>{console.error(e.message,e.logs||'');process.exitCode=1})
