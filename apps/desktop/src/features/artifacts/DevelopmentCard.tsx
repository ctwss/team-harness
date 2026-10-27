import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import type {Artifact} from '../../../../../packages/demo/model'
import {stageLabel,type DevelopmentCommand} from '../../../../../packages/demo/development'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import css from './Development.module.css'
import {TaskResult} from './TaskResult'

export function DevelopmentCard({artifact,current,decision,previousVersion,onOpen,onDevelop}:{artifact:Artifact;current:boolean;decision?:string;previousVersion?:number;onOpen:()=>void;onDevelop:(command:DevelopmentCommand)=>void}){
 const dev=artifact.development
 if(!dev)return null
 if(dev.stage==='build')return <section data-testid="development-card" data-stage="build"><TaskResult artifact={artifact} previousVersion={previousVersion} onOpen={onOpen}/>{!current&&<p className={css.deliveryHistory}>{decision??t('archived')}</p>}</section>
 return <section className={css.turnCard} data-testid="development-card" data-stage={dev.stage}>
  <header><Icon name="sparkles" size={17}/><strong>{t(stageLabel(dev.stage))}</strong><small>v{artifact.version}</small></header>
  <p>{!current?(decision??t('archived')):t(dev.stage==='brief'?'devStageHint':dev.stage==='design'?'devDirectionReady':'devPagesReady')}</p>
  {current&&dev.stage==='brief'&&<div className={css.startOptions}>{(['design','prototype','build'] as const).map((stage,index)=><button key={stage} onClick={()=>onDevelop({stage})}><span>0{index+1}</span>{t(stage==='design'?'devStartDesign':stage==='prototype'?'devStartPrototype':'devStartBuild')}<Icon name="forward" size={14}/></button>)}</div>}
  <div className={css.cardActions}><Button variant="outline" onClick={onOpen} data-preview-open={artifact.id}><Icon name="external" size={14}/>{t(dev.stage==='design'?'devCompare':'devOpen')}</Button>{current&&dev.stage==='prototype'&&<Button variant="primary" onClick={()=>onDevelop({stage:'build'})}>{t('devStartBuild')}<Icon name="forward" size={14}/></Button>}{!current&&<small>{t('archived')}</small>}</div>
 </section>
}
