import {projectPublishedUrl} from '../conversation/project-delivery'

/** Encode the recorded address locally; no network request is made. */
export interface ProjectQr {image:string;modules:number}
export async function projectQrDataUrl(value:string):Promise<ProjectQr> {
 const address=projectPublishedUrl(value)
 if(!address)throw new Error('Invalid recorded project URL')
 const {default:qrcode}=await import('qrcode-generator')
 const qr=qrcode(0,'M');qr.addData(address);qr.make()
 return {image:qr.createDataURL(3,12),modules:qr.getModuleCount()}
}

/** Render whole module pixels and retain a four-module quiet zone. */
export function projectQrDisplaySize(modules:number,viewportWidth:number,viewportHeight=Infinity):number|undefined {
 if(!Number.isInteger(modules)||modules<21||modules>177||!Number.isFinite(viewportWidth))return
 const cells=modules+8,available=Math.max(0,Math.min(viewportWidth-50,viewportHeight-140)),maximum=Math.floor(available/cells)
 if(maximum<2)return
 return cells*Math.min(maximum,Math.max(2,Math.floor(156/cells)))
}
