import {Button,Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import type {Snapshot} from '../../../../../packages/demo/model'
import {executionBlock} from '../../../../../packages/demo/model'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {Select} from '../../ui/Select'
import {ConnectorPicker} from '../../ui/ConnectorPicker'
import css from './Composer.module.css'
export function ComposerContext({open,data,botId,machineId,locked,connectorIds,onClose,onMachine,onConnectors,onManage}:{open:boolean;data:Snapshot;botId:string;machineId:string;locked:boolean;connectorIds:string[];onClose:()=>void;onMachine:(id:string)=>void;onConnectors:(ids:string[])=>void;onManage:(section:'environments'|'connectors')=>void}){
 return <Modal open={open} title={t('inputSettings')} onClose={onClose} headless className={css.contextDialog} backdropBlur={false}>
  <header><h2>{t('inputSettings')}</h2><Button aria-label={t('close')} onClick={onClose}><Icon name="close" size={18}/></Button></header>
  <p>{t('chatContextHint')}</p><div className={css.configurationRow}><span>{t('machine')}</span><Select label={t('machine')} value={machineId} disabled={locked} options={[...data.machines.map(machine=>({id:machine.id,label:machine.name,disabled:!!executionBlock(data,botId,machine.id)})),{id:'manage',label:t('manageEnvironments')}]} onChange={id=>id==='manage'?onManage('environments'):onMachine(id)}/></div>
  <div className={css.configurationRow}><span>{t('connectors')}</span><ConnectorPicker connections={data.appConnections} selected={connectorIds} onChange={onConnectors} onManage={()=>onManage('connectors')}/></div>
 </Modal>
}
