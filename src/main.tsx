import './polyfill'
import React,{useEffect,useState} from 'react'
import {Online,adapter} from './online'
import type {Wallet} from './chain'
import type {WalletAccount} from '@wallet-standard/base'
import {createRoot} from 'react-dom/client'
import {getWallets} from '@wallet-standard/app'
import {Game,clamp,pool} from './game'
import Scene from './scene'
import './style.css'

function App(){
 const [g,set]=useState(new Game()),[,refresh]=useState(0),[wallet,connect]=useState('Connect wallet'),[msg,error]=useState('')
 const charge=g.p[0].charge
 const green=charge>=.52&&charge<=.84
 const home=!g.live&&g.winner<0
 const [account,save]=useState<Wallet>(),[code,edit]=useState(''),[busy,lock]=useState(false)
 const online=g instanceof Online?g:null
 useEffect(()=>{online?.connect();return ()=>online?.close()},[online])
 useEffect(()=>{
 const tick=setInterval(()=>refresh(n=>n+1),32)
 const down=(e:KeyboardEvent)=>{if(!g.live)return
 if(e.code==='Space')e.preventDefault()
 if(!e.repeat&&e.code==='KeyE')g.defend(0)
 g.keys.add(e.code)}
 const up=(e:KeyboardEvent)=>{g.keys.delete(e.code);if(e.code==='Space')g.shoot(0)}
 const reset=()=>{g.keys.clear();g.stick=[0,0];g.p[0].charge=0}
 window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',reset)
 return ()=>{clearInterval(tick);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',reset)}
 },[g])
 async function login(){
 try{
 const w=getWallets().get().find(w=>w.chains.includes('solana:devnet')&&w.features['standard:connect'])
 if(!w)throw Error('Open in a Solana wallet browser or install a Wallet Standard extension.')
 const api=w.features['standard:connect'] as {connect:()=>Promise<{accounts:WalletAccount[]}>}
 const {accounts}=await api.connect()
 const a=accounts[0].address;connect(a.slice(0,5)+'…'+a.slice(-4));error('')
 const next=adapter(w,accounts[0]);save(next);return next
 }catch(e){error(e instanceof Error?e.message:'Connection declined')}
 }
 async function enter(join:boolean){
 lock(true);error('')
 try{
 const who=account||await login()
 if(who)set(await Online.enter(who,join?code:undefined))
 }catch(e){error((e instanceof Error?e.message:'Check your devnet wallet').slice(0,180))}
 finally{lock(false)}
 }
 function stick(e:React.PointerEvent){
 if(e.type==='pointerdown')e.currentTarget.setPointerCapture(e.pointerId)
 if(!e.currentTarget.hasPointerCapture(e.pointerId))return
 const r=e.currentTarget.getBoundingClientRect()
 g.stick=[clamp((e.clientX-r.left-r.width/2)/38,-1,1),clamp((e.clientY-r.top-r.height/2)/38,-1,1)]
 }
 return <><Scene g={g} home={home}/>
 {home||g.winner>=0?<main>
 <header><strong>◉ &nbsp; COURTSIDE</strong>{wallet.includes('…')?<span>{wallet}</span>:<button onClick={login}>{wallet}</button>}</header>
 {msg&&<aside>{msg}</aside>}
 <section><small>01 &nbsp; / &nbsp; HALF COURT &nbsp; • &nbsp; {online?'MAGICBLOCK DEVNET':'PRACTICE'}</small>
 {online?<><h1 className="room">{home?online.code:g.winner===0?'YOU WIN':'YOU LOSE'}</h1>
 <p>{home?'Share the room code • Stay in this tab':g.p[0].score+' — '+g.p[1].score+' • You +'+online.state?.points[online.side]+' / Rival +'+online.state?.points[1-online.side]+' demo CP'}</p>
 <p>{wallet} vs {online.opponent}</p><p className="status">{online.message}</p>
 <a href={online.link} target="_blank" rel="noreferrer">View match on Solana ↗</a>
 {online.retryable&&<button onClick={()=>online.resume()}>Retry delegation</button>}
 <button onClick={()=>set(new Game())}>Back to menu</button></>:<>
 <h1>{home?<>COURT<br/><em>SIDE.</em></>:g.winner===0?'YOU WIN':'CPU WINS'}</h1>
 {home?<p>1 vs 1 &nbsp; / &nbsp; 60 seconds &nbsp; / &nbsp; First to 5+</p>:<p>{g.p[0].score} — {g.p[1].score} &nbsp; • &nbsp; You +{pool(g.winner,0,100)} / CPU +{pool(g.winner,1,100)} demo CP</p>}
 <button disabled={busy} className="play" onClick={()=>{const m=new Game();m.live=true;m.ai=2;set(m);error('')}}>{home?'Play practice':'Play again'} &nbsp; ↗</button>
 {home&&<div className="network"><button disabled={busy} onClick={()=>enter(false)}>{busy?'Connecting…':'Create match'}</button>
 <input aria-label="Room code" placeholder="ROOM CODE" value={code} maxLength={8} onChange={e=>edit(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''))}/>
 <button disabled={busy||code.length!==8} onClick={()=>enter(true)}>Join</button></div>}
 </>}
 <p>100 demo COURT POINTS each • Winner takes 200</p>
 </section>
 <footer>WASD / arrows &nbsp; Move　 Space &nbsp; Hold & release　 E &nbsp; Steal / block</footer>
 </main>:<>
 <div className="hud">YOU <b>{g.p[0].score}</b><time>{g.time>59?'1:00':g.time?'0:'+String(Math.ceil(g.time)%60).padStart(2,'0'):'OT'}</time><b>{g.p[1].score}</b> {online?.opponent||'CPU'}</div>
 <button className="exit" onClick={()=>set(new Game())}>Exit</button>
 <div className="notice">{g.t<g.until?g.notice:g.time===0?'SUDDEN DEATH':g.owner===0?'YOUR BALL':g.owner===1?'DEFEND':'LOOSE BALL'}</div>
 <div className={green?'meter green':'meter'}>{charge>0&&<strong>{green?'RELEASE':charge<.52?'HOLD':'LATE'}</strong>}<i style={{left:charge*100+'%'}}/></div>
 <footer>WASD / arrows　Move　　 Space　Release in green　　 E　Steal / block</footer>
 <div className="touch"><div className="pad" onPointerDown={stick} onPointerMove={stick} onLostPointerCapture={()=>g.stick=[0,0]}><div style={{transform:'translate('+g.stick[0]*35+'px,'+g.stick[1]*35+'px)'}}/></div>
 <button onPointerDown={()=>g.defend(0)}>Guard</button>
 <button onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);g.keys.add('Space')}} onLostPointerCapture={()=>{g.keys.delete('Space');g.shoot(0)}}>Shoot</button></div></>}
 </>
}
createRoot(document.getElementById('root')!).render(<App/>)

