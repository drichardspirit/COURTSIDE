import {test,expect} from 'vitest'
import {Game,pool} from './game'
function game(){const g=new Game();g.live=true;g.ai=5;return g}
test('perfect release scores once',()=>{const g=game();g.p[0].charge=.68;g.shoot(0);for(let i=0;i<165;i++)g.step(1/120);expect(g.p[0].score).toBe(2);expect(g.owner).toBe(1)})
test('sudden death',()=>{const g=game();g.time=0;g.finish();expect(g.live).toBe(true);g.p[1].score=2;g.finish();expect(g.winner).toBe(1)})
test('target and pool',()=>{const g=game();g.p[0].score=6;g.finish();expect(g.live).toBe(false);expect([0,1].map(i=>pool(g.winner,i,100))).toEqual([200,0])})
test('steal within reach',()=>{const g=game();g.p[1].x=-1;g.p[1].z=6;g.defend(1);expect(g.owner).toBe(1)})

test('open green shots score from the baseline, wing and deep at different frame rates',()=>{
 for(const [x,z,charge,hz] of [[0,.7,.585,30],[5,5,.775,60],[-6,10,.68,120],[0,4,.81,60]]){
 const g=game()
 Object.assign(g.p[0],{x,z,charge})
 g.shoot(0)
 for(let i=0;i<2*hz;i++)g.step(1/hz)
 expect(g.p[0].score).toBe(2)
 }
})
test('bad timing and a contested green release can still miss',()=>{
 for(const charge of [.2,.68,1]){
 const g=game()
 if(charge===.68)Object.assign(g.p[1],{x:-1,z:6,jump:.4})
 g.p[0].charge=charge;g.shoot(0)
 for(let i=0;i<240;i++)g.step(1/120)
 expect(g.p[0].score).toBe(0)
 }
})
test('practice runs through CPU possessions to a single winner',()=>{
 const g=new Game();g.live=true
 let cpuShots=0
 for(let i=0;i<120*100&&g.live;i++){
 const owner=g.owner
 if(owner===0){
 g.keys.add('Space')
 if(g.p[0].charge>=.67){g.keys.clear();g.shoot(0)}
 }
 g.step(1/120)
 if(owner===1&&g.owner===-1)cpuShots++
 }
 expect(cpuShots).toBeGreaterThan(0)
 expect(g.live).toBe(false)
 expect(g.p[g.winner].score).toBeGreaterThan(g.p[1-g.winner].score)
})

test('an open practice release just outside green can score at distance',()=>{
 for(const charge of [.49,.87]){
 const g=game()
 Object.assign(g.p[0],{x:4,z:9,charge})
 g.shoot(0)
 for(let i=0;i<200;i++)g.step(1/120)
 expect(g.p[0].score).toBe(2)
 }
})
test('CPU allows a centered catch and shoot even at close range',()=>{
 const g=new Game();g.live=true
 Object.assign(g.p[1],{x:-1,z:6})
 g.keys.add('Space')
 for(let i=0;i<82;i++)g.step(1/120)
 g.shoot(0)
 expect(g.notice).toBe('PERFECT')
})
