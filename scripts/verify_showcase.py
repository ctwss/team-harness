"""The single recorded Manus reference through both compiled product clients."""
from verify_helpers import STORE, reset_both, role_clicker


def verify_showcase(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check,clients=('desktop','mobile')):
    click=role_clicker(command)
    root='example-manus-long-expense'
    for client in clients:
        reset_both(desktop,mobile,click,wait)
        phone=client=='mobile'
        command('set','viewport','390' if phone else '1416','844' if phone else '827')
        if phone: mobile('tasks')
        else: desktop()
        # Simulate a previous demo snapshot and its separate preview stores.
        evaluate("""(()=>{const state=JSON.parse(localStorage.getItem('team-harness.demo.v1'));state.schema=4;state.tasks.push({id:'obsolete-demo'});localStorage.setItem('team-harness.demo.v1',JSON.stringify(state));localStorage.setItem('team-harness.expense-demo.v1','old');localStorage.setItem('team-harness.focus-lists.v1','old');localStorage.setItem('th-unrelated-test','keep')})()""")
        command('reload')
        wait(STORE+".schema===5 && !"+STORE+".tasks.some(task=>task.id==='obsolete-demo')")
        assert evaluate("localStorage.getItem('team-harness.expense-demo.v1')==='{}' && localStorage.getItem('team-harness.focus-lists.v1')==='{}' && localStorage.getItem('th-unrelated-test')==='keep'")
        if phone: mobile('tasks')
        else: desktop('tasks')
        wait("document.querySelectorAll('[data-conversation-id]').length===1")
        assert evaluate(STORE+".schema===5 && "+STORE+".tasks.length===5 && "+STORE+".conversations.length===1")
        assert evaluate("document.querySelector('[data-conversation-id=example-manus-long-expense]')?.textContent.includes('报销')")
        assert evaluate("!document.querySelector('[data-testid=reference-rebuild], [data-testid=expense-replay]')")
        command('click','[data-conversation-id='+root+']')
        wait("document.querySelectorAll('[data-turn-id][data-state]:not([data-state=message])').length===5")
        assert evaluate("!!document.querySelector('[data-turn-id=example-manus-long-expense-5]')")
        assert evaluate(STORE+".artifacts.filter(a=>a.development?.expenseRelease).length===3")
        no_overflow();screenshot('single-expense-reference/'+client+'-conversation.png')
        command('reload')
        wait("!!document.querySelector('[data-turn-id=example-manus-long-expense-5]')")
        assert evaluate(STORE+".tasks.length===5 && "+STORE+".conversations.length===1")
        check(client+' single recorded expense reference: task navigation, five turns, three deliverables and refresh')
