import type {ShowcaseExample} from '../showcase-types'
import {customerEmailReference,expenseReference,launchSettlementReference,quarterReviewReference,teamReviewReference,travelWeekReference} from '../showcase-catalog'
import {recordedExpenseConversation} from '../mock/recorded-expense-conversation'
import {customerEmailConversation} from './customer-email'
import {launchSettlementConversation} from './launch-settlement'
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
 [expenseReference.key]:recordedExpenseConversation,
}
