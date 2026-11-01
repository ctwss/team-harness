import assert from 'node:assert/strict'
import {inlinePartText,validMessageInlineContents,type MessageInlineContents} from '../packages/demo/conversation/message-inline'
import {visibleMessageReferences} from '../packages/demo/conversation/message-inline-render'
import type {ContextReference} from '../packages/demo/conversation/context'
import {compactQuoteContext} from '../packages/demo/conversation/quote-preview'
const reference:ContextReference={schema:1,kind:'message',id:'fixed',conversationId:'session',taskId:'task',contentId:'task:message:user:1',version:1,title:'消息',summary:'原始摘录',role:'user',range:{start:0,end:4}}
const quote={kind:'quote' as const,referenceId:'fixed',label:'引用摘录',quote:'原始摘录'}
const contents:MessageInlineContents={schema:1,parts:[{kind:'text',text:'请看 '},quote,{kind:'text',text:'。'}]},plain=contents.parts.map(inlinePartText).join('')
assert.equal(validMessageInlineContents(contents,plain),true)
assert.deepEqual(visibleMessageReferences(plain,contents,[reference]),[],'an interactive in-text quote is not duplicated as a trailing chip')
const mismatch:MessageInlineContents={schema:1,parts:[{...quote,quote:'其他文本'}]}
assert.deepEqual(visibleMessageReferences('引用摘录',mismatch,[reference]),[reference],'a mismatched quotation never hides its actual source')
const linked:MessageInlineContents={schema:1,parts:[{kind:'text',text:'[链接 '},quote,{kind:'text',text:'](https://example.invalid)'}]}
assert.deepEqual(visibleMessageReferences(linked.parts.map(inlinePartText).join(''),linked,[reference]),[reference],'a noninteractive tag within a link leaves the original source reachable')
const code:MessageInlineContents={schema:1,parts:[{kind:'text',text:'`'},quote,{kind:'text',text:'`'}]}
assert.deepEqual(visibleMessageReferences(code.parts.map(inlinePartText).join(''),code,[reference]),[reference],'a plain-text fallback leaves the original source reachable')
assert.equal(validMessageInlineContents({schema:1,parts:[{...quote,referenceId:''}]},'引用摘录'),false)
assert.equal(validMessageInlineContents({schema:1,parts:[{...quote,source:{prefix:'前文',suffix:'后文'}}]},'引用摘录'),true,'explicit source context keeps the plain prompt unchanged')
assert.equal(validMessageInlineContents({schema:1,parts:[{...quote,source:{prefix:'甲'.repeat(4001)}}]},'引用摘录'),false,'oversized context is rejected')
assert.equal(validMessageInlineContents({schema:1,parts:[{...quote,source:{prefix:'前文',unexpected:'x'}}]},'引用摘录'),false,'unrecorded source fields are rejected')
assert.equal(compactQuoteContext('甲'.repeat(25),'prefix'),'…'+'甲'.repeat(24));assert.equal(compactQuoteContext('乙'.repeat(25),'suffix'),'乙'.repeat(24)+'…')
assert.equal(compactQuoteContext('👨‍👩‍👦'.repeat(25),'prefix'),'…'+'👨‍👩‍👦'.repeat(24),'context truncation keeps grapheme clusters intact when supported')
console.log('PASS inline quotation identity, duplicate suppression and noninteractive fallback')
