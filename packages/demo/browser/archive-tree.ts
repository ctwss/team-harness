export interface ArchiveNode {path:string;name:string;directory:boolean;children:ArchiveNode[]}

/** The same expanded-directory projection is used by both clients. */
export function visibleArchiveNodes(tree:ArchiveNode[],expanded:ReadonlySet<string>):{node:ArchiveNode;depth:number}[]{
 const rows:{node:ArchiveNode;depth:number}[]=[]
 const visit=(nodes:ArchiveNode[],depth:number)=>{for(const node of nodes){rows.push({node,depth});if(node.directory&&expanded.has(node.path))visit(node.children,depth+1)}}
 visit(tree,0);return rows
}
