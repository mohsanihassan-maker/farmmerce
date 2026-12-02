import type { SVGProps } from 'react';

/** A rounded kernel and its inner crease, rather than a literal leaf. */
export default function SeedMark(props: SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 64 80" fill="none" aria-hidden="true" {...props}><path d="M44 10C60 19 60 42 48 59C36 76 15 73 7 58C-1 42 11 22 26 13C32 9 39 7 44 10Z" stroke="currentColor" strokeWidth="2"/><path d="M17 60C30 53 41 36 42 22" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>;
}
