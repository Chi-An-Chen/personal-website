import assert from 'node:assert/strict';
import { ribbon,hemPath,smooth } from '../dist/assets/opening-background.js';

// The poster replaces scroll-pinned scenes. Verify the actual geometry in
// normalized phone, desktop and landscape spaces without requiring a GPU.
globalThis.devicePixelRatio = 3;
for (const [w,h] of [[320,568],[390,844],[768,1024],[1440,900],[1280,480],[2200,1400]]) {
  let before=2*h;
  for (let i=0;i<=100;i++) {
    const p=i/100;
    const points=hemPath(w,h,p,.82,3.3);
    assert.equal(points[0][0],0);
    assert.equal(points.at(-1)[0],w);
    const middle = points[36][1];
    assert.ok(middle<=before+.01,'An upward gesture never pulls the curtain back down');
    before=middle;
    if (p===0) assert.ok(points.every(([,y])=>y>=h));
    if (p===.5) assert.ok(points.some(([,y])=>y!==middle));
    if (p===1) assert.ok(points.every(([,y])=>y<0));
  }
  for (const opening of [true,false]) {
    const lines=[];
    let line,colors;
    const ctx = {
      setTransform(){},
      clearRect(){ lines.length=0; },
      createLinearGradient(){ colors=[];return {addColorStop(_offset,color){colors.push(color);}}; },
      beginPath(){line=[];},
      moveTo(x,y){line.push([x,y]);},
      lineTo(x,y){line.push([x,y]);},
      stroke(){lines.push(line);},
    };
    const canvas = {getContext:()=>ctx,clientWidth:w,clientHeight:opening?Math.min(310,.3*h):134};
    const wave = ribbon(canvas,opening);
    assert.ok(canvas.width<=w*2.5,'Limit backing-store size');
    wave.draw(.1,0,0,0,0);
    const start=lines[0][22][1];
    const initialGradient=[...colors];
    wave.draw(5,1,-1,1,.95);
    assert.notEqual(lines[0][22][1],start);
    if (!opening) assert.notDeepEqual(colors,initialGradient,'Switch from blue to copper');
    assert.equal(lines.length,53,'One stroke per weekly value on every device');
    for (const l of lines) {
      assert.equal(l[0][0],0);
      assert.equal(l.at(-1)[0],w);
      assert.ok(l.every(([,y])=>y>0 && y<canvas.clientHeight),'Stay inside the art band');
    }
    canvas.clientWidth=w+6;
    wave.resize();
    wave.draw(7,-.5,.9,.4,.2);
    assert.equal(lines.at(-1).at(-1)[0],w+6,'Changing orientation resamples the wave');
  }
}
assert.equal(smooth(-1),0);
assert.equal(smooth(.5),.5);
assert.equal(smooth(2),1);
ribbon({getContext:()=>null,clientWidth:500,clientHeight:320},true).draw(1,1,1,0,0);
console.log('Curtain, responsive thread geometry, pointer deformation and mode palette passed.');
