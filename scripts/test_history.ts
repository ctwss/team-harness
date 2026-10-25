import assert from 'node:assert/strict'
import {HISTORY_WINDOW,historyRange,historyForTurn,shiftHistory} from '../packages/demo/conversation/history'
import {readDisclosure,writeDisclosure,clearDisclosures} from '../packages/demo/conversation/disclosure'
const entries=Array.from({length:160},(_,i)=>({id:'entry-'+i,turnIds:['turn-'+i]}))
assert.deepEqual(historyRange(0),{start:0,end:0})
assert.deepEqual(historyRange(32),{start:0,end:32})
assert.deepEqual(historyForTurn(entries),{start:100,end:160})
assert.deepEqual(historyForTurn(entries,'turn-0'),{start:0,end:60})
assert.deepEqual(historyForTurn(entries,'turn-80'),{start:50,end:110})
entries[80].turnIds.push('collaborator')
assert.deepEqual(historyForTurn(entries,'collaborator'),historyForTurn(entries,'turn-80'))
assert.deepEqual(historyForTurn(entries,'deleted'),historyForTurn(entries))
let range=historyRange(entries.length)
for(let i=0;i<12;i++){range=shiftHistory(range,entries.length,'earlier');assert.ok(range.start>=0&&range.end-range.start<=HISTORY_WINDOW)}
assert.equal(range.start,0)
for(let i=0;i<12;i++){range=shiftHistory(range,entries.length,'later');assert.ok(range.end<=entries.length&&range.end-range.start<=HISTORY_WINDOW)}
assert.equal(range.end,160)
assert.deepEqual(historyRange(161),{start:101,end:161})
writeDisclosure('turn:1',{process:true});writeDisclosure('turn:1',{groups:{tools:true}})
assert.equal(readDisclosure('turn:1').process,true)
assert.equal(readDisclosure('turn:1').groups.tools,true)
assert.equal(readDisclosure('turn:2').process,undefined)
clearDisclosures();assert.equal(readDisclosure('turn:1').process,undefined)
console.log('PASS bounded history, group-member lookup, empty/deleted targets, growth, page boundaries and attempt-specific disclosure choices')
