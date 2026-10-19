import {Component,type ReactNode} from 'react'
import {text as t} from '../../../../../packages/demo/i18n'
export class ContentBoundary extends Component<{children:ReactNode;onFix:(message:string)=>void},{error:string;attempt:number}>{
 state={error:'',attempt:0}
 static getDerivedStateFromError(error:unknown){return {error:(error instanceof Error?error.message:String(error)).slice(0,400)}}
 render(){return this.state.error?<section role="alert"><h2>{t('previewFailed')}</h2><p>{this.state.error}</p><button onClick={()=>this.setState(state=>({error:'',attempt:state.attempt+1}))}>{t('previewRetry')}</button><button onClick={()=>this.props.onFix(this.state.error)}>{t('previewFix')}</button></section>:<div key={this.state.attempt} style={{display:'contents'}}>{this.props.children}</div>}
}
