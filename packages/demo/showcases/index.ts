import type {ShowcaseExample} from '../showcase-types'
import {collaborationAuthReference,customerEmailReference,expenseReference,launchSettlementReference,parallelResearchReference,quarterReviewReference,teamReviewReference,travelWeekReference} from '../showcase-catalog'
import {recordedExpenseConversation} from '../mock/recorded-expense-conversation'
import {collaborationAuthConversation} from './collaboration-auth'
import {customerEmailConversation} from './customer-email'
import {launchSettlementConversation} from './launch-settlement'
import {parallelResearchConversation} from './parallel-research'
import {quarterReviewConversation} from './quarter-review'
import {teamReviewConversation} from './team-review'
import {travelWeekConversation} from './travel-week'

/** Bodies are keyed by catalog keys so seeding cannot drift from the discovery metadata. */
export const showcaseBodies:Record<string,ShowcaseExample>={
 [travelWeekReference.key]:travelWeekConversation,
 [customerEmailReference.key]:customerEmailConversation,
 [quarterReviewReference.key]:quarterReviewConversation,
 [teamReviewReference.key]:teamReviewConversation,
 [launchSettlementReference.key]:launchSettlementConversation,
 [collaborationAuthReference.key]:collaborationAuthConversation,
 [parallelResearchReference.key]:parallelResearchConversation,
 [expenseReference.key]:recordedExpenseConversation,
}
