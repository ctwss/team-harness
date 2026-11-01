/** An explicitly recorded mock billing notice, scoped to the message event. */
export type CreditNotice='waived'|'campaign'
export function validCreditNotice(value:unknown):value is CreditNotice{return value==='waived'||value==='campaign'}
