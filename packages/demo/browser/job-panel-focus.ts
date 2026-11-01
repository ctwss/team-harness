/** Return keyboard focus to the recorded row after the reader has switched back. */
export function focusJobPanelReturn(itemId:string,list:boolean){
 requestAnimationFrame(()=>{
  const candidates=document.querySelectorAll(list?'[data-testid=job-panel-list]':'[data-testid=job-group-detail]')
  let root:HTMLElement|null=null
  for(let i=0;i<candidates.length;i++){const candidate=candidates[i] as HTMLElement;if(candidate.getClientRects().length){root=candidate;break}}
  if(!root)return
  const rows=root.querySelectorAll('[data-job-row]'),cards=root.querySelectorAll('[data-cascade-entry]')
  let target:HTMLElement|null=null
  for(let i=0;i<rows.length;i++){const row=rows[i] as HTMLElement;if(row.dataset.jobRow===itemId){target=row.querySelector('button') as HTMLElement|null;break}}
  if(!target)for(let i=0;i<cards.length;i++){const card=cards[i] as HTMLElement;if(card.dataset.cascadeEntry===itemId){target=card.querySelector('button') as HTMLElement|null;break}}
  ;(target??root).focus({preventScroll:true})
 })
}
