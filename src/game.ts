export const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x))
export const hoop=3.05
export const pool=(winner:number,id:number,entry:number)=>winner===id?2*entry:0
export const player=(x:number,z:number)=>({x,z,run:0,jump:0,cool:0,charge:0,shot:0,score:0})
export type Player=ReturnType<typeof player>
export class Game{
 p=[player(-1,7),player(1,4)]
 time=60; t=0; owner=0; winner=-1; live=false; notice=''; until=0
 ball={x:0,y:1,z:0,vx:0,vy:0,vz:0}
 keys=new Set<string>(); stick=[0,0]; ai=1.6; last=0
 say(s:string){this.notice=s;this.until=this.t+.85}
 get distance(){return Math.hypot(this.p[0].x-this.p[1].x,this.p[0].z-this.p[1].z)}
 finish(){
 const [a,b]=this.p.map(p=>p.score)
 if(Math.max(a,b)>=5||this.time<=0&&a!==b){this.winner=a>b?0:1;this.live=false}
 }
 take(i:number){this.owner=i;this.ai=this.t+1.8;for(const p of this.p)p.charge=0;this.p[i].cool=.45}
 defend(i:number){
 const p=this.p[i]
 if(!this.live||p.cool>0||i===this.owner)return
 p.cool=.86;p.jump=.56
 if(this.owner>=0&&this.distance<1.43&&this.p[1-i].charge<.2){this.take(i);this.say('STEAL')}
 }
 shoot(i:number){
 const p=this.p[i],d=this.p[1-i]
 if(!this.live||this.owner!==i||!p.charge)return
 const err=p.charge-.68, dist=Math.hypot(p.x,p.z)
 const blocked=this.distance<1.65&&d.jump>.06&&d.z<p.z+.5
 const duration=.67+dist*.055
 // Keep the full green band centered. Near misses lose more accuracy at range.
 const tolerance=i===0?.16:.095
 const miss=Math.sign(err)*Math.max(0,Math.abs(err)-tolerance)*(2.25+.21*dist)
 this.ball={x:p.x,y:2.35,z:p.z,vx:(miss-p.x)/duration,vz:blocked?3:(-p.z+miss*.5)/duration,vy:blocked?1:(hoop-2.35)/duration+5*duration}
 p.jump=.54;p.shot=.55;p.charge=0;this.owner=-1;this.last=i
 this.say(blocked?'BLOCK':!miss?'PERFECT':err<0?'EARLY':'LATE')
 }
 step(dt:number){
 if(!this.live)return
 this.t+=dt;this.time=Math.max(0,this.time-dt);this.finish();if(!this.live)return
 const [a,b]=this.p,k=(...s:string[])=>+s.some(x=>this.keys.has(x))
 const move=(p:Player,x:number,z:number,s:number)=>{
 const n=Math.hypot(x,z),v=s*dt/Math.max(1,n)
 p.x=clamp(p.x+x*v,-6.7,6.7);p.z=clamp(p.z+z*v,.7,11)
 p.run=n>.1?p.run+dt*11:0
 for(const key of ['cool','jump','shot'] as const)p[key]=Math.max(0,p[key]-dt)
 }
 move(a,this.stick[0]+k('KeyD','ArrowRight')-k('KeyA','ArrowLeft'),this.stick[1]+k('KeyS','ArrowDown')-k('KeyW','ArrowUp'),a.charge?2.4:5.35)
 const ball=this.ball
 const tx=this.owner<0?ball.x:this.owner===1?2.6*Math.sin(this.t*1.7):a.x
 const tz=this.owner<0?ball.z:this.owner===1?3.6:a.z-1
 move(b,tx-b.x,tz-b.z,3.1)
 const r=this.distance
 if(r<.84){const f=(.84-r)/Math.max(r,.01);b.x=clamp(b.x+(b.x-a.x)*f,-6.8,6.8);b.z=clamp(b.z+(b.z-a.z)*f,.6,11)}
 if(this.owner===0){
 if(k('Space'))a.charge=Math.min(1,a.charge+dt)
 if(this.t>this.ai&&r<1.12&&(a.charge>.82+.13*Math.sin(this.t*2)||(!a.charge&&Math.sin(this.t*3)>.99)))this.defend(1)
 }else if(this.owner===1&&this.t>this.ai){
 b.charge+=dt;if(b.charge>.66+.24*Math.sin(this.ai*13))this.shoot(1)
 }
 if(this.owner>=0){
 const p=this.p[this.owner]
 ball.x=p.x+(p.charge?.16:.48);ball.y=p.charge?1.45+p.charge:.13+Math.abs(Math.sin(this.t*8))*1.02;ball.z=p.z-.32;return
 }
 const {x,y,z}=ball
 ball.x+=ball.vx*dt;ball.z+=ball.vz*dt;ball.y+=(ball.vy-5*dt)*dt;ball.vy-=10*dt
 if(ball.z<-.305&&ball.vz<0&&ball.y>2.85&&ball.y<4.05&&Math.abs(ball.x)<.96){ball.z=-.305;ball.vz=Math.abs(ball.vz)*.6}
 if(y>=hoop&&ball.y<hoop){
 // Intersect the descending segment with the rim plane, even on slow frames.
 const u=(y-hoop)/(y-ball.y)
 const hx=x+(ball.x-x)*u,hz=z+(ball.z-z)*u
 const radius=Math.hypot(hx,hz)
 if(radius<.215){
 this.p[this.last].score+=2;this.say('+2  •  BUCKET');this.finish()
 this.take(1-this.last);this.p[this.owner].z=7;this.p[this.last].z=4;return
 }
 if(radius<.48){ball.y=hoop;ball.vy=1.8;ball.vx=2*hx/radius;ball.vz=1.4+hz/radius;this.say('RIM')}
 }
 if(ball.y<.13){ball.y=.13;ball.vy=Math.abs(ball.vy)*.48;ball.vz=Math.abs(ball.vz)*.62;ball.vx*=.65}
 if(ball.z<-.8){ball.vz=Math.abs(ball.vz);ball.z=-.8}
 if(Math.abs(ball.x)>6.65)ball.vx=-Math.sign(ball.x)*Math.abs(ball.vx)
 if(ball.z>10.8)ball.vz=-Math.abs(ball.vz)
 if(ball.y<1.5){
 const dist=this.p.map(p=>Math.hypot(p.x-ball.x,p.z-ball.z))
 if(Math.min(...dist)<1.36)this.take(dist[0]<dist[1]?0:1)
 }
 }
}
