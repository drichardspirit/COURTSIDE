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
 c.fillStyle='hsl(31 58% '+(44+Math.random()*13)+'%)';c.fillRect(x,y,240,20)
 c.fillStyle='#60290029';c.fillRect(x,y,240,1);c.fillRect(x,y,1,20)
 for(let j=0;j<12;j++)c.fillRect(x+Math.random()*160,y+Math.random()*20,Math.random()*80,.45)
 }
 const sheen=c.createLinearGradient(0,0,1800,350)
 for(const x of [0,.25,.5,.75,1])sheen.addColorStop(x,x===.25||x===.75?'#fff4cf30':'#54230912')
 c.fillStyle=sheen;c.fillRect(0,0,1800,1600)
 // Broken highlights across individual varnished boards, baked once.
 for(const x of [180,490,1280,1600]){
 for(let y=0;y<1600;y+=4){
 const a=x+Math.sin(y*.016)*12+Math.random()*32
 const w=54+Math.random()*82
 const gl=c.createLinearGradient(a-w,0,a+w,0)
 gl.addColorStop(0,'#fff6d000');gl.addColorStop(.5,'#ffedb84a');gl.addColorStop(1,'#fff6d000')
 c.fillStyle=gl;c.fillRect(a-w,y,2*w,4)
 }
 }
 c.translate(900,300);c.fillStyle='#111925ed';c.fillRect(-245,-140,490,560)
 c.strokeStyle='#fff7dd';c.lineWidth=6;c.strokeRect(-720,-140,1440,1290);c.strokeRect(-245,-140,490,560)
 function arc(r:number,y=0,end=Math.PI){c.beginPath();c.arc(0,y,r,0,end);c.stroke()}
 arc(660);arc(180,420,Math.PI*2);arc(125)
 c.fillStyle=c.strokeStyle
 for(const sign of [-1,1]){
 c.fillRect(sign*660-3,-140,6,140)
 for(const z of [70,160,250,340])c.fillRect(sign*248,z,sign*35,6)
 }
 c.textAlign='center';c.font='italic 900 96px Arial';c.fillStyle='#162331';c.fillText('COURTSIDE',0,870)
 c.fillStyle='#ff5716';c.fillRect(-260,900,520,13)
 })
}
function Box({x=0,y,z,w,h,d,color}:{x?:number,y:number,z:number,w:number,h:number,d:number,color:string}){
 return <mesh castShadow receiveShadow position={[x,y,z]}><boxGeometry args={[w,h,d]}/><meshStandardMaterial color={color}/></mesh>
}
function Net(){
 const cords=useMemo(()=>{
 const points:T.Vector3[]=[]
 for(let i=0;i<14;i++)for(const side of [-1,1]){
 for(let k=0;k<6;k++)for(const row of [k,k+1]){
 const a=(2*i+side*row)*Math.PI/14,r=.19+.14*(1-row/6)**2
 points.push(new T.Vector3(Math.cos(a)*r,3.05-row*.085,Math.sin(a)*r))
 }
 }
 return new T.BufferGeometry().setFromPoints(points)
 },[])
 return <lineSegments geometry={cords}><lineBasicMaterial color="#fffdf5"/></lineSegments>
}
function stands(){
 return paint(2048,512,c=>{
 c.fillStyle='#10121a';c.fillRect(0,0,2048,512)
 const dot=(x:number,y:number,r:number,h:number,col:string)=>{
 c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);c.fill()
 }
 for(let row=0;row<3;row++){
 const y=72+row*120
 for(let i=0;i<23;i++){
 const x=i*94+(row%2)*41,top=y+Math.random()*32
 const shirt=['#242d39','#994322','#515762','#121820','#313f63','#807975'][Math.floor(Math.random()*6)]
 dot(x,top+96,45,70,shirt)
 dot(x,top+90,28,47,'#ffffff0c')
 dot(x,top+31,15,10,'#15151a')
 dot(x-34,top+82,10,36,'#08081250');dot(x+34,top+82,10,36,'#08081250')
 dot(x,top,24,31,['#87492d','#b67b58','#593224'][i%3])
 dot(x+6,top+6,15,21,'#31150745')
 dot(x,top-19,26,17,'#171418')
 dot(x,top+14,7,2,'#3d1b13')
 dot(x-9,top,3,2,'#231610');dot(x+9,top,3,2,'#231610')
 dot(x-31,top+92,9,30,shirt);dot(x+31,top+92,9,30,shirt)
 }
 }
 const shade=c.createLinearGradient(0,0,0,385)
 shade.addColorStop(0,'#070914ec');shade.addColorStop(.76,'#07091473');shade.addColorStop(1,'#090914df')
 c.fillStyle=shade;c.fillRect(0,0,2048,385)
 c.fillStyle='#131419';c.fillRect(0,385,2048,127)
 c.fillStyle='#ff691d';c.shadowColor='#ff4800';c.shadowBlur=12
 for(const y of [385,505])c.fillRect(0,y,2048,6)
 c.font='italic 900 75px Arial'
 for(let i=0;i<4;i++)c.fillText('COURTSIDE',30+512*i,474)
 })
}
function Court(){
 const wood=useMemo(floor,[]),crowd=useMemo(stands,[])
 const banner=useMemo(()=>paint(2048,256,c=>{c.fillStyle='#13191e';c.fillRect(0,0,2048,256);c.font='italic 1000 186px Arial';c.fillStyle='#ff6324';c.textAlign='center';c.fillText('COURTSIDE   /   01',1024,193)}),[])
 return <>
 <mesh rotation-x={-Math.PI/2} position-z={5} receiveShadow><planeGeometry args={[18,16]}/><meshStandardMaterial map={wood} roughness={.32}/></mesh>
 <Box y={4} z={-3.2} w={23} h={10} d={.3} color="#151925"/>
 <mesh position={[0,5.79,-3]}><planeGeometry args={[9.6,1.2]}/><meshBasicMaterial map={banner}/></mesh>
 {[-1,1].map(s=><group key={s} position-x={s*9}>
 <mesh position={[-s*.74,1.57,5]} rotation-y={-s*Math.PI/2}>
 <planeGeometry args={[16,3.2]}/><meshBasicMaterial map={crowd}/>
 </mesh>
 <mesh position={[-s*2.1,3.1,-2.96]}><planeGeometry args={[.065,5.8]}/><meshBasicMaterial color="#ff943e"/></mesh>
 <pointLight position={[-s*2.1,4,-2.45]} intensity={7} distance={4} color="#ff7331"/>
 <Box y={4} z={5} w={.2} h={10} d={18} color="#28333d"/>
 {Array.from({length:10},(_,i)=><group key={i} position-z={i*1.75-2}>
 <Box y={4.8} z={0} w={.24} h={4.4} d={1.5} color="#202330"/>
 <Box y={1} z={0} w={.45} h={2} d={1.68} color="#111c2a"/>
 </group>)}
 <Box y={2.15} z={5} w={.4} h={.1} d={16} color="#090e17"/>
 </group>)}
 <Box y={1.7} z={-1.6} w={.32} h={3.4} d={.32} color="#141a21"/>
 <Box y={3.3} z={-1} w={.14} h={.14} d={1.3} color="#141a21"/>
 <mesh position={[0,3.46,-.47]}><boxGeometry args={[2,1.24,.06]}/><meshStandardMaterial transparent opacity={.32} roughness={.12} color="#bde9ff"/></mesh>
 {[1,.38].map(r=><group key={r} position={[0,3.05+r*.31,-.426]}>
 {[-1,1].map(s=><group key={s}><Box x={r*s} y={0} z={0} w={.05} h={r*1.24} d={.04} color="#f8ffff"/><Box y={r*.62*s} z={0} w={2*r} h={.05} d={.04} color="#f8ffff"/></group>)}</group>)}
 <mesh rotation-x={1.571} position-y={3.05}><torusGeometry args={[.34,.036,10,48]}/><meshStandardMaterial color="#ff4200"/></mesh>
 <Box y={3.03} z={-.38} w={.21} h={.1} d={.12} color="#ed4410"/><Net/>
 </>
}
// Ring heights and radii define the silhouette around each existing joint.
function Form({rings,color,depth=1}:{rings:number[][],color:string,depth?:number}){
 const profile=useMemo(()=>rings.map(([y,r])=>new T.Vector2(r,y)),[rings])
 return <mesh castShadow scale-z={depth}><latheGeometry args={[profile,18]}/><meshStandardMaterial color={color} roughness={.63}/></mesh>
}
const Athlete=React.memo(function Athlete({p,id,active,game}:{p:Player,id:number,active:boolean,game:Game}){
 const body=useRef<T.Group>(null!),arms=useRef<T.Group[]>([]),legs=useRef<T.Group[]>([])
 const knees=useRef<T.Group[]>([]),elbows=useRef<T.Group[]>([])
 const kit=id?'#2063cf':'#ff5315',skin=id?'#bd7852':'#804026'
 const number=useMemo(()=>paint(256,256,c=>{c.fillStyle='#fff';c.textAlign='center';c.font='bold 42px Arial';c.fillText(id?'AWAY':'HOME',128,57);c.font='bold 178px Arial';c.fillText(id?'23':'07',128,212)}),[])
 useFrame((_,dt)=>{
 const blend=1-Math.exp(-dt*22),hasBall=game.owner===id
 const bounce=Math.abs(Math.sin(game.live?game.t*8:performance.now()/180))
 const load=Math.min(1,p.charge*4)
 body.current.position.set(p.x,Math.sin(p.jump*5.6)*.48+Math.abs(Math.sin(p.run))*.045-.065*load+.009*Math.sin(game.t*3),p.z)
 const rival=game.p[1-id]
 const guarding=game.live&&game.owner===1-id&&!p.jump
 const angle=guarding?Math.atan2(p.x-rival.x,p.z-rival.z):Math.atan2(p.x,p.z)
 const turn=angle-body.current.rotation.y
 body.current.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*blend
 body.current.rotation.x=-(load*.08+(guarding?.12:0)+(p.run?.07:0))
 for(let i=0;i<2;i++){
 const stride=Math.sin(p.run)*(i?1:-1)
 const lower=Math.max(0,-stride)*.88+.42*load+(guarding?.42:0)
 arms.current[i].rotation.z=(i?1:-1)*(guarding?.79:p.charge?-.21:.16)
 const pose=(joint:T.Group,angle:number)=>joint.rotation.x+=(angle-joint.rotation.x)*blend
 pose(legs.current[i],stride*.6+lower*.45)
 pose(knees.current[i],-lower)
 const dribble=hasBall&&i===1
 pose(arms.current[i],p.jump?(i?2.85:2.47):load?1.12+load*.84:guarding?.7:dribble?.03+bounce*.54:-stride*.56+.14)
 pose(elbows.current[i],p.jump?.23:load?1.05:dribble?.14+bounce*.96:.51)
 }
 })
 function part(y:number,top:number,base:number,h:number,color:string){return <mesh castShadow position-y={y}><cylinderGeometry args={[top,base,h,16]}/><meshStandardMaterial color={color}/></mesh>}
 return <group ref={body}>
 {active&&<mesh rotation-x={-1.571} position-y={.025}><ringGeometry args={[.54,.59,48]}/><meshBasicMaterial color="#fff"/></mesh>}
 <group scale-z={.76}>
 <Form color={kit} rings={[[.91,.198],[.97,.211],[1,.202],[1.05,.216],[1.08,.206],[1.25,.232],[1.43,.264],[1.49,.274],[1.53,.223],[1.56,.11],[1.56,0]]}/>
 {part(.969,.213,.213,.025,'white')}{part(.905,.211,.222,.105,kit)}
 {part(1.557,.12,.14,.018,'white')}
 </group>
 <mesh position-y={1.25} scale-z={.76}><cylinderGeometry args={[.276,.216,.36,20,1,true,-.79,1.58]}/><meshStandardMaterial map={number} transparent depthWrite={false}/></mesh>
 {part(1.59,.088,.1,.165,skin)}
 <Form color={skin} depth={1.14} rings={[[1.625,0],[1.63,.075],[1.67,.102],[1.735,.126],[1.81,.13],[1.87,.116],[1.915,.074],[1.92,0]]}/>
 <mesh position={[0,1.748,-.142]} scale={[.021,.036,.024]}><sphereGeometry args={[1,10,8]}/><meshStandardMaterial color={skin}/></mesh>
 <Box y={1.697} z={-.131} w={.056} h={.009} d={.012} color="#492519"/>
 <mesh position={[0,1.879,.02]} scale={[.139,id?.066:.108,.152]}><sphereGeometry/><meshStandardMaterial color="#171212"/></mesh>
 {!id&&part(1.84,.139,.139,.034,'white')}
 {[-1,1].map((s,i)=><group key={s}>
 <mesh position={[s*.124,1.75,0]} scale={[.034,.055,.034]}><sphereGeometry args={[1,10,8]}/><meshStandardMaterial color={skin}/></mesh>
 <mesh position={[s*.049,1.77,-.135]}><sphereGeometry args={[.011]}/><meshBasicMaterial color="black"/></mesh>
 <group ref={v=>{if(v)arms.current[i]=v}} position={[s*.262,1.461,0]} rotation-z={s*.17}>
 <Form color={skin} rings={[[-.36,.04],[-.312,.061],[-.265,.065],[-.17,.087],[-.104,.081],[-.06,.094],[.015,.09],[.061,.054],[.074,0]]}/>
 <group ref={v=>{if(v)elbows.current[i]=v}} position-y={-.32}><Form color={id||!i?skin:'#191923'} rings={[[-.301,.044],[-.236,.047],[-.112,.068],[-.056,.074],[.008,.061],[.049,0]]}/>
 {part(-.276,.049,.05,.034,'white')}
 <mesh position-y={-.351} scale={[.054,.094,.044]}><sphereGeometry args={[1,12,10]}/><meshStandardMaterial color={skin}/></mesh></group></group>
 <group ref={v=>{if(v)legs.current[i]=v}} position={[s*.12,.93,0]}>
 <Form color={kit} depth={1.13} rings={[[-.35,.122],[-.317,.124],[-.29,.119],[-.164,.127],[-.029,.116],[.028,.097],[.028,0]]}/>
 {part(-.329,.13,.13,.02,'white')}
 {part(-.39,.092,.08,.14,skin)}<group position-y={-.44} ref={v=>{if(v)knees.current[i]=v}}><Form color={skin} depth={1.12} rings={[[-.2,.063],[-.128,.082],[-.086,.084],[-.034,.074],[.027,.077],[.052,.068]]}/>{part(-.276,.076,.055,.25,'white')}{part(-.2,.076,.076,.018,kit)}
 <mesh castShadow position={[0,-.402,-.06]} scale={[.097,.09,.18]}><sphereGeometry args={[1,14,10]}/><meshStandardMaterial color="#f6eee4"/></mesh>
 <Box y={-.406} z={.046} w={.172} h={.104} d={.106} color={kit}/>
 <Box y={-.47} z={-.055} w={.19} h={.04} d={.35} color={kit}/>
 </group></group></group>)}
 </group>
})
function World({g,home}:{g:Game,home:boolean}){
 const ball=useRef<T.Group>(null!)
 const swish=useRef(0),previousScore=useRef(0)
 useFrame(({camera,size},dt)=>{
 let left=Math.min(.15,dt)
 while(left>0){const step=Math.min(left,1/120);g.step(step);left-=step}
 const {x,y,z}=g.ball
 const score=g.p[0].score+g.p[1].score
 // Show the ball dropping through the net after a practice make.
 // Online already has an independent shot replay.
 if(g.constructor===Game&&score>previousScore.current)swish.current=.16
 previousScore.current=score
 const holder=g.p[g.owner]
 if(home){
 ball.current.position.set(-.49,.63+Math.abs(Math.sin(performance.now()/180))*.55,6.8)
 swish.current=0
 }else if(swish.current>0){
 ball.current.position.set(0,3.05-4*(.16-swish.current),0)
 swish.current=Math.max(0,swish.current-dt)
 }else if(holder&&y<2.35&&Math.abs(z-holder.z+.32)<.001){
 // Rotate the held ball with the player's shoulders without changing game state.
 const angle=Math.atan2(holder.x,holder.z),dx=x-holder.x,dz=z-holder.z
 ball.current.position.set(holder.x+dx*Math.cos(angle)+dz*Math.sin(angle),y,holder.z+dz*Math.cos(angle)-dx*Math.sin(angle))
 }else ball.current.position.set(x,y,z)
 ball.current.rotation.x+=dt*(y>2.34?9:3)
 ball.current.rotation.z+=dt*.85
 const a=g.p[0],wide=size.width>size.height
 const target=home?new T.Vector3(wide?-3:-2,1.65,3.6):new T.Vector3(a.x*.88,4.5,a.z+(wide?5:7))
 camera.position.lerp(target,home?1:1-Math.exp(-dt*9))
 camera.lookAt(home?new T.Vector3(wide?.45:-.7,1.13,7):new T.Vector3(a.x*.55,1.32,a.z*.53))
 })
 return <><Court/>{g.p.map((p,i)=><Athlete game={g} key={i} p={p} id={i} active={!home&&i===0}/>)}<group ref={ball}>
 <mesh castShadow><sphereGeometry args={[.135,32,20]}/><meshStandardMaterial color="#f56a13"/></mesh>
 {[0,1.57, .77].map(v=><mesh key={v} rotation={[v===.77?1.57:0,v,0]}><torusGeometry args={[.135,.004,6,32]}/><meshBasicMaterial color="#241514"/></mesh>)}</group></>
}
export default function Scene({g,home}:{g:Game,home:boolean}){
 return <Canvas shadows dpr={[1,1.5]} camera={{position:[0,4,12],fov:55}}><color attach="background" args={['#202731']}/><directionalLight position={[-5,6,-4]} color="#b6daff" intensity={1.15}/><hemisphereLight intensity={1.13} groundColor="#ffc698"/><directionalLight position={[4,9,4]} intensity={2.08} castShadow shadow-normalBias={.018} shadow-mapSize={[1536,1536]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14}/><World g={g} home={home}/></Canvas>
}
