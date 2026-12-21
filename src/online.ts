import {Keypair,PublicKey,Transaction} from '@solana/web3.js'
import {Game,clamp} from './game'
import {Channel,base,er,program,room,read,decode,sendBase,instruction,delegation,type Wallet,type State} from './chain'
import type {Wallet as StandardWallet, WalletAccount} from '@wallet-standard/base'

export function adapter(w:StandardWallet,a:WalletAccount):Wallet{
 return {address:a.address,async sign(tx:Transaction){
 const api=w.features['solana:signTransaction'] as {signTransaction(input:{account:WalletAccount,transaction:Uint8Array,chain:string}):Promise<{signedTransaction:Uint8Array}[]>}|undefined
 if(!api)throw Error('Wallet must support signing Solana transactions.')
 const [out]=await api.signTransaction({account:a,chain:'solana:devnet',transaction:tx.serialize({requireAllSignatures:false,verifySignatures:false})})
 return out.signedTransaction
 }}
}
const short=(s:string)=>s.slice(0,4)+'…'+s.slice(-3)
export class Online extends Game{
 code:string;wallet:Wallet;channel:Channel;side:number
 state?:State;message='Checking devnet…';opponent='Waiting';verified=false
 private stopped=false;private busy=false;private waiting=false;private active=false
 private lastMove=0;private lastTick=0;private stamp=0;private retry=0;private start=0
 private timer?:ReturnType<typeof setInterval>;private sub?:number
 private flight=0;private first=true;private checkBase=0
 constructor(code:string,wallet:Wallet,key:Keypair,side:number){
 super();this.code=code;this.wallet=wallet;this.channel=new Channel(code,key);this.side=side
 }
 get link(){return 'https://explorer.solana.com/address/'+room(this.code).toBase58()+'?cluster=devnet'}
 static async enter(wallet:Wallet,requested?:string){
 const code=requested||Keypair.generate().publicKey.toBase58().slice(0,8).toUpperCase()
 const address=room(code),payer=new PublicKey(wallet.address)
 const id='court:'+wallet.address+':'+code
 const stored=sessionStorage.getItem(id)
 const key=stored?Keypair.fromSeed(Uint8Array.from(JSON.parse(stored))):Keypair.generate()
 const info=await base.getAccountInfo(address)
 if(info&&!info.owner.equals(program)&&!info.owner.equals(delegation))throw Error('Unexpected room owner')
 if(requested&&!info)throw Error('Room not found on devnet.')
 const s=info&&decode(info.data)
 let side=s?s.players.indexOf(wallet.address):-1
 if(side>=0&&s){
 if(s.keys[side]!==key.publicKey.toBase58())throw Error('Reopen this room in the original tab.')
 }else{
 if(s&&s.players[1]!==PublicKey.default.toBase58())throw Error('Room full.')
 if(s&&s.entry!==100)throw Error('Unexpected entry amount.')
 side=requested?1:0
 // Tab-only, unfunded key authorized for this one room. Wallet secrets never enter the app.
 sessionStorage.setItem(id,JSON.stringify(Array.from(key.secretKey.slice(0,32))))
 await sendBase(wallet,instruction(requested?'join':'create',code,payer,key.publicKey))
 }
 return new Online(code,wallet,key,side)
 }
 connect(){
 this.timer=setInterval(()=>void this.poll(),800)
 void this.poll()
 }
 close(){
 this.stopped=true;this.live=false;clearInterval(this.timer)
 if(this.sub!==undefined)void er.removeAccountChangeListener(this.sub).catch(()=>{})
 }
 private fail(e:unknown){
 if(this.stopped||this.verified)return
 // A heartbeat can arrive after the final basket, or after the other
 // signer has already returned the account to devnet. Recheck ownership.
 if(this.state?.winner&&e instanceof Error&&/0x1770|read-only account/i.test(e.message)){
 this.message='Checking settlement on devnet…'
 return
 }
 this.message=(e instanceof Error?e.message:'Connection lost').slice(0,145)
 if(this.live)this.say('RECONNECTING')
 }
 private async poll(){
 if(this.busy||this.stopped||this.waiting)return
 this.busy=true
 try{
 if(!this.active||this.state?.winner||Date.now()>this.checkBase){
 this.checkBase=Date.now()+12000
 const info=await base.getAccountInfo(room(this.code))
 if(!info)throw Error('Waiting for devnet confirmation')
 if(info.owner.equals(program)){
 const s=decode(info.data)
 if(s.winner){
 if(s.points[s.winner-1]!==200||s.points[2-s.winner]!==0)throw Error('Inconsistent award')
 if(s.players[this.side]!==this.wallet.address||s.code!==this.code||!s.routed)throw Error('Unrecognized result')
 this.receive(s);this.verified=true;this.message='Confirmed on Solana devnet'
 clearInterval(this.timer);return
 }
 if(s.players[1]===PublicKey.default.toBase58()){this.message='Waiting for a second wallet…';return}
 this.opponent=short(s.players[1-this.side])
 if(this.side===0){
 this.message='Approve delegation in your wallet'
 try{await sendBase(this.wallet,instruction('delegate',this.code,new PublicKey(this.wallet.address)))}
 catch(e){this.waiting=true;throw e}
 }else this.message='Waiting for host delegation…'
 return
 }
 if(!info.owner.equals(delegation))throw Error('Unexpected room owner')
 if(this.state?.winner){
 if(Date.now()>this.retry){
 this.retry=Date.now()+9000
 this.message='Committing result to devnet…'
 await this.channel.post(4,0,0,true)
 }
 return
 }
 if(!this.active){
 this.message='Connecting to MagicBlock EU…'
 this.active=true
 this.sub=er.onAccountChange(room(this.code),a=>{if(a.owner.equals(program))this.receive(decode(a.data))},'processed')
 }
 }
 const s=await read(er,this.code)
 if(!s||!s.routed){this.checkBase=0;return}
 this.receive(s)
 if(s.winner)return
 if(Date.now()-this.channel.stamp>3000)await this.channel.renew()
 if(this.stopped||this.state?.winner)return
 if(!s.end||Date.now()-this.lastTick>1300){
 this.lastTick=Date.now()
 await this.channel.post(4)
 }
 }catch(e){this.fail(e)}finally{this.busy=false}
 }
 get retryable(){return this.waiting}
 resume(){this.waiting=false;void this.poll()}
 receive(s:State){
 if(this.stopped||!s.routed||s.code!==this.code||s.keys[this.side]!==this.channel.key.publicKey.toBase58())return
 const prev=this.state
 if(prev&&(s.updated<prev.updated||s.seq.some((v,i)=>v<prev.seq[i])))return
 if(prev&&s.seq.every((v,i)=>v===prev.seq[i]))return
 this.state=s;this.stamp=performance.now()
 this.channel.seq=Math.max(this.channel.seq,s.seq[this.side])
 this.opponent=short(s.players[1-this.side])
 if(!s.end){this.message='Waiting for both players on MagicBlock…';return}
 if(this.winner<0)this.live=true
 this.message=''
 for(let i=0;i<2;i++){
 const k=i^this.side,p=this.p[i]
 if(this.first)[p.x,p.z]=s.pos[k]
 p.score=s.score[k]
 if(s.guard[k]&&s.guard[k]!==prev?.guard[k])p.jump=.55
 }
 this.first=false;this.owner=s.owner^this.side
 if(s.shot&&s.shot!==prev?.shot&&s.updated-s.shot<100){
 this.flight=.85;this.p[s.shooter^this.side].jump=.52;this.say(s.made?'+2  •  BUCKET':'MISS')
 }
 if(s.winner){
 this.winner=(s.winner-1)^this.side;this.live=false;this.message='Confirming result…'
 if(this.winner===1)this.retry=Date.now()+15000
 }
 }
 private post(kind:number,x=0,z=0){
 if(this.stopped||!this.live)return
 void this.channel.post(kind,x,z).catch(e=>this.fail(e))
 }
 override defend(){if(this.owner!==0)this.post(3)}
 override shoot(){
 if(this.start||this.state?.charge&&this.owner===0)this.post(2)
 this.start=0;this.p[0].charge=0
 }
 override step(dt:number){
 const s=this.state
 if(!this.live||!s)return
 this.t+=dt
 const now=performance.now(),age=(now-this.stamp)/1000
 this.time=Math.max(0,s.end-s.now-age)
 if(age>4){this.say('RECONNECTING');return}
 const k=(...names:string[])=>+names.some(v=>this.keys.has(v))
 const dx=this.stick[0]+k('KeyD','ArrowRight')-k('KeyA','ArrowLeft')
 const dz=this.stick[1]+k('KeyS','ArrowDown')-k('KeyW','ArrowUp')
 const n=Math.max(1,Math.abs(dx)+Math.abs(dz))
 const a=this.p[0],b=this.p[1]
 if(now-this.lastMove>110&&(dx||dz)){
 this.lastMove=now;this.post(0,Math.round(dx/n*55),Math.round(dz/n*55))
 }
 for(let i=0;i<2;i++){
 const p=this.p[i],[x,z]=s.pos[i^this.side]
 const moving=!i&&(dx||dz)
 const f=1-Math.exp(-dt*(moving?5:13))
 p.run=moving||Math.hypot(p.x-x,p.z-z)>.08?p.run+dt*11:0
 p.x=clamp(p.x+(x-p.x)*f+(i?0:dx/n*dt*5),-6.7,6.7)
 p.z=clamp(p.z+(z-p.z)*f+(i?0:dz/n*dt*5),.7,11)
 p.jump=Math.max(0,p.jump-dt)
 }
 this.flight=Math.max(0,this.flight-dt)
 if(this.owner===0&&!this.flight&&k('Space')){
 if(!this.start){this.start=now;this.post(1)}
 a.charge=Math.min(1,(now-this.start)/1000)
 }else{this.start=0;a.charge=0}
 b.charge=this.owner===1&&s.charge?Math.min(1,(s.updated-s.charge)/100+age):0
 if(this.flight){
 const u=1-this.flight/.85
 this.ball.x=s.origin[0]*(1-u)+(s.made?0:.64*u)
 this.ball.z=s.origin[1]*(1-u)
 this.ball.y=2.35+.7*u+6*u*(1-u)
 }else{
 const p=this.p[this.owner]
 this.ball.x=p.x+(p.charge?.16:.48);this.ball.z=p.z-.32
 this.ball.y=p.charge?1.45+p.charge:.13+Math.abs(Math.sin(this.t*8))*1.02
 }
 }
}
