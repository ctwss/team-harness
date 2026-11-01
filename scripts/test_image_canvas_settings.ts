import assert from 'node:assert/strict'
import {canvasInputDevice,canvasWheelFactor,loadCanvasSettings,saveCanvasSettings} from '../packages/demo/browser/image-canvas-settings.ts'
let data:string|null=null
const storage={getItem:()=>data,setItem:(_key:string,value:string)=>{data=value}}
assert.deepEqual(loadCanvasSettings(storage),{wheelZoom:true,rightDragPan:true})
assert.equal(saveCanvasSettings(storage,{wheelZoom:false,rightDragPan:true}),true)
assert.deepEqual(loadCanvasSettings(storage),{wheelZoom:false,rightDragPan:true})
data='{bad json';assert.deepEqual(loadCanvasSettings(storage),{wheelZoom:true,rightDragPan:true})
assert.equal(saveCanvasSettings({getItem:()=>null,setItem:()=>{throw new Error('quota')}},{wheelZoom:true,rightDragPan:true}),false)
assert.equal(canvasInputDevice('guess',0,100),'mouse')
assert.equal(canvasInputDevice('mouse',1,2),'trackpad')
assert.equal(canvasWheelFactor(0,100,1),1/1.2)
assert.ok(canvasWheelFactor(2,-5,0)>1)
console.log('PASS image canvas settings and wheel input')
