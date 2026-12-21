import {Buffer} from 'buffer'
import {Connection, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction} from '@solana/web3.js'
import bs58 from 'bs58'

export const program=new PublicKey('EZZXe5oUJrwBjRUsg3aWUG4ewPehwwfcbj92cafrEEJG')
export const delegation=new PublicKey('DELeGGvXpWV2fqJUhqcF5ZSYMS4JTLjteaAMARRSaeSh')
const magic=new PublicKey('Magic11111111111111111111111111111111111111')
const context=new PublicKey('MagicContext1111111111111111111111111111111')
export const validator='MEUGGrYPxKk17hCr7wpT6s8dtNokZj5U2L57vjYMS8e'
export const base=new Connection('https://api.devnet.solana.com','confirmed')
export const er=new Connection('https://devnet-eu.magicblock.app','processed')
const tags={create:'181ec828051c0777',join:'ce37026a71dc11a3',delegate:'5a934bb255580489',action:'7049fe8a9139082a',finish:'434aaa847de9b625'}
const meta=(pubkey:PublicKey,isWritable=true,isSigner=false)=>({pubkey,isWritable,isSigner})
const derive=(tag:string,data:Uint8Array,id=program)=>PublicKey.findProgramAddressSync([Buffer.from(tag),data],id)[0]
export const room=(code:string)=>{
 if(!/^[A-Z0-9]{8}$/.test(code))throw Error('Enter an eight-character room code.')
 return derive('court',Buffer.from(code))
}
export function instruction(name:keyof typeof tags,code:string,payer:PublicKey,key?:PublicKey,seq=0,kind=0,x=0,z=0){
 const game=room(code),g=meta(game),s=meta(payer,true,true),sys=meta(SystemProgram.programId,false)
 let keys=[g,s],args=Buffer.alloc(0)
 if(name==='create'||name==='join'){
 args=Buffer.concat([Buffer.from(name==='create'?code:''),key!.toBuffer()])
 if(name==='create')keys.push(sys)
 }else if(name==='delegate'){
 const seed=game.toBytes()
 keys=[s,meta(derive('buffer',seed)),meta(derive('delegation',seed,delegation)),meta(derive('delegation-metadata',seed,delegation)),g,meta(program,false),meta(delegation,false),sys]
 args=Buffer.from(code)
 }else if(name==='action'){
 args=Buffer.alloc(9);args.writeUInt32LE(seq);args[4]=kind;args.writeInt16LE(x,5);args.writeInt16LE(z,7)
 }else keys=[s,g,meta(magic,false),meta(context)]
 return new TransactionInstruction({programId:program,keys,data:Buffer.concat([Buffer.from(tags[name],'hex'),args])})
}
export function decode(data:Uint8Array){
 const b=Buffer.from(data)
 if(b.length<266||b.toString('hex',0,8)!=='9cc7431bde17b95e')throw Error('Invalid room data')
 const pair=(n:number)=>[b.readUInt16LE(n),b.readUInt16LE(n+2)]
 const position=(n:number)=>[b.readInt16LE(n)/100,b.readInt16LE(n+2)/100]
 const u=(n:number)=>Number(b.readBigUInt64LE(n))
 const key=(n:number)=>new PublicKey(b.subarray(n,n+32)).toBase58()
 return {code:b.toString('ascii',8,16),players:[key(16),key(48)],keys:[key(80),key(112)],pos:[position(144),position(148)],score:[b[152],b[153]],owner:b[154],winner:b[155],end:u(156),seq:[b.readUInt32LE(164),b.readUInt32LE(168)],guard:[u(188),u(196)],charge:u(204),routed:!!b[212],ready:b[213],entry:b.readUInt16LE(214),points:pair(216),updated:u(220),now:u(228),shot:u(236),origin:position(244),shooter:b[248],made:!!b[249],turn:u(250),expires:u(258)}
}
export type State=ReturnType<typeof decode>
export const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms))
export async function read(c:Connection,code:string){
 const a=await c.getAccountInfo(room(code))
 return a?.owner.equals(program)?decode(a.data):null
}
export type Wallet={address:string,sign:(tx:Transaction)=>Promise<Uint8Array>}
export function signer(key:Keypair):Wallet{
 return {address:key.publicKey.toBase58(),sign:async tx=>{tx.sign(key);return tx.serialize()}}
}
export async function sendBase(wallet:Wallet,...ix:TransactionInstruction[]){
 const hash=await base.getLatestBlockhash()
 const tx=new Transaction({...hash,feePayer:new PublicKey(wallet.address)}).add(...ix)
 const raw=await wallet.sign(tx)
 const signature=await base.sendRawTransaction(raw,{maxRetries:4})
 for(let i=0;i<45;i++){
 const status=(await base.getSignatureStatus(signature)).value
 if(status?.err)throw Error('Devnet rejected '+signature)
 if(status?.confirmationStatus&&status.confirmationStatus!=='processed')return signature
 await sleep(1000)
 }
 throw Error('Check devnet transaction '+signature)
}
export class Channel{
 code:string; key:Keypair; seq=0
 hash=''; stamp=0
 private renewing?:Promise<void>
 constructor(code:string,key:Keypair){this.code=code;this.key=key}
 async renew(){
 if(!this.renewing)this.renewing=er.getLatestBlockhash().then(h=>{
 this.hash=h.blockhash;this.stamp=Date.now()
 }).finally(()=>{this.renewing=undefined})
 return this.renewing
 }
 async post(kind:number,x=0,z=0,finish=false){
 if(!this.hash||Date.now()-this.stamp>5000)await this.renew()
 const signerKey=this.key.publicKey
 const ix=instruction(finish?'finish':'action',this.code,signerKey,undefined,++this.seq,kind,x,z)
 const tx=new Transaction({recentBlockhash:this.hash,feePayer:signerKey}).add(ix)
 tx.sign(this.key)
 const sig=await er.sendRawTransaction(tx.serialize(),{skipPreflight:kind===0&&!finish,maxRetries:0,preflightCommitment:'processed'})
 if(sig!==bs58.encode(tx.signature!))throw Error('Unexpected ER signature')
 return sig
 }
}
