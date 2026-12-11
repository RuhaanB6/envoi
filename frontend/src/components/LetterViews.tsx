import { Link } from 'react-router-dom'
import type { Letter } from '../api'
import { Back, Empty, Icon, LetterBadge, letterText, primary, quiet, sectionTitle, sheet, title } from './Design'
import { dateLabel, letterDateText, modeLabel, otherId, otherName } from '../letters'

export function LetterActions({ letter, review, remove }: { letter: Letter; review: (letter: Letter) => void; remove: (letter: Letter) => void }) {
  if (!letter.can_edit) return null
  return <div className="flex flex-wrap items-center gap-x-5">
    <Link to={`/drafts/${letter.id}`} className={quiet} aria-label={`Edit ${letter.subject}`}>Edit draft</Link>
    <button className={quiet} aria-label={`Send ${letter.subject}`} onClick={() => review(letter)}>Review letter</button>
    <button className={quiet} aria-label={`Delete ${letter.subject}`} onClick={() => remove(letter)}>Delete draft</button>
  </div>
}

export function Drafts({ letters, review, remove }: { letters: Letter[]; review: (letter: Letter) => void; remove: (letter: Letter) => void }) {
  return <>
    <h1 className={title}>Your drafts</h1>
    <p className="mb-8 mt-1 text-muted">Letters you can keep writing, send, or delete.</p>
    {letters.length ? <ul className="divide-y divide-rule border-y border-rule">
      {letters.map((letter) => <li key={letter.id} className="flex flex-wrap items-center justify-between gap-3 py-5">
        <div className="min-w-0"><h2 className={sectionTitle}><Link to={`/drafts/${letter.id}`} className="inline-flex min-h-11 items-center hover:underline">{letter.subject}</Link></h2>
          <p className="text-base text-muted">To {letter.recipient_name} · {modeLabel(letter.mode)} · {letter.word_count} words</p></div>
        <LetterActions letter={letter} review={review} remove={remove} />
      </li>)}
    </ul> : <Empty heading="No drafts yet"><Link to="/write" className={primary}>Write a letter</Link></Empty>}
  </>
}

export function Reader({ letter, fromReport, review, remove }: { letter: Letter; fromReport: boolean; review: (letter: Letter) => void; remove: (letter: Letter) => void }) {
  return <>
    <Back to={fromReport ? '/report' : `/correspondences/${otherId(letter)}`}>{fromReport ? 'Mailbox report' : `Letters with ${otherName(letter)}`}</Back>
    <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0"><h1 className={title}>{letter.subject}</h1><p className="mt-1 text-muted">{letter.is_sent ? `To ${letter.recipient_name}` : `From ${letter.sender_name}`} · {modeLabel(letter.mode)}</p></div>
      <LetterBadge letter={letter} />
    </div>
    <article className={`${sheet} max-w-[810px] px-[22px] py-7 desk:px-12 desk:py-10`}>
      <p className="mb-5 text-base text-muted">{letterDateText(letter)} · {letter.word_count} words</p>
      <p className={`${letterText} max-w-[65ch] whitespace-pre-wrap`}>{letter.body}</p>
    </article>
    <div className="mt-5">
      {letter.can_edit && <LetterActions letter={letter} review={review} remove={remove} />}
      {letter.status === 'in_transit' && <Link className={quiet} to={`/letters/${letter.id}/journey`}>View journey</Link>}
      {!letter.is_sent && <Link className={primary} to={`/write?to=${letter.sender_id}`}><Icon name="pen-nib" className="size-5 invert" />Write back</Link>}
    </div>
  </>
}

export function Journey({ letter }: { letter: Letter }) {
  const delivered = letter.status === 'delivered'
  return <>
    <Back to={`/correspondences/${otherId(letter)}`}>Letters with {otherName(letter)}</Back>
    <h1 className={title}>{delivered ? 'Your letter has arrived.' : 'A letter is on its way.'}</h1>
    <p className="mb-8 mt-2 text-muted">To {letter.recipient_name} · {letter.subject}</p>
    <div className="grid gap-8 desk:grid-cols-[minmax(0,1fr)_minmax(185px,28%)] desk:gap-12">
      <section className={`${sheet} p-[22px] desk:p-10`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><h2 className={sectionTitle}>{delivered ? 'Delivered' : 'Expected arrival'}</h2><p className="mt-1 text-muted">{dateLabel(delivered ? letter.delivered_at : letter.deliver_at)}</p></div>
          <LetterBadge letter={letter} />
        </div>
        <div className="my-8 flex items-center gap-3 desk:gap-5" aria-hidden="true">
          <span>You</span>
          <div className="relative h-px flex-1 bg-rule">
            <div className={`absolute inset-y-0 left-0 bg-plum ${delivered ? 'w-full' : 'w-1/2'}`} />
            <span className={`absolute top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full ${delivered ? 'right-0 bg-sage' : 'left-1/2 -translate-x-1/2 bg-blush'}`}><Icon name={delivered ? 'check' : 'envelope-simple'} /></span>
          </div>
          <span className="max-w-[38%] wrap-anywhere">{letter.recipient_name}</span>
        </div>
        <dl className="grid gap-4 border-t border-rule pt-5 desk:grid-cols-2">
          <div><dt className="font-bold">Sent</dt><dd className="text-base text-muted">{dateLabel(letter.send_at)}</dd></div>
          <div><dt className="font-bold">Delivered</dt><dd className="text-base text-muted">{delivered ? dateLabel(letter.delivered_at) : 'Not yet delivered'}</dd></div>
        </dl>
        <p className="mt-5 text-base text-muted">The line shows delivery status. It does not show a live location.</p>
      </section>
      <aside className="border-t border-rule pt-5 desk:border-t-0 desk:border-l desk:pt-0 desk:pl-7">
        <h2 className={sectionTitle}>Your sent letter</h2>
        <p className="mt-2 text-muted">You can read your copy while it travels and after it arrives.</p>
        <Link className={`${quiet} mt-2`} to={`/letters/${letter.id}`}>Open sent letter</Link>
      </aside>
    </div>
  </>
}
