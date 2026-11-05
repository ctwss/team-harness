/** Local demonstration metadata; this does not connect to a project database. */
export const projectDatabaseTables=[{id:'users',label:'users'},{id:'manusAuth',label:'Manus Auth'}] as const
export type ProjectDatabaseTable=typeof projectDatabaseTables[number]['id']
export const projectDatabaseColumns=['id','openId','name','email','loginMethod','role','createdAt','updatedAt','lastSignedIn'] as const
export type ProjectDatabaseColumn=typeof projectDatabaseColumns[number]
export const projectSettingsSections=[{id:'general',label:'projectGeneral'},{id:'secrets',label:'projectSecrets'},{id:'backend',label:'projectBackend'},{id:'usage',label:'projectUsage'}] as const
export type ProjectSettingsSection=typeof projectSettingsSections[number]['id']
export function toggleProjectColumn(columns:readonly ProjectDatabaseColumn[],column:ProjectDatabaseColumn):ProjectDatabaseColumn[]{
 return columns.includes(column)?columns.filter(item=>item!==column):projectDatabaseColumns.filter(item=>item===column||columns.includes(item))
}
