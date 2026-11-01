import assert from 'node:assert/strict'
import {canvasClipboardHtml,canvasClipboardShapes,type CanvasClipboardShape} from '../packages/demo/browser/image-canvas-clipboard.ts'

const shapes:CanvasClipboardShape[]=[{sourceId:'image-a',x:5,y:8,width:200,height:100},{sourceId:'image-b',x:250,y:8,width:80,height:90}]
const html=canvasClipboardHtml('session-a',shapes)
assert.deepEqual(canvasClipboardShapes(html,'session-a'),shapes)
assert.equal(canvasClipboardShapes(html,'session-b'),undefined,'another session cannot reuse local source identities')
assert.equal(canvasClipboardShapes(html+html,'session-a'),undefined,'ambiguous clipboard payloads are rejected')
assert.equal(canvasClipboardShapes('<div data-team-harness-canvas="%E0%A4"></div>','session-a'),undefined)
assert.equal(canvasClipboardShapes(canvasClipboardHtml('session-a',[{...shapes[0],width:-1}]),'session-a'),undefined)
assert.equal(canvasClipboardShapes(canvasClipboardHtml('session-a',Array(51).fill(shapes[0])),'session-a'),undefined)
assert.equal(canvasClipboardShapes('<img src="https://untrusted.invalid/tracker">','session-a'),undefined,'foreign HTML is inspected as inert text')
console.log('PASS image canvas clipboard identity and malformed payloads')
