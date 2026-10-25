<script>
import {h} from 'vue'
import {buildTypes} from '../../../../packages/demo/build-types'
import {text} from '../../../../packages/demo/i18n'
export default {
  name:'BuildTypePicker',
  props:{buildType:{type:String,default:null},open:{type:Boolean,default:false}},
  emits:['pick','toggle','clear'],
  setup(props,{emit}){
    return function render(){
      /** @type {any[]} */
      const children=[]
      /** @type {any[]} */
      const triggerChildren=[]
      if(props.buildType){
        const item=buildTypes.find(entry=>entry.id===props.buildType)
        triggerChildren.push(h('span',{'data-testid':'build-type-tag'},item?text(item.label):''))
      }else{
        triggerChildren.push(h('span',text('buildTypeChoose')))
      }
      children.push(h('button',{type:'button','data-testid':'build-trigger','aria-label':text('buildTypeChoose'),'aria-expanded':props.open?'true':'false',style:{display:'inline-flex',alignItems:'center',gap:'4px',flexShrink:0,whiteSpace:'nowrap',minWidth:'44px',height:'44px',padding:'0 10px',border:'1px solid var(--line)',borderRadius:'999px',background:'transparent',color:'var(--secondary)',fontSize:'12px'},onClick:()=>emit('toggle')},triggerChildren))
      if(props.buildType){
        children.push(h('button',{type:'button','data-testid':'build-type-clear','aria-label':text('buildTypeClear'),style:{minWidth:'44px',width:'44px',height:'44px',padding:'0',border:'0',background:'transparent',color:'var(--muted)'},onClick:()=>emit('clear')},'×'))
      }
      return h('span',{style:{display:'inline-flex',alignItems:'center',gap:'4px',flexShrink:0}},children)
    }
  }
}
</script>
