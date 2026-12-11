import { Link } from 'react-router-dom'
import { emptyFilters } from '../api'
import type { Filters, Letter, Options, Report } from '../api'
import { Empty, LetterBadge, field, quiet, sectionTitle, sheet, title } from './Design'
import { letterDateText, modeLabel, otherName } from '../letters'
import { LetterActions } from './LetterViews'

const statusLabel = (status: string) => status === 'in_transit' ? 'In transit' : status.charAt(0).toUpperCase() + status.slice(1)

export function MailboxReport({ data, options, filters, setFilters, fetching, review, remove }: {
  data?: Report; options: Options; filters: Filters; setFilters: (filters: Filters) => void
  fetching: boolean; review: (letter: Letter) => void; remove: (letter: Letter) => void
}) {
  const change = (key: keyof Filters, value: string) => setFilters({ ...filters, [key]: value })
  const letters = data?.letters ?? []
  const sections = [
    { name: 'In transit', letters: letters.filter((letter) => letter.is_sent && letter.status === 'in_transit') },
    { name: 'Received', letters: letters.filter((letter) => !letter.is_sent && letter.status === 'delivered') },
    { name: 'Sent', letters: letters.filter((letter) => letter.is_sent && letter.status === 'delivered') },
    { name: 'Drafts', letters: letters.filter((letter) => letter.is_sent && letter.status === 'draft') },
  ]
  const metrics = [
    ['Matching letters', data?.matching_count], ['Average word count', data?.average_word_count],
    ['Outgoing', data?.sent_count], ['Received', data?.received_count],
  ] as const
  return <>
    <h1 className={title}>Mailbox report</h1>
    <section aria-label="Report filters" className={`${sheet} mt-7 p-5 desk:p-6`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className={sectionTitle}>Filter letters</h2>
        <button className={quiet} disabled={!Object.values(filters).some(Boolean)} onClick={() => setFilters(emptyFilters)}>Clear filters</button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <label><span id="report-correspondent">Correspondent</span><select aria-labelledby="report-correspondent" className={field} value={filters.correspondent_id} onChange={(event) => change('correspondent_id', event.target.value)}>
          <option value="">All correspondents</option>{options.correspondents.map((person) => <option key={person.id} value={person.id}>{person.display_name}</option>)}
        </select></label>
        <label><span id="report-mode">Mode</span><select aria-labelledby="report-mode" className={field} value={filters.mode} onChange={(event) => change('mode', event.target.value)}>
          <option value="">All modes</option>{Array.from(new Set([...options.modes, filters.mode].filter(Boolean))).map((mode) => <option key={mode} value={mode}>{modeLabel(mode)}</option>)}
        </select></label>
        <label><span id="report-status">Status</span><select aria-labelledby="report-status" className={field} value={filters.status} onChange={(event) => change('status', event.target.value)}>
          <option value="">All statuses</option>{Array.from(new Set([...options.statuses, filters.status].filter(Boolean))).map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
        </select></label>
        <label>Created from (UTC)<input className={field} type="date" value={filters.date_from} onChange={(event) => change('date_from', event.target.value)} /></label>
        <label>Created through (UTC)<input className={field} type="date" value={filters.date_to} onChange={(event) => change('date_to', event.target.value)} /></label>
      </div>
      <p className="mt-4 text-base text-muted">Creation dates include both boundaries. Letter timestamps use your local timezone. Outgoing includes drafts. PostgreSQL calculates the word counts.</p>
    </section>
    <dl aria-label="Mailbox totals" aria-busy={fetching} className="mb-8 mt-5 grid grid-cols-2 gap-4 border-y border-rule py-5 desk:grid-cols-4">
      {metrics.map(([name, value]) => <div key={name} className="min-w-0"><dt className="text-base text-muted">{name}</dt><dd className="font-letter text-3xl tabular-nums" data-testid={name.toLowerCase().replaceAll(' ', '-')}>{value ?? "—"}</dd></div>)}
    </dl>
    {data && !letters.length && <Empty heading="No letters match">Try changing or clearing the report filters.</Empty>}
    {sections.filter((section) => section.letters.length).map((section) => <section key={section.name} aria-label={`${section.name} letters`} className="mb-8">
      <h2 className={sectionTitle}>{section.name} <span className="ml-1 font-sans text-base text-muted">{section.letters.length}</span></h2>
      <ul className="mt-2 divide-y divide-rule border-y border-rule">
        {section.letters.map((letter) => <li key={letter.id} className="grid gap-2 py-4 desk:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1fr)] desk:items-center desk:gap-4">
          <div className="min-w-0">
            <Link className={`${quiet} font-bold wrap-anywhere`} to={`/letters/${letter.id}?from=report`}>{letter.subject}</Link>
            <p className="text-base text-muted">{letter.is_sent ? 'To' : 'From'} {otherName(letter)} · #{letter.id}</p>
          </div>
          <p className="text-base text-muted">{letterDateText(letter)}</p>
          <div><LetterBadge letter={letter} /><p className="text-base text-muted">{modeLabel(letter.mode)} · {letter.word_count} words</p></div>
          <LetterActions letter={letter} review={review} remove={remove} />
        </li>)}
      </ul>
    </section>)}
  </>
}
