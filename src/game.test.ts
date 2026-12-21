import {test,expect} from 'vitest'
import {Game,pool} from './game'
function game(){const g=new Game();g.live=true;g.ai=5;return g}
test('perfect release scores once',()=>{const g=game();g.p[0].charge=.68;g.shoot(0);for(let i=0;i<165;i++)g.step(1/120);expect(g.p[0].score).toBe(2);expect(g.owner).toBe(1)})
test('sudden death',()=>{const g=game();g.time=0;g.finish();expect(g.live).toBe(true);g.p[1].score=2;g.finish();expect(g.winner).toBe(1)})
test('target and pool',()=>{const g=game();g.p[0].score=6;g.finish();expect(g.live).toBe(false);expect([0,1].map(i=>pool(g.winner,i,100))).toEqual([200,0])})
test('steal within reach',()=>{const g=game();g.p[1].x=-1;g.p[1].z=6;g.defend(1);expect(g.owner).toBe(1)})
