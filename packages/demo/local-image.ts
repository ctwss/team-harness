/** Stored previews are bounded, local raster data; no remote URL or active SVG. */
export function validLocalImageData(value:unknown):value is string {
 return typeof value==='string'&&value.length<=200000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
}
