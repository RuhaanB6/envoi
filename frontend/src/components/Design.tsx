import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Letter } from '../api'

const icons = ['pen-nib', 'envelope-simple', 'paper-plane-tilt', 'arrow-left', 'magnifying-glass', 'check', 'clock', 'book-open', 'warning-circle'] as const
export function Icon({ name, className = 'size-5' }: { name: typeof icons[number]; className?: string }) {
  return <img src={`/envoi/icons/${name}.svg`} alt="" aria-hidden="true" className={`shrink-0 ${className}`} />
}

const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-[5px] px-4 text-base font-bold leading-[1.3] desk:text-lg'
export const primary = `${button} min-h-[46px] bg-plum text-sheet hover:bg-plum/90`
export const secondary = `${button} border border-control text-plum hover:bg-blush/40`
export const quiet = 'inline-flex min-h-11 items-center gap-2 text-plum underline decoration-plum/50 underline-offset-4 hover:decoration-plum'
export const field = 'block min-h-11 w-full min-w-0 rounded-[5px] border border-control bg-sheet px-3 py-2 text-base text-ink placeholder:text-muted'
export const title = 'font-display text-[27px] font-normal leading-[1.55] tracking-[-0.035em] wrap-anywhere desk:text-4xl'
export const sectionTitle = 'font-letter text-2xl font-medium leading-[1.35] wrap-anywhere'
export const page = 'mx-auto w-full max-w-[1180px] px-[22px] pb-16 pt-8 desk:px-10 desk:pt-[54px]'
export const sheet = 'min-w-0 rounded-[3px] border border-rule bg-sheet'
export const letterText = 'font-letter text-[19px] leading-[1.75] wrap-anywhere desk:text-xl'

export function Wordmark() {
  return <Link to="/" className="inline-flex min-h-11 shrink-0 items-center gap-2.5 font-display text-[23px] leading-[1.7] tracking-[-1.1px] text-plum desk:text-[26px]">
    <Icon name="pen-nib" className="size-7" /> Envoi
  </Link>
}

export function Back({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} className="mb-5 inline-flex min-h-11 items-center gap-2 text-base text-plum hover:underline"><Icon name="arrow-left" />{children}</Link>
}

export function Badge({ children, tone = 'neutral', icon }: { children: ReactNode; tone?: 'neutral' | 'rose' | 'sage'; icon: typeof icons[number] }) {
  const colors = { neutral: 'bg-paper text-ink', rose: 'bg-blush text-plum', sage: 'bg-sage text-pine' }
  return <span className={`inline-flex w-fit items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-base ${colors[tone]}`}>
    <Icon name={icon} className="size-4" />{children}
  </span>
}

export function LetterBadge({ letter }: { letter: Letter }) {
  if (letter.status === 'draft') return <Badge icon="pen-nib">Draft</Badge>
  if (letter.status === 'in_transit') return <Badge icon="paper-plane-tilt" tone="rose">In transit</Badge>
  if (letter.status === 'delivered') return letter.is_sent
    ? <Badge icon="check" tone="sage">Delivered</Badge>
    : <Badge icon="envelope-simple" tone="sage">Received</Badge>
  return <Badge icon="clock">{letter.status}</Badge>
}

export function Issue({ children, retry }: { children: ReactNode; retry?: () => void }) {
  return <div role="alert" className="my-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-[5px] border-l-4 border-plum bg-blush px-4 py-3 text-base text-plum">
    <Icon name="warning-circle" /><span className="wrap-anywhere">{children}</span>
    {retry && <button className={quiet} onClick={retry}>Retry</button>}
  </div>
}

export function Empty({ heading, children }: { heading: string; children?: ReactNode }) {
  return <section className={`${sheet} grid justify-items-center gap-3 px-5 py-12 text-center`}>
    <Icon name="envelope-simple" className="size-7" /><h2 className={sectionTitle}>{heading}</h2>{children}
  </section>
}

export function Confirm({ heading, children, pending, error, cancel, confirm, action, waiting }: {
  heading: string; children: ReactNode; pending: boolean; error?: string; cancel: () => void
  confirm: () => void; action: string; waiting: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const headingId = useId()
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return <dialog ref={ref} aria-labelledby={headingId} onCancel={(event) => {
    event.preventDefault()
    if (!pending) cancel()
  }} className={`${sheet} fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[520px] overflow-auto p-6 text-ink backdrop:bg-ink/45 desk:p-9`}>
    <h2 id={headingId} className={sectionTitle}>{heading}</h2>
    <div className="mt-3 space-y-3 text-muted">{children}</div>
    {error && <Issue>{error}</Issue>}
    <div className="mt-6 flex flex-wrap justify-end gap-3">
      <button autoFocus className={secondary} disabled={pending} onClick={cancel}>Keep draft</button>
      <button className={primary} disabled={pending} onClick={confirm}>{pending ? waiting : action}</button>
    </div>
  </dialog>
}
