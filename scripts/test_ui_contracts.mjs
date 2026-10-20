import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
const read=file=>fs.readFileSync(path.join(root,file),'utf8')
const contain=(file,needles)=>needles.forEach(needle=>assert.ok(read(file).includes(needle),file+' must contain '+needle))
const match=(file,pattern,message)=>assert.ok(pattern.test(read(file)),message||file+' did not match '+pattern)

const turn='apps/mobile/components/conversation/ConversationTurn.uvue'
contain(turn,["followup:[value:string]","emit('followup',suggestion.prompt)",':data-followup-prompt="suggestion.prompt"','item.turn.showSources','item.turn.showFollowups'])
match(turn,/<view[^>]*class="followups"[^>]*role="group"/,'mobile follow-up suggestions need a labelled group')
match(turn,/:role="item\.turn\.isLatest\?'status':undefined"/,'latest mobile completion needs status semantics')

const chat='apps/mobile/components/conversation/Chat.uvue'
match(chat,/@followup="value\s*=>\s*emit\('followup',value\)"/g,'both mobile conversation entry paths must forward follow-up events')
const forwarded=read(chat).match(/@followup="value\s*=>\s*emit\('followup',value\)"/g)||[]
assert.equal(forwarded.length,2)
const page='apps/mobile/components/conversation/ConversationPage.uvue'
match(page,/@followup="value\s*=>\s*emit\('followup',value\)"/)
const workspace='apps/mobile/components/Workspace.uvue'
contain(workspace,['@followup="insertPrompt"','function insertPrompt(value:string)','appendComposerPrompt(draft.value,value)','[data-testid=task-composer-editor] textarea'])

const desktopChat='apps/desktop/src/features/conversation/Chat.tsx'
contain(desktopChat,['onFollowup:(prompt:string)=>void','data-followup-prompt={item.prompt}','item.turn.showSources','item.turn.showFollowups'])
const desktopPage='apps/desktop/src/features/conversation/ConversationPage.tsx'
contain(desktopPage,['onFollowup={prompt=>','appendComposerPrompt(composerFor(view.composers,conversation.key).draft,prompt)','[data-testid=task-composer-editor] textarea'])
contain('apps/desktop/src/features/conversation/Composer.tsx',['data-testid="task-composer-editor"'])
contain('apps/mobile/components/conversation/Composer.uvue',['data-testid="task-composer-editor"'])

const composer='packages/demo/browser/composers.ts'
contain(composer,['export function appendComposerPrompt',"text('followupDraftLimit')",'next.length>2000'])
const projection='packages/demo/conversation/presentation.ts'
contain(projection,['item.taskId===task.id','isLatest:false','showSources:false','showFollowups:false'])
match(projection,/turn\.isLatest\s*=\s*turn\.task\.id\s*===\s*latestTurnId/,'latest turn visibility must be assigned in shared projection')
match(projection,/turn\.showSources\s*=\s*turn\.task\.id\s*===\s*latestSourceTurnId/,'latest sources visibility must be assigned in shared projection')
match(projection,/turn\.showFollowups\s*=\s*turn\.isLatest\s*&&\s*\['succeeded','approved'\]/,'follow-up visibility must require the latest completed turn')
assert.ok(!read('apps/desktop/src/features/conversation/Chat.module.css').includes('.messageActions{opacity:0'),'completion actions must not be hidden by a parent opacity rule')
console.log('PASS UI contracts: shared turn visibility, follow-up forwarding, draft append and stable composer selectors')
