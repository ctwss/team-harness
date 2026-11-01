import {seed} from './fixtures/base-snapshot'
import assert from 'node:assert/strict'
import {type Task} from '../packages/demo/model'
import {conversationList,taskListIcon,customizeSection,isCustomizePage,primaryNavigation,routePages} from '../packages/demo/workspace-navigation'
const data=seed(),sample=data.tasks[0]
const task=(id:string,parentTaskId:string|undefined,started:number,prompt=id):Task=>({...sample,id,title:id,prompt,parentTaskId,started,events:[],answer:{text:'回复 '+id}})
const turns=[task('followup','root',30,'修改登录页面'),task('root',undefined,10,'设计首页'),task('branch','root',40),task('other',undefined,20)]
const list=conversationList({tasks:turns})
assert.equal(list.length,2)
assert.equal(list[0].id,'root');assert.equal(list[0].latestId,'branch');assert.equal(list[0].title,'root')
assert.ok(list[0].search.includes('修改登录页面'));assert.ok(list[0].search.includes('设计首页'))
assert.equal(conversationList({tasks:[...turns].reverse()})[0].latestId,'branch')
assert.deepEqual(conversationList({tasks:[]}),[])
assert.equal(conversationList({tasks:[task('orphan','missing',10)]})[0].id,'orphan')
assert.equal(conversationList({tasks:[task('cycle-a','cycle-b',10),task('cycle-b','cycle-a',20)]}).length,1)
const long=Array.from({length:1000},(_,i)=>task('turn-'+i,i?'turn-'+(i-1):undefined,i))
assert.equal(conversationList({tasks:long.reverse()})[0].latestId,'turn-999')
const sameTime=Array.from({length:50},(_,i)=>task('turn-'+i,i?'turn-'+(i-1):undefined,0))
assert.equal(conversationList({tasks:sameTime.reverse()})[0].latestId,'turn-49')
const activeBranch=task('active','root',20);activeBranch.events=[{status:'succeeded',at:50}]
assert.equal(conversationList({tasks:[...turns,activeBranch]})[0].latestId,'active')
const earlier=task('a',undefined,10),later=task('z',undefined,20)
earlier.events=[{status:'succeeded',at:30}];later.events=[{status:'succeeded',at:30}]
assert.deepEqual(conversationList({tasks:[earlier,later]}).map(item=>item.id),['z','a'],'tasks completed in the same clock tick retain newest-first start order')
assert.equal(customizeSection('machines','bots'),'environments')
assert.equal(customizeSection('infrastructure'),'environments')
assert.equal(customizeSection('customize','invalid'),'connectors')
assert.equal(customizeSection('customize','resources'),'environments')
assert.equal(customizeSection('customize','connectors'),'connectors')
assert.ok(isCustomizePage('team'));assert.ok(isCustomizePage('machines'));assert.ok(!isCustomizePage('task'))
assert.deepEqual(primaryNavigation.map(item=>item.page),['artifacts'])
for(const page of ['overview','team','machines','infrastructure','activity','task','share','customize'])assert.ok(routePages.includes(page as typeof routePages[number]))
console.log('PASS workspace navigation ownership, conversation grouping, latest branch, search, legacy orphans/cycles and 1000-turn ancestry')

// Search resolves a concrete option, while navigation roots stay unique across both clients.
const {settingsPages,searchSettings,resolveSettingsView}=await import('../packages/demo/settings')
const {text}=await import('../packages/demo/i18n')
assert.equal(new Set(settingsPages.map(page=>page.key)).size,settingsPages.length)
assert.deepEqual(searchSettings('换行',text).map(result=>[result.page.key,result.target]),[['shortcuts','newlineShortcut']])
assert.deepEqual(searchSettings('dark',text).map(result=>result.target),['dark'])
assert.equal(searchSettings('不存在的设置',text).length,0)
assert.equal(searchSettings('   ',text).length,0)
assert.equal(resolveSettingsView('capabilityMembers','developer').depth,1)
assert.equal(resolveSettingsView('capabilityMembers','developer').view,'memberEditor')
assert.equal(resolveSettingsView('capabilityMembers','developer').parent,'capabilityMembers')
assert.equal(resolveSettingsView('capabilityApps','add').view,'connectorAdd')
assert.equal(resolveSettingsView('runtimeEnvironment','resources').view,'resources')
assert.throws(()=>resolveSettingsView('empty'))
console.log('PASS shared settings option search and hierarchy metadata')

assert.equal(taskListIcon({...sample,development:undefined,output:'document'}),'tasks')
assert.equal(taskListIcon({...sample,development:undefined,output:'website'}),'browser')
assert.equal(taskListIcon({...sample,development:undefined,output:undefined,chatOnly:undefined,delegations:undefined,contentStream:{schema:1,items:[]}}),'tasks','missing metadata keeps a generic task icon')
const pausedTask={...sample,status:'running' as const,pausedAt:100,development:undefined,output:'document' as const}
assert.equal(conversationList({tasks:[pausedTask]})[0].activity,'waiting','taking control is a waiting state, independent of task identity')
assert.equal(conversationList({tasks:[pausedTask]})[0].icon,'tasks')
