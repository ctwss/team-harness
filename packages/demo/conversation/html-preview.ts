/** Render only inside an empty-sandbox iframe; no scripts, forms or network assets. */
export function htmlPreviewDocument(source:string):string {
 const doctype=source.match(/^\uFEFF?\s*<!doctype(?:\s+[^>]*)?>/i)?.[0]??''
 return doctype+'<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; font-src data:; base-uri \'none\'; form-action \'none\'">'+source.slice(doctype.length)
}
