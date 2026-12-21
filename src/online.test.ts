import {test,expect} from 'vitest'
import {Keypair,Transaction,PublicKey} from '@solana/web3.js'
import {Buffer} from 'buffer'
import {decode,instruction,room,signer} from './chain'
import {Online,adapter} from './online'
import type {Wallet,WalletAccount} from '@wallet-standard/base'

const keys=[Keypair.generate(),Keypair.generate()]
const wallets=[signer(Keypair.generate()),signer(Keypair.generate())]
const code='ROOM2026'
function setup(){
 const data=Buffer.alloc(320)
 data.write('9cc7431bde17b95e',0,'hex');data.write(code,8)
 for(let i=0;i<2;i++){
 data.set(new PublicKey(wallets[i].address).toBytes(),16+32*i)
 data.set(keys[i].publicKey.toBytes(),80+32*i)
 }
 data[212]=1;data[213]=3;data.writeUInt16LE(100,214)
 data.writeBigUInt64LE(200n,156);data.writeBigUInt64LE(140n,228)
 data.writeInt16LE(-100,144);data.writeInt16LE(700,146)
 return decode(data)
}
test('fixed room, signed action layout and consistent PDA',async()=>{
 const ix=instruction('action',code,keys[0].publicKey,undefined,7,0,-40,20)
 expect(ix.keys[0].pubkey.equals(room(code))).toBe(true)
 expect(ix.data.readInt16LE(13)).toBe(-40)
 const tx=new Transaction({recentBlockhash:room(code).toBase58(),feePayer:keys[0].publicKey}).add(ix)
 expect(Transaction.from(await signer(keys[0]).sign(tx)).verifySignatures()).toBe(true)
 expect(()=>room('short')).toThrow()
 expect(()=>decode(new Uint8Array(320))).toThrow()
})
test('Wallet Standard adapter signs only the requested devnet transaction',async()=>{
 const account={address:keys[0].publicKey.toBase58()} as WalletAccount
 const wallet={features:{'solana:signTransaction':{signTransaction:async(input:{chain:string,account:WalletAccount,transaction:Uint8Array})=>{
 expect(input.chain).toBe('solana:devnet')
 expect(input.account).toBe(account)
 const t=Transaction.from(input.transaction)
 t.sign(keys[0])
 return [{signedTransaction:t.serialize()}]
 }}}} as unknown as Wallet
 const t=new Transaction({recentBlockhash:room(code).toBase58(),feePayer:keys[0].publicKey})
 t.add(instruction('create',code,keys[0].publicKey,keys[1].publicKey))
 expect(Transaction.from(await adapter(wallet,account).sign(t)).verifySignatures()).toBe(true)
})
test('two perspectives reconcile possession, shot, score, timer and awards',()=>{
 const [a,b]=keys.map((k,i)=>new Online(code,wallets[i],k,i))
 const s=setup()
 for(const g of [a,b]){g.receive(s);g.step(.01)}
 expect(a.p[0].x).toBe(-1);expect(b.p[1].x).toBe(-1)
 expect(a.owner).toBe(0);expect(b.owner).toBe(1)
 expect(a.time).toBeCloseTo(b.time,1)
 const shot={...s,shot:110,updated:110,score:[2,0],made:true,seq:[2,1],owner:1}
 for(const g of [a,b]){g.receive(shot);g.receive(s);g.step(.01)}
 expect(a.owner).toBe(1);expect(b.owner).toBe(0)
 expect(a.ball.y).toBeCloseTo(b.ball.y)
 expect(a.p[0].score).toBe(2);expect(b.p[1].score).toBe(2)
 for(const g of [a,b])g.receive({...shot,seq:[8,7],score:[6,2],winner:1,points:[200,0]})
 expect([a.winner,b.winner]).toEqual([0,1])
 expect(a.state?.points).toEqual([200,0]);expect(b.verified).toBe(false)
})
