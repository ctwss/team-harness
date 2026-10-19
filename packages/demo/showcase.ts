/** Settled fictional histories. The single assembler preserves stable source/version identities. */
import type {Snapshot} from './model'
import {showcaseCatalog} from './showcase-catalog'
import {completeProject} from './showcases/complete-project'
import {knowledgeProject} from './showcases/knowledge'
import {businessReview} from './showcases/business'
import {releaseProject} from './showcases/release'
import {loginProject} from './showcases/login'
import {appendExamples} from './showcases/assemble'
export function appendShowcaseHistory(data:Snapshot,now:number):number {
 return appendExamples(data,now,showcaseCatalog,{
  project:completeProject(),'knowledge-project':knowledgeProject(),'business-review':businessReview(),
  'release-project':releaseProject(),'login-project':loginProject(),
 })
}
