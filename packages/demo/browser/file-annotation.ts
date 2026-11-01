/** Client-side identity for draft annotations; it is not an authorization token. */
export function newFileAnnotationId():string{
 const bytes=new Uint32Array(3);crypto.getRandomValues(bytes)
 return 'file-annotation:'+Array.from(bytes,value=>value.toString(16).padStart(8,'0')).join('')
}
