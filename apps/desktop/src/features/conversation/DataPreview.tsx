import {useState} from 'react'
import {dataRows,type ConversationData} from '../../../../../packages/demo/conversation/data-view'
import {text as t} from '../../../../../packages/demo/i18n'
import css from './DataPreview.module.css'
export function DataPreview({data}:{data:ConversationData}){
 const [table,setTable]=useState(false),[sorted,setSorted]=useState(false)
 const columns=data.headers.map((label,column)=>({id:'column:'+column,label,column}))
 const chart=data.numeric&&!table,rows=dataRows(data,sorted),max=Math.max(1,...rows.map(row=>Number(row[1])))
 return <section className={css.data} data-testid="conversation-data"><header><strong>{data.name}</strong>{data.numeric&&<><button aria-pressed={chart} onClick={()=>setTable(!table)}>{t(chart?'dataTable':'dataChart')}</button><button aria-pressed={sorted} onClick={()=>setSorted(!sorted)}>{t(sorted?'dataOriginal':'dataSort')}</button></>}</header>
 {chart?<ul className={css.bars} aria-label={data.headers[1]}>{rows.map(row=><li key={data.rows.indexOf(row)}><span>{row[0]}</span><div><i style={{width:Number(row[1])/max*100+'%'}}/></div><strong>{row[1]}</strong></li>)}</ul>:<div className={css.table}><table><thead><tr>{columns.map(cell=><th key={cell.id} scope="col">{cell.label}</th>)}</tr></thead><tbody>{rows.map(row=><tr key={data.rows.indexOf(row)}>{columns.map(cell=><td key={cell.id}>{row[cell.column]}</td>)}</tr>)}</tbody></table></div>}{data.limited&&<small>{t('dataExcerpt')}</small>}</section>
}
