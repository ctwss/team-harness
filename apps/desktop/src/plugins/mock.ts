import type { Context } from '@deepseek-ai/cordis'
import { DemoModel } from '../../../../packages/demo/model'
export function apply(ctx:Context):void {
 const model=new DemoModel(localStorage)
 ctx.reflect.provide('team',model)
 ctx.effect(()=>()=>model.dispose(),'team mock jobs and observers')
}
declare module '@deepseek-ai/cordis' { interface Context { team:DemoModel } }

