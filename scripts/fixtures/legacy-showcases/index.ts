import type {Snapshot,StoragePort} from '../../../packages/demo/model'
import {STORAGE_KEY} from '../../../packages/demo/model'
import {seed} from '../base-snapshot'
import {appendExamples} from '../../../packages/demo/showcases/assemble'
import {completeProject} from './complete-project'
import {knowledgeProject} from './knowledge'
import {businessReview} from './business'
import {releaseProject} from './release'
import {loginProject} from './login'

const entries=[
 {key:'knowledge-project',title:'团队知识库选型：从资料对比到试点决定',category:'research',capabilities:['conversation','sources','data','document','team','long']},
 {key:'business-review',title:'经营复盘：从原始数据到改进建议',category:'data',capabilities:['sources','data','code','document','versions','long']},
 {key:'release-project',title:'产品发布：从内容初稿到审核交接',category:'writing',capabilities:['document','versions','team','review','long']},
 {key:'login-project',title:'登录问题：从原理理解到排障恢复',category:'development',capabilities:['conversation','sources','code','recovery','long']},
 {key:'project',title:'亲子猜猜：从需求访谈到第二版交付',category:'development',capabilities:['sources','document','preview','versions','team','review','long']},
]
export function longFixture():Snapshot {
 const data=seed()
 appendExamples(data,1800000000000,entries,{project:completeProject(),'knowledge-project':knowledgeProject(),'business-review':businessReview(),'release-project':releaseProject(),'login-project':loginProject()})
 return data
}
export function installLongFixture(storage:StoragePort):void {storage.setItem(STORAGE_KEY,JSON.stringify(longFixture()))}
