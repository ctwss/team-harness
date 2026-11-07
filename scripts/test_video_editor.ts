import assert from 'node:assert/strict'
import {
 ASPECT_PRESETS,VIDEO_LIBRARY,applyVideoEditorCommand,clipDuration,createVideoEditorProject,
 editorDuration,exportProgress,totalFrames,validVideoEditorProject,
} from '../packages/demo/conversation/video-editor.ts'

const base=createVideoEditorProject('design-test','本地视频工作区')
assert.equal(base.clips.length,2,'default project has two recorded clips')
assert.equal(validVideoEditorProject(base),true,'default project validates')
assert.equal(editorDuration(base),12,'duration sums trimmed clips')
assert.equal(totalFrames(base,30),360,'frames derive from duration')

// A clip is only added while the timeline has room; the library keeps recording entries.
const withLibrary=applyVideoEditorCommand(base,{kind:'add-clip',clip:{id:'design-test:'+VIDEO_LIBRARY[0]!.id,name:VIDEO_LIBRARY[0]!.name,kind:'video',duration:VIDEO_LIBRARY[0]!.duration,trimStart:0,trimEnd:VIDEO_LIBRARY[0]!.duration}})
assert.equal(withLibrary.clips.length,3,'library clip is appended')
assert.equal(withLibrary.selectedId,withLibrary.clips[2]!.id,'appended clip becomes the selection')
let full=withLibrary
for(let index=0;index<12;index++)full=applyVideoEditorCommand(full,{kind:'add-clip',clip:{id:'design-test:extra-'+index,name:'额外 '+index,kind:'image',duration:2,trimStart:0,trimEnd:2}})
assert.equal(full.clips.length,12,'timeline caps at twelve clips')
assert.equal(applyVideoEditorCommand(full,{kind:'add-clip',clip:{id:'design-test:overflow',name:'溢出',kind:'image',duration:2,trimStart:0,trimEnd:2}}),full,'cap rejects further clips')

// Trim keeps at least one second and never exceeds the source duration.
const trimmed=applyVideoEditorCommand(base,{kind:'trim',clipId:base.selectedId!,trimStart:6,trimEnd:8})
assert.equal(clipDuration(trimmed.clips[0]!),2,'trim narrows the clip')
const collapsed=applyVideoEditorCommand(trimmed,{kind:'trim',clipId:base.selectedId!,trimStart:7.5,trimEnd:3})
assert.equal(clipDuration(collapsed.clips[0]!),1,'crossed trim handles clamp to the one-second floor')
assert.equal(collapsed.clips[0]!.trimStart,7,'start clamps to duration minus the floor')
assert.equal(collapsed.clips[0]!.trimEnd,8,'end clamps back inside the source')
assert.equal(applyVideoEditorCommand(base,{kind:'trim',clipId:'missing',trimStart:0,trimEnd:1}),base,'unknown clip is ignored')

// Split inserts a tail after the source; near-edge splits are refused.
const split=applyVideoEditorCommand(base,{kind:'split',clipId:base.selectedId!,at:4})
assert.equal(split.clips.length,3,'split adds one clip')
assert.ok(split.clips[1]!.id.startsWith(base.selectedId!+':b'),'tail follows the source')
assert.equal(applyVideoEditorCommand(base,{kind:'split',clipId:base.selectedId!,at:0.2}),base,'split too close to the start is refused')

// Reorder is bounded and keeps the selection.
const moved=applyVideoEditorCommand(base,{kind:'move',clipId:base.clips[1]!.id,direction:'left'})
assert.equal(moved.clips[0]!.id,base.clips[1]!.id,'left move swaps neighbours')
assert.equal(applyVideoEditorCommand(moved,{kind:'move',clipId:moved.clips[0]!.id,direction:'left'}),moved,'left move at the head is refused')

