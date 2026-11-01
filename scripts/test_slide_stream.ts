import assert from 'node:assert/strict'
import {createSlideStream,initialSlideStreamView,type SlideStreamClock,type SlideStreamView} from '../packages/demo/browser/slide-stream.ts'
import type {StructuredSlide,StructuredSlideElement} from '../packages/demo/conversation/structured-slide.ts'

class Clock implements SlideStreamClock {
 time=0;sequence=0;timers=new Map<number,{at:number;callback:()=>void}>()
 now=()=>this.time
 set=(callback:()=>void,delay:number)=>{const id=++this.sequence;this.timers.set(id,{at:this.time+delay,callback});return id as unknown as ReturnType<typeof setTimeout>}
 clear=(timer:ReturnType<typeof setTimeout>)=>{this.timers.delete(timer as unknown as number)}
 advance(delta:number){const end=this.time+delta;for(;;){const item=[...this.timers.entries()].sort((a,b)=>a[1].at-b[1].at||a[0]-b[0])[0];if(!item||item[1].at>end)break;this.time=item[1].at;this.timers.delete(item[0]);item[1].callback()}this.time=end}
}
const item=(id:string):StructuredSlideElement=>({elementId:id,elementType:'shape',bounds:[10,20,100,40]})
const slide=(...ids:string[]):StructuredSlide=>({size:[960,540],theme:{colors:{},textStyles:{}},page:{pageType:'content',elements:ids.map(item)}})
const clock=new Clock(),frames:SlideStreamView[]=[],stream=createSlideStream(view=>frames.push(view),clock)
const last=()=>frames.at(-1)!,ids=()=>last().slide.page.elements.map(value=>value.elementId)
assert.equal(initialSlideStreamView(slide('a'),true).slide.page.elements.length,0)
assert.equal(initialSlideStreamView(slide('a'),false).slide.page.elements.length,1)
stream.update(slide('a','b'),true);clock.advance(0);assert.deepEqual(ids(),[]);assert.equal(last().active?.id,'a')
clock.advance(240);assert.deepEqual(ids(),['a'])
stream.update(slide('a','b','c'),true);clock.advance(210);assert.equal(last().active?.id,'b');assert.deepEqual(ids(),['a'])
clock.advance(240);assert.deepEqual(ids(),['a','b']);stream.update(slide('a','b','c'),false)
clock.advance(210);assert.equal(last().active?.id,'c');clock.advance(240);assert.deepEqual(ids(),['a','b','c'])
clock.advance(900);assert.equal(last().active,undefined);assert.equal(clock.timers.size,0,'completed streaming releases its deadline and animation timers')
stream.update(slide('a','b'),true);clock.advance(0);assert.equal(last().active?.id,'a');stream.update(slide('b'),true);clock.advance(240);assert.ok(!ids().includes('a'),'a removed in-flight element cannot reappear')
stream.setReduced(true);assert.deepEqual(ids(),['b']);assert.equal(last().active,undefined);assert.equal(clock.timers.size,0,'reduced motion reveals the recorded content and clears timers')
assert.equal(last().reduced,true);stream.update(slide('b','c'),true);assert.deepEqual(ids(),['b','c']);stream.setReduced(false);assert.equal(last().reduced,false)
stream.update(slide('b','c','d'),true);clock.advance(450);assert.equal(last().active?.id,'d','new elements resume animation after the preference changes back');clock.advance(240);assert.deepEqual(ids(),['b','c','d']);stream.update(slide('b','c','d'),false);clock.advance(900);assert.equal(last().active,undefined)
stream.update(slide('x'),true);clock.advance(0);const count=frames.length;stream.dispose();clock.advance(5000);assert.equal(frames.length,count,'an unmounted preview cannot emit later frames');assert.equal(clock.timers.size,0)
const resumeClock=new Clock(),resumeFrames:SlideStreamView[]=[],resume=createSlideStream(view=>resumeFrames.push(view),resumeClock)
resume.update(slide('a','b','c','d','e','f','g','h','i','j'),true);resumeClock.advance(0);resume.update(slide('a','b','c','d','e','f','g','h','i','j'),false);resumeClock.advance(300);resume.update(slide('a','b','c','d','e','f','g','h','i','j'),true);resumeClock.advance(3000)
assert.ok(resumeFrames.at(-1)!.slide.page.elements.length<10,'resumed streaming cancels the previous completion deadline');resume.dispose();assert.equal(resumeClock.timers.size,0)
const resetClock=new Clock(),resetFrames:SlideStreamView[]=[],reset=createSlideStream(view=>resetFrames.push(view),resetClock)
reset.update(slide('old'),true);resetClock.advance(0);reset.update(undefined,false);const resetCount=resetFrames.length;resetClock.advance(5000);assert.equal(resetFrames.length,resetCount,'clearing a page cancels its pending frames')
reset.update(slide('new'),false);assert.deepEqual(resetFrames.at(-1)!.slide.page.elements.map(value=>value.elementId),['new']);assert.equal(resetFrames.at(-1)!.active,undefined);reset.dispose()
console.log('PASS slide streaming: ordered reveal, incremental updates, completion, removal, reduced motion and disposal')
