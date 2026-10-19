"""Shared low-level actions for the browser acceptance suites."""
STORE = "JSON.parse(localStorage.getItem('team-harness.demo.v1'))"

def role_clicker(command):
    def click(name):
        command('find', 'role', 'button', 'click', '--name', name, '--exact')
    return click

def reset_desktop(desktop, click, wait):
    desktop('settings')
    click('重置演示数据')
    click('确认')
    wait("location.hash==='#/overview' && !document.querySelector('[role=dialog]')")

def reset_mobile(mobile, click, wait):
    mobile('settings')
    click('重置演示数据')
    click('确认')
    wait("!document.querySelector('.confirm-mask.is-open')")

def reset_both(desktop, mobile, click, wait):
    reset_mobile(mobile, click, wait)
    reset_desktop(desktop, click, wait)
