import {useSyncExternalStore} from 'react'
import {createQuestionDrafts} from '../../../../../packages/demo/browser/question-drafts'
import type {TaskQuestion} from '../../../../../packages/demo/conversation/question'
export const questionDrafts=createQuestionDrafts(()=>localStorage,'team-harness.questions.desktop.v1')
export function useQuestionDraft(question?:TaskQuestion){return useSyncExternalStore(questionDrafts.subscribe,()=>questionDrafts.get(question))}
