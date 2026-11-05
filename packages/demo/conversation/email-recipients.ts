/**
 * Recipient text <-> chip helpers for the local Gmail / Outlook draft card.
 * The event contract keeps `to`/`cc`/`bcc` as bounded comma-separated strings;
 * both clients render and edit them through these pure functions.
 */
export const EMAIL_RECIPIENT_SEPARATOR = ', '
export const EMAIL_COMMON_DOMAINS = ['gmail.com', 'outlook.com', 'qq.com', '163.com', 'example.com'] as const
export type EmailRecipientError = 'emailRecipientInvalid' | 'emailRecipientDuplicate'
export interface EmailRecipient { address: string; valid: boolean }

const LOCAL_MAX = 64
const TOTAL_MAX = 254
const ADDRESS_PATTERN = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/

/** Splits the stored string on the separators the composer accepts; blanks are ignored. */
export function parseEmailRecipients(value: string): EmailRecipient[] {
  if (typeof value !== 'string' || !value.trim()) return []
  return value.split(/[,;]/).map(item => item.trim()).filter(Boolean).map(address => ({ address, valid: emailRecipientValid(address) }))
}

export function serializeEmailRecipients(recipients: readonly { address: string }[]): string {
  return recipients.map(item => item.address).join(EMAIL_RECIPIENT_SEPARATOR)
}

export function emailRecipientValid(address: string): boolean {
  const value = typeof address === 'string' ? address.trim() : ''
  if (!value || value.length > TOTAL_MAX) return false
  const at = value.lastIndexOf('@')
  if (at < 1 || at === value.length - 1 || at > LOCAL_MAX) return false
  const domain = value.slice(at + 1)
  if (!domain.includes('.') || domain.length > TOTAL_MAX - at - 1) return false
  return ADDRESS_PATTERN.test(value)
}

export function emailRecipientAddresses(value: string): string[] {
  return parseEmailRecipients(value).map(item => item.address)
}

/**
 * Commits the typed text as one or more chips. The whole input is rejected
 * atomically so a partially valid paste never splits into a silent half-add.
 */
export function addEmailRecipients(value: string, raw: string): { value: string; added: string[]; error?: EmailRecipientError } {
  const current = parseEmailRecipients(value)
  const tokens = (typeof raw === 'string' ? raw : '').split(/[,;]/).map(item => item.trim()).filter(Boolean)
  if (!tokens.length) return { value, added: [] }
  if (tokens.some(token => !emailRecipientValid(token))) return { value, added: [], error: 'emailRecipientInvalid' }
  const seen = new Set(current.map(item => item.address.toLowerCase()))
  for (const token of tokens) {
    const key = token.toLowerCase()
    if (seen.has(key)) return { value, added: [], error: 'emailRecipientDuplicate' }
    seen.add(key)
  }
  return { value: serializeEmailRecipients([...current, ...tokens.map(address => ({ address }))]), added: tokens }
}

export function removeEmailRecipient(value: string, index: number): string {
  const current = parseEmailRecipients(value)
  if (!Number.isInteger(index) || index < 0 || index >= current.length) return value
  return serializeEmailRecipients(current.filter((_, position) => position !== index))
}

/** Common-domain completion for the still-typed token; already-added addresses are hidden. */
export function emailRecipientSuggestions(value: string, query: string): string[] {
  const token = (typeof query === 'string' ? query : '').trim()
  if (!token || /[,;]/.test(token)) return []
  const existing = new Set(emailRecipientAddresses(value).map(item => item.toLowerCase()))
  const at = token.lastIndexOf('@')
  const local = at < 0 ? token : token.slice(0, at)
  const domain = at < 0 ? '' : token.slice(at + 1)
  if (!local || /[<>\s]/.test(local)) return []
  return EMAIL_COMMON_DOMAINS
    .filter(item => item.startsWith(domain.toLowerCase()))
    .map(item => local + '@' + item)
    .filter(address => address.toLowerCase() !== token.toLowerCase() && !existing.has(address.toLowerCase()))
    .slice(0, 5)
}
