import assert from 'node:assert/strict'
import {imageTextSignature,validRecordedImageText} from '../packages/demo/conversation/image-text.ts'

const valid={simulated:true,width:800,height:600,annotations:[{description:'模拟票据金额',vertices:[{x:20,y:20},{x:200,y:20},{x:200,y:60},{x:20,y:60}]}]}
assert.equal(validRecordedImageText(valid),true,'a bounded explicit mock recognition can be displayed')
assert.equal(imageTextSignature(valid as Parameters<typeof imageTextSignature>[0]),imageTextSignature({annotations:valid.annotations.map(item=>({vertices:item.vertices.map(point=>({y:point.y,x:point.x})),description:item.description})),height:600,width:800,simulated:true}),'field order does not invalidate a draft')
assert.equal(validRecordedImageText({...valid,simulated:false}),false,'recorded text cannot masquerade as real OCR')
assert.equal(validRecordedImageText({...valid,annotations:[]}),false,'missing recognition is not invented')
assert.equal(validRecordedImageText({...valid,width:0}),false)
assert.equal(validRecordedImageText({...valid,annotations:[{...valid.annotations[0],vertices:[{x:-1,y:0},{x:20,y:0},{x:20,y:20},{x:0,y:20}]}]}),false,'regions cannot extend outside their source image')
assert.equal(validRecordedImageText({...valid,annotations:[{...valid.annotations[0],vertices:[{x:1,y:1},{x:1,y:2},{x:1,y:3},{x:1,y:4}]}]}),false,'collapsed polygons cannot be edited')
assert.equal(validRecordedImageText({...valid,annotations:[{...valid.annotations[0],description:'x'.repeat(1001)}]}),false,'text in saved mock events is bounded')
console.log('PASS explicit bounded image text annotations')