// Aspect, text presets and adjustments are local and clamped.
assert.equal(applyVideoEditorCommand(base,{kind:'aspect',aspect:'9:16'}).export.quality,'9:16','aspect also updates the export preset')
for(const aspect of ASPECT_PRESETS)assert.equal(validVideoEditorProject(applyVideoEditorCommand(base,{kind:'aspect',aspect})),true,'every preset validates')
const titled=applyVideoEditorCommand(base,{kind:'text',preset:'headline',value:'副标题 A'})
const retitled=applyVideoEditorCommand(titled,{kind:'text',preset:'headline',value:'副标题 B'})
assert.equal(retitled.texts.filter(item=>item.preset==='headline').length,1,'text presets update in place')
assert.equal(retitled.texts.find(item=>item.preset==='headline')!.value,'副标题 B','preset text is replaced')
assert.equal(applyVideoEditorCommand(base,{kind:'text',preset:'title',value:'   '}),base,'blank text is refused')
assert.equal(applyVideoEditorCommand(base,{kind:'adjust',key:'brightness',value:250}).adjustments.brightness,100,'adjustment clamps at 100')
assert.equal(applyVideoEditorCommand(base,{kind:'adjust',key:'contrast',value:-250}).adjustments.contrast,-100,'adjustment clamps at -100')

// Prompt, generation and export are recorded locally with no remote call.
assert.equal(applyVideoEditorCommand(base,{kind:'generate',media:'video',prompt:'  ',quality:'fast'}),base,'blank prompt is refused')
const prompted=applyVideoEditorCommand(base,{kind:'prompt',value:'森林晨雾'})
assert.equal(prompted.generation.prompt,'森林晨雾','prompt command only stores text')
assert.equal(prompted.generation.status,'idle','prompt command does not start generation')
const generating=applyVideoEditorCommand(prompted,{kind:'generate',media:'video',prompt:prompted.generation.prompt,quality:'quality'})
assert.equal(generating.generation.status,'running','generation starts locally')
const generated=applyVideoEditorCommand(generating,{kind:'generation-done'})
assert.equal(generated.generation.status,'done','generation settles')
assert.equal(generated.generation.added,1,'generation counts one added clip')
assert.equal(generated.clips.length,3,'generated clip joins the timeline')
assert.equal(applyVideoEditorCommand(generated,{kind:'generation-done'}),generated,'a settled generation is not counted twice')

const running=applyVideoEditorCommand(base,{kind:'export-start'})
assert.equal(running.export.status,'running','export starts')
assert.equal(exportProgress(running,40).export.progress,40,'progress is recorded')
assert.equal(exportProgress(running,140).export.status,'done','bounded progress completes the export')
assert.equal(exportProgress(running,120).export.progress,100,'progress clamps at one hundred')
const cancelled=applyVideoEditorCommand(running,{kind:'export-cancel'})
assert.equal(cancelled.export.status,'cancelled','export can be cancelled')
assert.equal(exportProgress(cancelled,60).export.status,'cancelled','a cancelled export does not advance')
assert.equal(applyVideoEditorCommand(cancelled,{kind:'export-cancel'}),cancelled,'cancel is not repeatable')

// Validation rejects records the demo must not trust.
assert.equal(validVideoEditorProject({...base,clips:[]} as never),false,'empty timeline is invalid')
assert.equal(validVideoEditorProject({...base,selectedId:'ghost'}),false,'selection must exist')
assert.equal(validVideoEditorProject({...base,clips:[{...base.clips[0]!,trimEnd:99}]}),false,'trim beyond the source is invalid')
assert.equal(validVideoEditorProject({...base,export:{status:'idle',progress:0,quality:'2:1'}} as never),false,'unknown export preset is invalid')
assert.equal(validVideoEditorProject({...base,aspect:'21:9'} as never),false,'unknown aspect is invalid')

// Mutations never alter the previous snapshot, so undo-style callers stay safe.
const snapshot=JSON.stringify(base)
applyVideoEditorCommand(base,{kind:'remove-clip',clipId:base.clips[0]!.id})
assert.equal(JSON.stringify(base),snapshot,'commands do not mutate their input')
console.log('PASS video editor model: clips, trim, split, reorder, aspect, text, adjustments, generate, export and validation')
