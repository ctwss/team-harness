/** Transcribed from the visible child panel of the private expense task. */
export const recordedReceiptJob={
 assignment:'在 /home/ubuntu/feiyue Expo React Native 项目中，仅创建 components/demo-receipt.tsx，不修改其他文件。制作一个紧凑真实感但明确标示「虚构示例 · 非真实凭证」的可视收据组件，浅纸色、细分隔线，React Native View/Text 实现、无需网络和图片资产，适合手机、辅助功能。导出 `DEMO_RECEIPT_PREFIX = \'demo-receipt:\'`、`DEMO_MERCHANT = \'星桥商务酒店（虚构）\'`、`DEMO_AMOUNT = 268`、`DemoReceipt({receipt}: {receipt:string})`，receipt 格式 `demo-receipt:YYYY-MM-DD`；组件显示商户、消费日期（取后缀）、金额 ¥268.00、费用摘要“出差住宿（虚构）”，不依赖当前表单字段，因此用户改表单时示例凭证内容不会随之改变。另导出 `isDemoReceipt(receipt?:string):boolean` 方便主界面区分普通图片，不接触真实服务。风格与深绿/暖白界面一致，避免过度花哨。完成后报告。',
 steps:['我会先检查项目现有组件风格和 TypeScript 配置，然后只创建指定的示例收据组件。','查看项目结构和组件目录，确认实现约束。','检查现有组件和界面使用的色彩与样式。','创建独立、无网络依赖的虚构示例收据组件。','组件已创建；我会检查类型和代码规范，确认没有引入其他依赖。','运行项目 TypeScript 检查。','对新组件进行 ESLint 检查并确认文件状态。'],
 result:'已仅创建 `/home/ubuntu/feiyue/components/demo-receipt.tsx`，实现固定虚构商户、金额和费用摘要，日期读取凭证后缀，并提供明确虚构标识、无障碍说明及所需导出。无网络或图片依赖，内容不受表单字段影响。`pnpm check` 和该文件的 ESLint 检查均通过。',
}
