import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {ChatMarkdown} from './ChatMarkdown'
import {useStreamingText} from './useStreamingText'

export function ThoughtProcess({eventKey,text,active}:{eventKey:string;text:string;active:boolean}){
 const display=useStreamingText(eventKey,text,active)
 return <details className="th-thought" data-testid="thought-process" data-thought-active={active||undefined}><summary data-chat-disclosure><span>{t('thinkingProcess')}</span><Icon name="down" size={16}/></summary><div className="th-thought-body"><ChatMarkdown text={display.text} streaming={!display.settled}/></div></details>
}
