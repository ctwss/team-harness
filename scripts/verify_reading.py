"""Reader hierarchy and bounded chapter navigation through compiled product controls."""
def verify_reading(command,evaluate,wait,desktop,mobile,screenshot,no_overflow,check):
    def click(name):command('find','role','button','click','--name',name,'--exact')
    for phone in [False,True]:
        client='mobile' if phone else 'desktop'
        desktop('settings');click('浅色')
        command('set','viewport',*(['390','844'] if phone else ['1440','900']))
        mobile('task','?id=example-project-32') if phone else desktop('task/example-project-32')
        wait("document.querySelectorAll('[data-turn-id]').length===32")
        command('fill','textarea','阅读时保留的追问草稿')
        command('focus','[data-preview-open=artifact-example-project-29]');command('press','Enter')
        wait("!!document.querySelector('[data-testid=document-preview] h1')")
        assert evaluate("!document.querySelector('[data-testid=artifact-sources]').open"),'sources start collapsed'
        assert evaluate("document.querySelectorAll('[data-artifact-source]').length===5"),'all fixed sources remain available'
        assert evaluate("document.querySelector('[data-testid=artifact-sources]').getBoundingClientRect().height<=52"),'sources must not consume the first screen'
        assert evaluate("document.querySelector('[data-testid=document-preview] h1').getBoundingClientRect().top<300"),'document title appears in the first screen'
        assert evaluate("(()=>{const h=document.querySelector('[data-testid=document-preview] h1'),s=getComputedStyle(h);return parseFloat(s.fontSize)>=20&&Number(s.fontWeight)>=600})()"),'heading typography must not fall back to body defaults'
        assert evaluate("!Array.from(document.querySelectorAll('[data-document-start] :is(button,[role=button])')).some(e=>e.getClientRects().length)"),'paragraph actions are contextual'
        no_overflow();screenshot('reading-refinement/'+client+'-document.png')
        command('focus','[data-testid=document-preview] section:first-of-type')
        wait("!!document.querySelector('[data-testid=document-preview] section:first-of-type :is(button,[role=button])')?.getClientRects().length")
        command('focus','[data-testid=document-preview] section:first-of-type :is(button,[role=button]):first-of-type');command('press','Enter')
        wait("!!document.querySelector(':is([data-testid=task-composer],.task-composer) [data-testid=context-references]')")
        assert evaluate("document.querySelector('textarea').value==='阅读时保留的追问草稿'")
        if phone:
            command('focus','[data-preview-open=artifact-example-project-29]');command('press','Enter')
            wait("!!document.querySelector('[data-testid=document-preview]')")
        command('click','[data-testid=artifact-sources]>summary')
        wait("document.querySelector('[data-testid=artifact-sources]').open")
        fixed=evaluate("document.querySelector('[data-artifact-source]').dataset.artifactSource")
        command('click','[data-artifact-source="'+fixed+'"]')
        wait("!!document.querySelector('[data-resource-scroll^=\""+fixed+"\"]')")
        click('返回上个内容')
        wait("!!document.querySelector('[data-resource-scroll^=artifact-example-project-29]')")
        assert evaluate("!document.querySelector('[data-testid=artifact-sources]').open"),'returning does not force sources open'
        command('click','.mobile-preview .preview-head [aria-label=关闭]' if phone else 'aside[data-open=true] header [aria-label=关闭]')
        command('set','viewport',*(['390','568'] if phone else ['1024','600']))
        command('focus','[data-testid=project-outline]>summary');command('press','Enter')
        wait("document.querySelector('[data-testid=project-outline]').open")
        assert evaluate("(()=>{const m=document.querySelector('[data-testid=project-outline]'),r=m.querySelector('nav').getBoundingClientRect(),input=document.querySelector(':is([data-testid=task-composer],.task-composer)').getBoundingClientRect();return r.bottom<=input.top+1&&r.bottom<=innerHeight&&r.height>40})()"),'directory fits above the composer in a short viewport'
        assert evaluate("(()=>{const n=document.querySelector('[data-testid=project-outline] nav'),a=n.querySelector('[aria-current]');if(!a)return false;const r=n.getBoundingClientRect(),b=a.getBoundingClientRect();return b.top>=r.top-1&&b.bottom<=r.bottom+1})()"),'opening the directory reveals the current item without scrolling the transcript'
        no_overflow();screenshot('reading-refinement/'+client+'-directory.png')
        command('press','Escape')
        assert evaluate("!document.querySelector('[data-testid=project-outline]').open&&document.activeElement===document.querySelector('[data-testid=project-outline]>summary')")
        command('press','Enter');wait("document.querySelector('[data-testid=project-outline]').open")
        command('click','textarea')
        assert evaluate("!document.querySelector('[data-testid=project-outline]').open"),'outside interaction dismisses the directory'
        assert evaluate("document.querySelector('textarea').value==='阅读时保留的追问草稿'")
        if not phone:
            command('focus','[data-preview-open=artifact-example-project-29]');command('press','Enter')
            wait("!!document.querySelector('aside[data-open=true]')")
            command('focus','[data-testid=project-outline]>summary');command('press','Enter');command('press','Escape')
            assert evaluate("!!document.querySelector('aside[data-open=true]')&&!document.querySelector('[data-testid=project-outline]').open"),'Escape closes only the directory, keeping the result open'
        desktop('settings');click('深色')
        command('set','viewport',*(['390','844'] if phone else ['1440','900']))
        mobile('task','?id=example-project-32') if phone else desktop('task/example-project-32')
        command('focus','[data-preview-open=artifact-example-project-29]');command('press','Enter')
        wait("!!document.querySelector('[data-testid=document-preview] h1')")
        no_overflow();screenshot('reading-refinement/'+client+'-document-dark.png')
        check(client+' reader: visible heading hierarchy, compact fixed sources, contextual paragraph actions, draft-safe quote/source/back and bounded current chapter navigation')
