/** Compact only recorded context; never infer text outside the recorded quotation. */
export function compactQuoteContext(value:string|undefined,side:'prefix'|'suffix'):string {
 if(!value)return ''
 const segments=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter().segment(value),item=>item.segment):Array.from(value)
 if(segments.length<=24)return value
 return side==='prefix'?'…'+segments.slice(-24).join(''):segments.slice(0,24).join('')+'…'
}
