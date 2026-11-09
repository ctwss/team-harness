/**
 * Vue types `DetailsHTMLAttributes.onToggle` as an `Event` value instead of a listener, so a
 * template `@toggle="handler"` cannot type-check. Bind the native event directly and keep the
 * open-state semantics of `<details>` intact.
 */
export function bindDetailsToggle(node: HTMLDetailsElement, onChange: (open: boolean) => void): () => void {
 const listener = (): void => { onChange(node.open) }
 node.addEventListener('toggle', listener)
 return () => { node.removeEventListener('toggle', listener) }
}
