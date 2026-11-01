/** Terminal CJK characters occupy two fixed-width cells; preserve the copied text. */
export function terminalRuns(text:string):{text:string;wide:boolean;cells:number;offset:number}[]{
 const runs=text.match(/[\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]+|[^\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]+/g)??[]
 if(runs.length>4096)return [{text,wide:false,cells:0,offset:0}]
 let offset=0
 return runs.map(value=>{const current=offset;offset+=value.length;return {text:value,wide:/^[\u3000-\u303f\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(value),cells:value.length*2,offset:current}})
}
