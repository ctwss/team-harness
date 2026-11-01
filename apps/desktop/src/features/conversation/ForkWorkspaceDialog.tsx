import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {canForkWorkspace,type ForkWorkspace,type ForkWorkspaceStrategy} from '../../../../../packages/demo/conversation/fork-workspace'
import {text as t,type Word} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import '../../../../../packages/demo/visual/fork-workspace.css'
const messages:Record<Exclude<ForkWorkspace['state'],'ready'>,Word>={checking:'branchWorkspaceChecking',offline:'branchWorkspaceOffline',missing:'branchWorkspaceMissing','not-git':'branchWorkspaceNotGit',unsupported:'branchWorkspaceUnsupported',error:'branchWorkspaceError'}
export function ForkWorkspaceDialog({open,workspace,onClose,onSelect}:{open:boolean;workspace:ForkWorkspace;onClose:()=>void;onSelect:(strategy:ForkWorkspaceStrategy)=>void}){
 return <Modal open={open} onClose={onClose} title={t('branchWorkspaceTitle')} headless backdropBlur={false} className="th-fork-workspace"><header><h2>{t('branchWorkspaceTitle')}</h2><button type="button" aria-label={t('close')} onClick={onClose}><Icon name="close" size={18}/></button></header><div className="th-fork-workspace-options"><button type="button" data-fork-strategy="reuse" disabled={!canForkWorkspace(workspace,'reuse')} onClick={()=>onSelect('reuse')}><strong>{t('branchWorkspaceReuse')}</strong><small>{t('branchWorkspaceReuseHint')}</small></button><button type="button" data-fork-strategy="worktree" disabled={!canForkWorkspace(workspace,'worktree')} onClick={()=>onSelect('worktree')}><strong>{t('branchWorkspaceNew')}</strong><small>{t(workspace.state==='ready'?'branchWorkspaceNewHint':messages[workspace.state])}</small></button></div><small className="th-fork-workspace-mock">{workspace.deviceName} · {t('branchWorkspaceMock')}</small></Modal>
}
