/** Content-only Office preview data; file originals remain local to the browser tab. */
export type OfficeBlock={kind:'paragraph';text:string}|{kind:'table';rows:string[][]}
export interface OfficeComment {id:string;author:string;date:string;text:string}
export interface OfficeComments {items:OfficeComment[];count?:number;limited:boolean;error?:boolean}
export interface OfficeCommentState {file:File;comments:OfficeComments}
export interface OfficeSlide {name:string;text:string}
export interface OfficePresentationState {file:File}
export interface OfficePresentationCommand {file:File;mode:'presenter'|'slideshow';start:'current'|'beginning'}
export type OfficePreviewData=
 | {kind:'word';blocks:OfficeBlock[];limited:boolean;comments?:OfficeComments}
 | {kind:'spreadsheet';sheets:{name:string;rows:{number:string;cells:string[]}[]}[];limited:boolean}
 | {kind:'presentation';slides:OfficeSlide[];limited:boolean}
