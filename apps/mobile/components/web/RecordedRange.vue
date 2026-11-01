<script lang="ts">
import {defineComponent,h} from 'vue'

// Render the native Web input directly: uni-app's template input is text-only.
export default defineComponent({
 props:{max:{type:Number,required:true},value:{type:Number,required:true},label:{type:String,required:true}},
 emits:['select'],
 setup(props,{emit}){return()=>h('input',{class:'th-recorded-range',type:'range',min:0,max:props.max,value:props.value,'aria-label':props.label,onInput:(event:Event)=>emit('select',Number((event.target as HTMLInputElement).value))})},
})
</script>
