import type { ComponentProps } from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
const styles = cva('btn', {
  variants: { variant: { default: 'primary', outline: 'secondary', ghost: 'ghost' }, size: { default: '', icon: 'icon-btn' } },
  defaultVariants: { variant: 'default', size: 'default' },
})
export function Button({
  asChild = false,
  variant,
  size,
  className,
  ...props
}: ComponentProps<'button'> & VariantProps<typeof styles> & { asChild?: boolean }) {
  const Component = asChild ? Slot : 'button'
  return <Component className={twMerge(clsx(styles({ variant, size }), className))} {...props} />
}
