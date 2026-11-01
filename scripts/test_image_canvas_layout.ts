import assert from 'node:assert/strict'
import {alignCanvas,arrangeCanvas,canvasShapesInBounds,resizeCanvas,type CanvasShape} from '../packages/demo/browser/image-canvas-layout.ts'
import {snapCanvas} from '../packages/demo/browser/image-canvas-snapping.ts'
import {canvasUpscaleOptions} from '../packages/demo/browser/image-canvas-upscale.ts'

const source:CanvasShape[]=[
 {id:'a',x:20,y:10,width:40,height:30},
 {id:'b',x:100,y:60,width:20,height:40},
 {id:'c',x:200,y:100,width:30,height:20},
]
assert.deepEqual(alignCanvas(source,'right').map(item=>item.x+item.width),[230,230,230])
assert.deepEqual(alignCanvas(source,'verticalCenter').map(item=>item.y+item.height/2),[65,65,65])
const spaced=arrangeCanvas(source,'horizontalSpace')
assert.equal(spaced[1].x-(spaced[0].x+spaced[0].width),spaced[2].x-(spaced[1].x+spaced[1].width))
assert.deepEqual([spaced[0].x,spaced[2].x],[20,200])
assert.deepEqual(arrangeCanvas(source.slice(0,2),'verticalSpace'),source.slice(0,2))
const grid=arrangeCanvas([...source,{id:'d',x:250,y:120,width:20,height:40},{id:'e',x:300,y:150,width:20,height:20}],'autoArrange')
assert.equal(grid[4].x,20)
assert.equal(grid[4].y,90)
assert.deepEqual(source.map(item=>[item.x,item.y]),[[20,10],[100,60],[200,100]],'layout does not mutate the source records')
assert.deepEqual(canvasShapesInBounds(source,{x:15,y:5},{x:110,y:80}),['a','b'],'a selection includes intersected shapes')
assert.deepEqual(canvasShapesInBounds(source,{x:110,y:80},{x:15,y:5}),['a','b'],'reverse dragging has the same selection')
assert.deepEqual(canvasShapesInBounds(source,{x:60,y:10},{x:99,y:50}),[],'touching an edge is not an intersection')
const scaled=resizeCanvas(source,'bottom-right',{x:440,y:230})
assert.deepEqual(scaled.map(item=>[item.x,item.y,item.width,item.height]),source.map(item=>[20+(item.x-20)*2,10+(item.y-10)*2,item.width*2,item.height*2]),'group resize preserves positions, ratios and the opposite corner')
const minimum=resizeCanvas(source,'top-left',{x:1000,y:1000})
assert.ok(minimum.every(item=>item.width>=1&&item.height>=1),'crossing the anchor never flips or collapses a shape')
assert.deepEqual(source.map(item=>[item.x,item.y]),[[20,10],[100,60],[200,100]],'resize does not mutate the source records')
const moving=[{id:'moving',x:0,y:0,width:20,height:20}],target=[{id:'target',x:100,y:50,width:20,height:20}]
const snapped=snapCanvas(moving,target,{x:77,y:0},1)
assert.equal(snapped.x,80,'the nearest moving edge snaps to the target edge')
assert.equal(snapped.y,0)
assert.ok(snapped.guides.some(guide=>guide.orientation==='vertical'&&guide.line===100),'a matching guide records its line and endpoints')
assert.equal(snapCanvas(moving,target,{x:76,y:0},2).x,76,'the six-pixel tolerance is measured on screen after zoom')
const both=snapCanvas(moving,[{id:'corner',x:100,y:80,width:20,height:20}],{x:77,y:57},1)
assert.deepEqual([both.x,both.y],[80,60],'horizontal and vertical snapping are determined independently')
assert.deepEqual(new Set(both.guides.map(guide=>guide.orientation)),new Set(['vertical','horizontal']))
const group=snapCanvas([...moving,{id:'second',x:30,y:0,width:20,height:20}],target,{x:47,y:0},1)
assert.equal(group.x,50,'a group snaps by its combined bounds without changing relative positions')
assert.deepEqual(moving,[{id:'moving',x:0,y:0,width:20,height:20}],'snapping never mutates the input positions')
assert.deepEqual(canvasUpscaleOptions(1024,512).map(item=>[item.label,item.width,item.height,item.disabled]),[['2K',2048,1024,false],['4K',4096,2048,false],['8K',8192,4096,false]],'upscale targets preserve aspect ratio')
assert.deepEqual(canvasUpscaleOptions(4096,2048).map(item=>item.disabled),[true,true,false],'target sizes at or below the source are unavailable')
assert.deepEqual(canvasUpscaleOptions(0,0),[],'invalid image geometry cannot create a bogus target')
console.log('PASS image canvas alignment, arrangement and snapping')
