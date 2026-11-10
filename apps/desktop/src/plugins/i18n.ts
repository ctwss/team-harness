/**
 * Shared copy string row. Every plugin needs the same catalogue, so a single graph row owns
 * it instead of each bundle inlining its own 176 KiB duplicate.
 */
export { text, type Word } from '../../../../packages/demo/i18n'

export function apply(): void {}
