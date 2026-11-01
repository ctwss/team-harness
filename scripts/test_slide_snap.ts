import assert from 'node:assert/strict'
import {snapSlideMove,snapSlideResize} from '../packages/demo/conversation/slide-snap.ts'
import type {StructuredSlideElement} from '../packages/demo/conversation/structured-slide.ts'

const element=(elementId:string,bounds:[number,number,number,number],rotation?:number):StructuredSlideElement=>({elementId,elementType:'shape',bounds,rotation})
const moving=element('moving',[97,103,100,50]),target=element('target',[200,240,80,40])
const snapped=snapSlideMove(moving.bounds,moving,[moving,target],[600,500])
assert.deepEqual(snapped.bounds,[100,103,100,50],'a drag snaps the closest edge to a recorded element')
assert.ok(snapped.guides.some(guide=>guide.orientation==='vertical'&&guide.line===200&&guide.targets.length===1),'a target alignment exposes its guide and target rectangle')
const distant=snapSlideMove([90,103,100,50],moving,[moving,target],[600,500])
assert.equal(distant.bounds[0],90,'a gap beyond four design units is not snapped')
const tied=snapSlideMove(moving.bounds,moving,[moving,target],[400,500])
assert.ok(tied.guides.some(guide=>guide.orientation==='vertical'&&guide.line===200&&guide.targets.length===0),'a page guide wins an equally close element guide')
const rotated=element('rotated',[200,200,100,50],90)
const rotationMatch=snapSlideMove([122,75,100,50],moving,[moving,rotated],[600,500])
assert.equal(rotationMatch.bounds[0],125,'a rotated target snaps using its visual bounds')
const rotatedMoving=element('moving',[100,50,100,50],90)
const rotationOwn=snapSlideMove([122,50,100,50],rotatedMoving,[rotatedMoving,target],[600,500])
assert.equal(rotationOwn.bounds[0],125,'a rotated dragged element uses its own visual bounds')
const resized=snapSlideResize([203,75,120,50],'w',moving,[moving,target],[600,500])
assert.deepEqual(resized.bounds,[200,75,123,50],'a resized edge snaps while preserving its opposite edge')
assert.ok(resized.guides.some(guide=>guide.orientation==='vertical'&&guide.line===200),'resize exposes the active edge guide')
const minimum=snapSlideResize([199,75,1,50],'w',moving,[moving,target],[600,500])
assert.deepEqual(minimum,{bounds:[199,75,1,50],guides:[]},'a snap that would collapse the resized shape is rejected')
const icon={...moving,elementType:'icon' as const}
assert.deepEqual(snapSlideResize([203,75,120,50],'w',icon,[icon,target],[600,500]),{bounds:[203,75,120,50],guides:[]},'proportional icon resize is not given rectangular snap rules')
console.log('PASS slide snap: recorded targets, page priority, rotation, resize edge and icon boundary')
