import {useEffect,useRef} from 'react'
import {attachMeetingWaveform} from '../../../../../packages/demo/browser/meeting-waveform'
import {text as t} from '../../../../../packages/demo/i18n'

const emptyHeights:number[]=[]
export function MeetingWaveform({heights=emptyHeights}:{heights?:number[]}){
 const canvas=useRef<HTMLCanvasElement>(null),drawing=useRef<ReturnType<typeof attachMeetingWaveform>>()
 useEffect(()=>{if(!canvas.current)return;const value=attachMeetingWaveform(canvas.current);drawing.current=value;return()=>{drawing.current=undefined;value.dispose()}},[])
 useEffect(()=>drawing.current?.update(heights),[heights])
 return <canvas ref={canvas} className="th-meeting-waveform" data-meeting-waveform data-samples={heights.length} role="img" aria-label={t(heights.length?'meetingWaveformRecorded':'meetingWaveformEmpty')}/>
}
