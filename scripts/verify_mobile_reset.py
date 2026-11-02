"""Exercise mobile inherited-context cleanup through the actual reset flow."""
from verify_helpers import STORE,install_long_fixture,message_tool,reset_desktop,reset_mobile,role_clicker


def verify_mobile_reset(command,evaluate,wait,desktop,mobile,screenshot,check):
    click=role_clicker(command)
    command('set','viewport','390','844');reset_desktop(desktop,click,wait)
    install_long_fixture(command,evaluate,wait)
    evaluate("(()=>{const s="+STORE+";s.tasks.find(task=>task.id==='task-demo').answer.text='官网的演示版已完成，可继续在新任务中细化。';localStorage.setItem('team-harness.demo.v1',JSON.stringify(s))})()")
    mobile('task','?id=task-demo');wait("!!document.querySelector('[aria-label=更多消息操作]')")
    original=evaluate(STORE+'.tasks.length')
    message_tool(command,evaluate,wait,'在新任务中继续')
    wait("location.hash.includes('/pages/index/index') && !!document.querySelector('[data-primary-editor=true]')")
    assert evaluate(STORE+'.tasks.length')==original, 'forking prepares a draft without creating a task'
    assert evaluate("!!document.querySelector('[data-testid=branch-context]') && document.querySelector('[data-primary-editor=true]').dataset.editorSource===''"), 'the inherited context is visible before reset'
    screenshot('chat-ui/mobile-fork.png')
    reset_mobile(mobile,click,wait);mobile()
    wait("!document.querySelector('[data-testid=branch-context]') && document.querySelector('[data-primary-editor=true]')?.dataset.editorSource==='' ")
    assert evaluate("!JSON.parse(localStorage.getItem('team-harness.composers.mobile.v1')||'{}').new?.branch"), 'reset does not persist the deleted branch'
    command('fill','[data-primary-editor=true]','重置后创建新任务')
    click('发送 ↑');wait(STORE+".tasks.some(task=>task.prompt==='重置后创建新任务')")
    check('mobile reset clears inherited context and permits a new task')
