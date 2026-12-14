// The site's own parts: an element with a class from site.css. The library styles itself with static CSS; so does
// its documentation site.
import { type ComponentProps, createElement, type JSX } from 'react'

export function el<K extends keyof JSX.IntrinsicElements>(tag: K, base: string) {
  return function Part({ className, ...props }: ComponentProps<K>) {
    return createElement(tag, { ...props, className: className ? `${base} ${className}` : base })
  }
}
