import type {ShowcaseExample} from '../../../packages/demo/showcase-types'
import {reply,document,attachment,chapter} from './helpers'
const before='```tsx\nuseEffect(() => {\n  fetch(url).then(r => r.json()).then(setData);\n}, [url]);\n```'
const after='```tsx\nuseEffect(() => {\n  const controller = new AbortController();\n  let active = true;\n  async function load() {\n    try {\n      const response = await fetch(url, {signal: controller.signal});\n      if (!response.ok) throw new Error(`HTTP ${response.status}`);\n      const value = await response.json();\n      if (active) setData(value);\n    } catch (error) {\n      if (active && !controller.signal.aborted) setError(String(error));\n    }\n  }\n  void load();\n  return () => { active = false; controller.abort(); };\n}, [url]);\n```'
const investigation='# 登录问题复现记录\n\n## 场景\n390px宽度手机，聚焦密码框，软键盘打开。\n\n## 实际\n固定底部的登录按钮被键盘遮挡；切换页面后旧请求仍可能回写状态。\n\n## 预期\n输入保留、表单可滚动、主要操作可达；已离开的页面不接收过期结果。\n\n## 分开处理\n请求取消与可用视口是两个问题，不能认为修复一个就解决另一个。\n\n仅为虚构复现资料，附件截图只保留元数据，未保存原图字节。'
const fix='# 登录修复建议\n\n## 请求生命周期\n'+after+'\n\n## 表单布局\n优先使用可滚动表单，减少固定底部提交区。必要时监听visualViewport变化；卸载移除同一监听器。键盘收起后恢复布局，不清除输入草稿。\n\n## 验证\n快速切换页面、连续切换请求、取消与网络失败分别检查。390px Web可检查溢出；真实软键盘仍需设备验证。\n\n代码为展示片段，未在真实应用构建或执行。'
export function loginProject():ShowcaseExample{return {complete:false,
 work:{revision:2,summary:'修复建议已整理，最后一轮模拟验证失败，可重试或继续补充证据',items:['复核请求取消与结果所有权','检查表单滚动和草稿','取得真机键盘验证结果']},
 turns:[
 reply('我们要排查登录问题，先帮我理解OAuth，不要一开始就改代码。','OAuth用于授权应用访问特定资源；身份登录通常还涉及OpenID Connect。可把授权想成有限权限卡，应用不应因此获得账户密码。这个类比不能代替实现审查。',{milestone:chapter('01 · 理解与定位','先分清协议、请求和页面问题。')}),
 reply('授权成功以后，为什么页面仍可能显示失败？','可能是回调处理、会话建立、请求失败或界面状态更新的问题。需要看具体错误和代码；不能仅凭授权成功推定页面正常。'),
 reply('这里的请求在离开页面后仍调用setData。','这段代码没有取消请求，也没有结果所有权检查；应处理旧请求完成、非成功HTTP状态与真实错误展示。',{attachments:[attachment('login-request','请求片段.tsx',before,'text/plain')]}),
 document('request-v1','请求生命周期审查','Atlas，先审查当前片段，把风险记录下来。','记录了过期结果回写与错误分流风险。尚未运行实际请求。','# 请求生命周期审查\n\n'+before+'\n\n风险：页面卸载后仍回写；不同url的响应可能乱序；未处理HTTP错误。',{bot:'reviewer'}),
 reply('只调用abort是不是足够？','建议同时确认结果是否仍属于当前作用域。取消控制请求生命周期，active标记阻止过期结果写入；取消异常不作为用户可见的网络故障。'),
 document('request-v2','请求生命周期审查','给一份可审阅的修订片段，保留前后差异。','修订片段加上取消、作用域与错误分流。数据结构校验仍需结合真实接口，此处未执行。','# 请求生命周期审查\n\n'+after+'\n\n仍需根据真实响应校验数据结构。取消异常与真实网络失败分别展示。',{bot:'reviewer',sources:['request-v1'],milestone:chapter('02 · 请求修订','在同一固定文稿中对照代码变化。')}),
 reply('请求部分先记住，手机上还有按钮遮挡问题。','请补充设备宽度、聚焦字段、按钮定位方式及键盘前后表现。它与请求取消相关联，但属于独立的布局问题。'),
 reply('390px手机，密码框聚焦后，固定底部按钮被挡住。截图已不在当前浏览器。','收到截图元数据和复现说明。原图字节未保存，打开附件会提示重新选择；不会把占位图当作实际截图证据。',{attachments:[{id:'login-keyboard-image',name:'登录键盘遮挡.png',type:'image/png',size:0}],milestone:chapter('03 · 手机复现','区分已有说明和仍缺失的设备证据。')}),
 document('investigation','登录复现记录','Aria，整理复现和预期，别把浏览器模拟当真机。','复现记录区分请求回写与按钮遮挡，标记原图缺失及真机待验证。',investigation,{bot:'designer',sources:['request-v2']}),
 reply('如何判断键盘，不要简单拿屏幕高度减窗口高度。','布局视口与视觉视口可能不同，地址栏变化也会影响高度。先让表单在可用空间滚动，必要时结合visualViewport变化与焦点状态，避免只靠固定高度猜测。'),
 reply('请团队分工：Nova整理修复，Atlas检查清理与边界。','Nova提供请求和布局建议，Atlas检查取消、监听器释放、草稿保留和恢复。当前没有真实设备或外部构建任务。',{key:'dispatch',teamwork:true}),
 document('fix','登录修复建议','整理请求与布局修复建议，列明验证步骤。','修复建议将请求生命周期和表单滚动分别处理，保留未执行边界。',fix,{dependsOn:['dispatch'],sources:['request-v2','investigation'],milestone:chapter('04 · 验证与恢复','保留失败与停止记录，最后一轮可实际重试。')}),
 reply('Atlas，检查这份建议还有没有遗漏。','检查重点：移除同一个resize监听器、取消后不报网络失败、快速切页不回写、软键盘变化不清草稿。Web窄屏通过也不能替代设备验收。',{key:'review',bot:'reviewer',initiator:'developer',dependsOn:['fix'],sources:['fix']}),
 reply('先执行一轮模拟验证。','本轮模拟验证失败，未取得真机键盘结果。修复建议和历史代码不变，没有形成新的应用成果。',{key:'first-check',status:'failed',dependsOn:['review']}),
 reply('先停止排查，我需要补一台实际设备。','已停止这一轮，保留文稿、复现记录与草稿。没有继续发起外部任务。',{status:'cancelled'}),
 reply('继续，先说明恢复前需要哪些证据。','需要原始截图或录屏、浏览器与系统版本、真实键盘前后视口及布局记录。现在可以模拟重试流程，但不能据此宣称真机修复完成。',{sources:['fix','investigation']}),
 reply('尝试恢复模拟检查，失败时保留重试入口，不要生成虚构的通过报告。','模拟验证仍失败；可点击本轮“重试”观察恢复，也可补充实际设备证据后续聊。没有真实构建、命令执行或设备检查。',{key:'last-check',recoveryOf:'first-check',status:'failed',dependsOn:['review']}),
]}}
