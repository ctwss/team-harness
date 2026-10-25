import {useMotionPreference} from './useMotionPreference'
import {useLayoutEffect,useRef,type ComponentProps} from 'react'
import {createPortal} from 'react-dom'
import {AnimatePresence,motion,useIsPresent} from 'motion/react'
import type {Modal as HarnessModal} from '@deepseek-ai/dsh-client-ui-primitives/src/Modal.tsx'
import {useModalLayer,isBehindModal} from '@deepseek-ai/dsh-client-ui-primitives/src/useModalLayer.ts'
import {IconCloseOutlineRegular} from '@deepseek-ai/dsh-client-ui-primitives/src/icons/index.tsx'
import {motionTiming,processEase,seconds} from '../../../../packages/demo/visual/motion'
import css from './Overlay.module.css'

type Props=ComponentProps<typeof HarnessModal>&{backdrop?:'dim'|'transparent'}

/** Logical closure releases keyboard ownership immediately; presence owns visual exit. */
export function Modal({open,...props}:Props){
 return <AnimatePresence>{open&&<ModalLayer key="dialog" {...props}/>}</AnimatePresence>
}

function ModalLayer({onClose,title,closeLabel,description,children,footer,className,contentClassName,onKeyDownCapture,headless=false,backdropBlur=true,backdrop='dim',shortcutModal}:Omit<Props,'open'>){
 const ref=useRef<HTMLDivElement>(null),present=useIsPresent(),reduced=useMotionPreference()
 const previous=useRef<HTMLElement|null>(null)
 useLayoutEffect(()=>{
  if(present){previous.current=document.activeElement instanceof HTMLElement?document.activeElement:null;return}
  // React restores the previous selection after effect cleanup. A retained
  // exit therefore completes DSH's focus return in the post-commit phase.
  const target=previous.current,active=document.activeElement
  if(target?.isConnected&&!isBehindModal(target)&&(active===document.body||ref.current?.contains(active)))target.focus({preventScroll:true})
 },[present])
 // Reopening an exiting node must make it focusable before DSH's entry focus.
 useLayoutEffect(()=>{ref.current?.toggleAttribute('inert',!present)},[present])
 useModalLayer(ref,present,onClose)
 const transition={duration:reduced?0:seconds(motionTiming.dialog),ease:processEase}
 return createPortal(<motion.div role="presentation" className={css.modalRoot} data-overlay-state={present?'open':'exiting'} aria-hidden={!present||undefined} onKeyDownCapture={present?onKeyDownCapture:undefined} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={transition}>
  <div className={css.mask} style={{backdropFilter:backdropBlur?undefined:'none',background:backdrop==='transparent'?'transparent':undefined}} aria-hidden="true" onClick={present?onClose:undefined}/>
  <motion.div ref={ref} tabIndex={-1} role={present?'dialog':undefined} aria-modal={present?'true':undefined} aria-label={title} data-shortcut-modal={shortcutModal} className={[css.dialog,className].filter(Boolean).join(' ')} initial={reduced?false:{scale:.98,y:4}} animate={{scale:1,y:0}} exit={reduced?{}:{scale:.98,y:4}} transition={transition}>
   {headless?children:<>
    <div className={[css.content,contentClassName].filter(Boolean).join(' ')}><header className={css.header}><h2>{title}</h2><button type="button" className={css.close} aria-label={closeLabel} onClick={onClose}><IconCloseOutlineRegular size={16}/></button></header>{description&&<p className={css.description}>{description}</p>}<div className={css.body}>{children}</div></div>
    {footer&&<footer className={css.footer}>{footer}</footer>}
   </>}
  </motion.div>
 </motion.div>,document.body)
}
