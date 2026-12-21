import React,{useMemo,useRef} from 'react'
import {Canvas,useFrame} from '@react-three/fiber'
import * as T from 'three'
import {Game,Player} from './game'

function paint(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
 const el=document.createElement('canvas');el.width=w;el.height=h;draw(el.getContext('2d')!)
 const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map
}
function floor(){
 return paint(1800,1600,c=>{
 for(let y=0;y<1600;y+=20)for(let x=-Math.random()*240;x<1800;x+=240){
 c.fillStyle='hsl(31 58% '+(53+Math.random()*14)+'%)';c.fillRect(x,y,240,20)
 c.fillStyle='#60290029';c.fillRect(x,y,240,1);c.fillRect(x,y,1,20)
 for(let j=0;j<12;j++)c.fillRect(x+Math.random()*160,y+Math.random()*20,Math.random()*80,.45)
 }
 c.translate(900,300);c.fillStyle='#162331ed';c.fillRect(-245,-140,490,560)
 c.strokeStyle='#fff7dd';c.lineWidth=6;c.strokeRect(-720,-140,1440,1290);c.strokeRect(-245,-140,490,560)
 function arc(r:number,y=0,end=Math.PI){c.beginPath();c.arc(0,y,r,0,end);c.stroke()}
 arc(660);arc(180,420,Math.PI*2);arc(125)
 for(const x of [-660,660])c.fillRect(x-3,-140,6,140)
 c.textAlign='center';c.font='italic 900 96px Arial';c.fillStyle='#162331';c.fillText('COURTSIDE',0,870)
 c.fillStyle='#ff5716';c.fillRect(-260,900,520,13)
 })
}
function Box({x=0,y,z,w,h,d,color}:{x?:number,y:number,z:number,w:number,h:number,d:number,color:string}){
 return <mesh castShadow receiveShadow position={[x,y,z]}><boxGeometry args={[w,h,d]}/><meshStandardMaterial color={color}/></mesh>
}
function Court(){
 const wood=useMemo(floor,[])
 const banner=useMemo(()=>paint(2048,256,c=>{c.fillStyle='#13191e';c.fillRect(0,0,2048,256);c.font='italic 1000 186px Arial';c.fillStyle='#ff6324';c.textAlign='center';c.fillText('COURTSIDE   /   01',1024,193)}),[])
 return <>
 <mesh rotation-x={-Math.PI/2} position-z={5} receiveShadow><planeGeometry args={[18,16]}/><meshStandardMaterial map={wood} roughness={.54}/></mesh>
 <Box y={4} z={-3.2} w={23} h={10} d={.3} color="#212932"/>
 <mesh position={[0,5.8,-3]}><planeGeometry args={[14,1.75]}/><meshBasicMaterial map={banner}/></mesh>
 {[-1,1].map(s=><group key={s} position-x={s*9}>
 <Box y={4} z={5} w={.2} h={10} d={18} color="#28333d"/>
 {Array.from({length:10},(_,i)=><group key={i} position-z={i*1.75-2}>
 <Box y={4.8} z={0} w={.24} h={4.4} d={1.5} color="#96b5d0"/>
 <Box y={1} z={0} w={.45} h={2} d={1.68} color="#111c2a"/>
 </group>)}
 <Box y={2.15} z={5} w={.4} h={.1} d={16} color="#ff5900"/>
 </group>)}
 <Box y={1.7} z={-1.6} w={.32} h={3.4} d={.32} color="#141a21"/>
 <Box y={3.3} z={-1} w={.14} h={.14} d={1.3} color="#141a21"/>
 <mesh position={[0,3.46,-.47]}><boxGeometry args={[2,1.24,.06]}/><meshStandardMaterial transparent opacity={.55} color="white"/></mesh>
 {[1,.38].map(r=><group key={r} position={[0,3.05+r*.31,-.426]}>
 {[-1,1].map(s=><group key={s}><Box x={r*s} y={0} z={0} w={.05} h={r*1.24} d={.04} color="#f8ffff"/><Box y={r*.62*s} z={0} w={2*r} h={.05} d={.04} color="#f8ffff"/></group>)}</group>)}
 <mesh rotation-x={1.571} position-y={3.05}><torusGeometry args={[.34,.036,10,48]}/><meshStandardMaterial color="#ff4200"/></mesh>
 <mesh position-y={2.8}><cylinderGeometry args={[.33,.2,.5,15,5,true]}/><meshBasicMaterial wireframe color="white"/></mesh>
 </>
}
function Athlete({p,id,active}:{p:Player,id:number,active:boolean}){
 const body=useRef<T.Group>(null!),arms=useRef<T.Group[]>([]),legs=useRef<T.Group[]>([])
 const kit=id?'#2063cf':'#ff5315',skin=id?'#bd7852':'#804026'
 const number=useMemo(()=>paint(256,256,c=>{c.fillStyle=kit;c.fillRect(0,0,256,256);c.fillStyle='#fff';c.textAlign='center';c.font='bold 42px Arial';c.fillText(id?'AWAY':'HOME',128,57);c.font='bold 178px Arial';c.fillText(id?'23':'07',128,212)}),[])
 useFrame(()=>{
 body.current.position.set(p.x,Math.sin(p.jump*5.6)*.48+Math.abs(Math.sin(p.run))*.045,p.z)
 body.current.rotation.y=Math.atan2(p.x,p.z)
 for(let i=0;i<2;i++){
 const stride=Math.sin(p.run)*(i?1:-1)
 legs.current[i].rotation.x=stride*.65
 arms.current[i].rotation.x=p.jump||p.charge?2.55:stride*-.56+(i?.72:.14)
 }
 })
 function part(y:number,top:number,base:number,h:number,color:string){return <mesh castShadow position-y={y}><cylinderGeometry args={[top,base,h,16]}/><meshStandardMaterial color={color}/></mesh>}
 return <group ref={body}>
 {active&&<mesh rotation-x={-1.571} position-y={.025}><ringGeometry args={[.54,.59,48]}/><meshBasicMaterial color="#fff"/></mesh>}
 <group scale-z={.68}>{part(1.23,.335,.245,.6,kit)}{part(.98,.26,.27,.05,'white')}{part(.9,.28,.29,.13,kit)}</group>
 <mesh position={[0,1.25,.203]}><planeGeometry args={[.36,.419]}/><meshStandardMaterial map={number}/></mesh>
 {part(1.56,.105,.11,.19,skin)}
 <mesh castShadow position-y={1.77} scale={[.166,.222,.18]}><sphereGeometry/><meshStandardMaterial color={skin}/></mesh>
 <mesh position={[0,1.92,.02]} scale={[.182,id?.08:.14,.19]}><sphereGeometry/><meshStandardMaterial color="#171212"/></mesh>
 {part(1.88,.18,.18,.046,'white')}
 {[-1,1].map((s,i)=><group key={s}>
 <mesh position={[s*.065,1.77,-.166]}><sphereGeometry args={[.016]}/><meshBasicMaterial color="black"/></mesh>
 <group ref={v=>{if(v)arms.current[i]=v}} position={[s*.31,1.45,0]} rotation-z={s*.17}>
 {part(-.155,.098,.075,.37,skin)}
 <group position-y={-.32} rotation-x={.55}>{part(-.15,.081,.055,.33,id?skin:'#24242c')}{part(-.35,.066,.069,.13,skin)}</group></group>
 <group ref={v=>{if(v)legs.current[i]=v}} position={[s*.15,.93,0]}>
 {part(-.155,.135,.148,.39,kit)}{part(-.34,.148,.149,.035,'white')}
 {part(-.49,.092,.08,.29,skin)}{part(-.716,.086,.061,.25,'white')}
 <Box y={-.85} z={-.055} w={.18} h={.145} d={.34} color="#f6eee4"/>
 <Box y={-.91} z={-.055} w={.19} h={.04} d={.35} color={kit}/>
 </group></group>)}
 </group>
}
function World({g,home}:{g:Game,home:boolean}){
 const ball=useRef<T.Group>(null!)
 useFrame(({camera,size},dt)=>{
 let left=Math.min(.15,dt)
 while(left>0){const step=Math.min(left,1/120);g.step(step);left-=step}
 const {x,y,z}=g.ball
 ball.current.position.set(home?-.49:x,home?.63+Math.abs(Math.sin(performance.now()/180))*.55:y,home?6.8:z)
 ball.current.rotation.x+=dt*3
 const a=g.p[0],wide=size.width>size.height
 const target=home?new T.Vector3(wide?-3:-2,1.65,3.6):new T.Vector3(a.x*.88,4.5,a.z+(wide?5:7))
 camera.position.lerp(target,home?1:1-Math.exp(-dt*9))
 camera.lookAt(home?new T.Vector3(wide?.45:-.7,1.13,7):new T.Vector3(a.x*.55,1.32,a.z*.53))
 })
 return <><Court/>{g.p.map((p,i)=><Athlete key={i} p={p} id={i} active={!home&&i===0}/>)}<group ref={ball}>
 <mesh castShadow><sphereGeometry args={[.135,32,20]}/><meshStandardMaterial color="#f56a13"/></mesh>
 {[0,1.57, .77].map(v=><mesh key={v} rotation={[v===.77?1.57:0,v,0]}><torusGeometry args={[.135,.004,6,32]}/><meshBasicMaterial color="#241514"/></mesh>)}</group></>
}
export default function Scene({g,home}:{g:Game,home:boolean}){
 return <Canvas shadows dpr={[1,1.5]} camera={{position:[0,4,12],fov:55}}><color attach="background" args={['#202731']}/><hemisphereLight intensity={1.75} groundColor="#ffc698"/><directionalLight position={[4,9,4]} intensity={2.35} castShadow shadow-mapSize={[1536,1536]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14}/><World g={g} home={home}/></Canvas>
}
