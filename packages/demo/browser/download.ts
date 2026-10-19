import {developmentSource} from '../development'
import type {Artifact} from '../model'

/** Download a fixed artifact as Markdown without importing DOM APIs into the model. */
export function downloadArtifact(artifact:Artifact):void {
 const url=URL.createObjectURL(new Blob(['# '+artifact.title+'\n\n'+artifact.content+(artifact.development?'\n\n```js\n'+developmentSource(artifact.development)+'\n```':'')],{type:'text/markdown;charset=utf-8'}))
 const link=document.createElement('a');link.href=url;link.download='team-harness-'+artifact.id+'.md';link.click()
 setTimeout(()=>URL.revokeObjectURL(url),1000)
}
