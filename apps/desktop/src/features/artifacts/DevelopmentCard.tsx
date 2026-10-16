import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import type {Artifact} from '../../../../../packages/demo/model'
import {directions,stageLabel,type DevelopmentCommand} from '../../../../../packages/demo/development'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import css from './Development.module.css'

export function DevelopmentCard({artifact,current,decision,onOpen,onDevelop}:{artifact:Artifact;current:boolean;decision?:string;onOpen:()=>void;onDevelop:(command:DevelopmentCommand)=>void}){
 const dev=artifact.development
 if(!dev)return null
 return <section className={css.turnCard} data-testid="development-card" data-stage={dev.stage}>
  <header><Icon name={dev.stage==='build'?'build':'sparkles'} size={17}/><strong>{t(stageLabel(dev.stage))}</strong><small>v{artifact.version}</small></header>
  <p>{!current?(decision??t('archived')):t(dev.stage==='brief'?'devStageHint':dev.stage==='design'?'devDirectionReady':dev.stage==='prototype'?'devPagesReady':'devBuildReady')}</p>
  {current&&dev.stage==='brief'&&<div className={css.startOptions}>{(['design','prototype','build'] as const).map((stage,index)=><button key={stage} onClick={()=>onDevelop({stage})}><span>0{index+1}</span>{t(stage==='design'?'devStartDesign':stage==='prototype'?'devStartPrototype':'devStartBuild')}<Icon name="forward" size={14}/></button>)}</div>}
  {current&&dev.stage==='design'&&<div className={css.directionOptions}>{directions.map(direction=><button key={direction.id} onClick={()=>onDevelop({stage:'prototype',direction:direction.id})}><span className={css.directionDot} data-direction={direction.id}/>{t(direction.title)}<Icon name="chevron" size={14}/></button>)}</div>}
  <div className={css.cardActions}><Button variant="outline" onClick={onOpen} data-preview-open={artifact.id}><Icon name="external" size={14}/>{t(dev.stage==='design'?'devCompare':'devOpen')}</Button>{current&&dev.stage==='prototype'&&<Button variant="primary" onClick={()=>onDevelop({stage:'build'})}>{t('devStartBuild')}<Icon name="forward" size={14}/></Button>}{!current&&<small>{t('archived')}</small>}</div>
 </section>
}
