import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Back, Badge, Empty, Icon, LetterBadge, field, primary, quiet, sectionTitle, sheet, title } from './Design'
import { dayLabel, letterDateText, letterTime, modeLabel } from '../letters'
import type { Person } from '../letters'

export function CorrespondenceList({ people }: { people: Person[] }) {
  const [query, setQuery] = useState('')
  const [transitOnly, setTransitOnly] = useState(false)
  const inTransit = (person: Person) => person.letters.some((letter) => letter.status === 'in_transit')
  const transitCount = people.filter(inTransit).length
  const visible = people.filter((person) => (!transitOnly || inTransit(person)) && person.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
  return <>
    <h1 className={title}>Your correspondences</h1>
    <p className="mt-1 text-muted">A little space for the people you write to.</p>
    {people.length ? <>
      <div className="mb-6 mt-8 flex flex-col gap-4 desk:flex-row-reverse desk:justify-between">
        <label className="relative block desk:w-64">
          <span className="sr-only">Find a correspondent</span>
          <Icon name="magnifying-glass" className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2" />
          <input className={`${field} pl-10`} type="search" placeholder="Find a correspondent" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <div role="group" aria-label="Filter correspondences" className="flex flex-wrap gap-2">
          <button className={transitOnly ? quiet + ' px-3' : primary} aria-pressed={!transitOnly} onClick={() => setTransitOnly(false)}>All <span>{people.length}</span></button>
          <button className={transitOnly ? primary : quiet + ' px-3'} aria-pressed={transitOnly} onClick={() => setTransitOnly(true)}>In transit <span>{transitCount}</span></button>
        </div>
      </div>
      {visible.length ? <ul className="divide-y divide-rule border-y border-rule">
        {visible.map((person) => <CorrespondenceRow key={person.id} person={person} />)}
      </ul> : <Empty heading="No correspondences match"><button className={quiet} onClick={() => { setQuery(''); setTransitOnly(false) }}>Clear search and filters</button></Empty>}
    </> : <div className="mt-8"><Empty heading="Who would you like to write to?"><Link className={primary} to="/write">Write a letter</Link></Empty></div>}
  </>
}

function CorrespondenceRow({ person }: { person: Person }) {
  const active = person.letters.find((letter) => letter.status === 'in_transit') ?? person.letters[0]
  const relationship = `/correspondences/${person.id}`
  return <li className="grid grid-cols-[44px_minmax(0,1fr)] items-start gap-x-4 gap-y-2.5 py-6 desk:grid-cols-[62px_minmax(0,1fr)_minmax(130px,230px)_auto] desk:items-center desk:gap-x-6 desk:py-7">
    <span aria-hidden="true" className="flex h-[54px] items-center justify-center rounded-t-full rounded-b-[4px] bg-blush font-letter text-2xl text-plum desk:h-[70px] desk:text-3xl">{Array.from(person.name)[0]?.toLocaleUpperCase()}</span>
    <div className="min-w-0">
      <h2 className="font-letter text-[25px] font-medium leading-[1.3] wrap-anywhere desk:text-3xl"><Link to={relationship} className="inline-flex min-h-11 items-center hover:underline">Letters with {person.name}</Link></h2>
      <p className="text-base text-muted">{person.penpal ? 'Pen pal' : 'Direct correspondence'}</p>
    </div>
    <div className="col-start-2 desk:col-auto">
      {active ? <><LetterBadge letter={active} /><p className="mt-1 text-base text-muted">{dayLabel(letterTime(active))}</p></> : <Badge icon="envelope-simple">No letters yet</Badge>}
    </div>
    <div className="col-start-2 desk:col-auto">
      {active?.status === 'in_transit' ? <Link to={`/letters/${active.id}/journey`} className={quiet}>View journey</Link> :
        <Link to={relationship} className={quiet} aria-label={`Open correspondence with ${person.name}`}>Open correspondence</Link>}
    </div>
  </li>
}

export function Timeline({ person }: { person: Person }) {
  return <>
    <Back to="/correspondences">Correspondences</Back>
    <div className="mb-8 flex flex-wrap items-center justify-between gap-5">
      <div className="min-w-0"><h1 className={title}>Letters with {person.name}</h1><p className="mt-1 text-muted">{person.penpal ? 'Pen pal' : 'Direct correspondence'}</p></div>
      <Link className={primary} to={`/write?to=${person.id}`}><Icon name="pen-nib" className="size-5 invert" />Write a letter</Link>
    </div>
    <div className="grid min-w-0 gap-8 desk:grid-cols-[minmax(0,1fr)_minmax(185px,28%)] desk:gap-12">
      {person.letters.length ? <ol className="space-y-6">
        {person.letters.map((letter) => <li key={letter.id} className="relative ml-3 border-l border-rule pl-5 last:border-transparent desk:pl-7">
          <span aria-hidden="true" className="absolute -left-[7px] top-7 size-[13px] rounded-full bg-plum ring-4 ring-paper" />
          <article className={`${sheet} p-5 desk:p-6`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-base text-muted">{dayLabel(letterTime(letter))} · {letter.status === 'draft' ? 'Your draft' : letter.is_sent ? 'You sent' : `From ${person.name}`}</p>
              <LetterBadge letter={letter} />
            </div>
            <h2 className={`${sectionTitle} mt-3`}>{letter.subject}</h2>
            {!letter.is_sent && <p className="mt-2 line-clamp-2 whitespace-pre-line wrap-anywhere text-muted">{letter.body}</p>}
            <p className="mt-2 text-base text-muted">{modeLabel(letter.mode)} · {letter.word_count} words</p>
            <div className="mt-2 flex flex-wrap gap-x-5">
              {letter.can_edit ? <Link className={quiet} to={`/drafts/${letter.id}`}>Continue writing</Link> :
                <Link className={quiet} to={`/letters/${letter.id}`}>{letter.is_sent ? 'Open sent letter' : 'Read letter'}</Link>}
              {letter.status === 'in_transit' && <Link className={quiet} to={`/letters/${letter.id}/journey`}>View journey</Link>}
            </div>
          </article>
        </li>)}
      </ol> : <Empty heading="No letters between you yet">Start with a few words to {person.name}.</Empty>}
      <aside className="border-t border-rule pt-5 desk:border-t-0 desk:border-l desk:pt-0 desk:pl-7">
        <h2 className={sectionTitle}>Letter history</h2>
        <p className="mt-2 text-muted">{person.letters.filter((letter) => letter.status === 'delivered').length} delivered · {person.letters.filter((letter) => letter.status === 'draft').length} drafts</p>
        {person.letters[0] && <p className="mt-3 text-base text-muted">{letterDateText(person.letters[0])}</p>}
      </aside>
    </div>
  </>
}
