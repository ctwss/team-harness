import { useState, type Ref } from 'react'
import { Button, Menu } from '@deepseek-ai/dsh-client-ui-primitives'
import { Icon } from './Icon'
import type { IconName } from '../../../../packages/demo/icons'
import css from './Workspace.module.css'
export interface Choice {
  id: string
  label: string
  disabled?: boolean
}
export function Select({
  label,
  value,
  options,
  onChange,
  disabled = false,
  icon,
  iconOnly = false,
  quiet = false,
  placeholder,
  triggerRef,
  className,
}: {
  label: string
  value: string
  options: Choice[]
  onChange: (id: string) => void
  disabled?: boolean
  icon?: IconName
  iconOnly?: boolean
  quiet?: boolean
  placeholder?: string
  triggerRef?: Ref<HTMLButtonElement>
  className?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <Menu
      open={open && !disabled}
      onClose={() => setOpen(false)}
      portal
      side="top"
      dense
      autoFocus
      selectedId={value}
      items={options}
      listClassName={css.selectMenu}
      onSelect={(id) => {
        onChange(id)
        setOpen(false)
      }}
      anchor={
        <Button
          ref={triggerRef}
          className={[
            css.selectTrigger,
            quiet ? css.quietSelect : '',
            iconOnly ? css.roundSelect : '',
            className ?? '',
          ].join(' ')}
          disabled={disabled}
          aria-label={label}
          title={
            iconOnly
              ? (options.find((o) => o.id === value)?.label ?? label)
              : label
          }
          aria-haspopup="menu"
          aria-expanded={open && !disabled}
          onClick={() => setOpen((v) => !v)}
        >
          {icon && <Icon name={icon} size={16} />}
          <span className={iconOnly ? css.visuallyHidden : undefined}>
            {placeholder ?? options.find((o) => o.id === value)?.label ?? label}
          </span>
          {!iconOnly && <Icon name="down" size={12} />}
        </Button>
      }
    />
  )
}
