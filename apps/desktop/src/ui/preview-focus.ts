export function focusPreviewTrigger(id:string){
 document.querySelector<HTMLButtonElement>('[data-preview-open="'+CSS.escape(id)+'"]')?.focus()
}
