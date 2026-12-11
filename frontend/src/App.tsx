import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, NavLink, useLocation, useMatch, useNavigate, useSearchParams } from 'react-router-dom'
import { api, emptyFilters } from './api'
import type { Filters, Letter, User } from './api'
import { useMailbox } from './hooks/useMailbox'
import { Back, Confirm, Empty, Icon, Issue, Wordmark, field, page, primary, sectionTitle, title } from './components/Design'
import { CorrespondenceList, Timeline } from './components/Correspondence'
import { LetterForm } from './components/LetterForm'
import { Drafts, Journey, Reader } from './components/LetterViews'
import { MailboxReport } from './components/MailboxReport'
import { correspondences } from './letters'

const landingSteps = [
  {
    icon: 'pen-nib',
    heading: 'Write a draft',
    description: 'Pick a recipient, give your letter a subject, and save it until you’re ready to send.',
  },
  {
    icon: 'paper-plane-tilt',
    heading: 'Choose how it travels',
    description: 'A direct letter arrives immediately. A pen-pal letter takes a little time.',
  },
  {
    icon: 'book-open',
    heading: 'Keep the conversation',
    description: 'See the letters you’ve exchanged together and follow letters that are still on their way.',
  },
] as const

function Landing() {
  return <>
    <header className="border-b border-rule">
      <div className="mx-auto flex min-h-[72px] max-w-[1180px] items-center justify-between gap-3 px-[22px] desk:px-10">
        <Wordmark />
        <a href="#how-it-works" className="inline-flex min-h-11 items-center text-base font-bold text-plum hover:underline desk:text-lg">How it works</a>
      </div>
    </header>
    <main id="main-content" tabIndex={-1}>
      <section className="mx-auto grid max-w-[1180px] items-center gap-7 px-[22px] py-8 desk:grid-cols-[1fr_1fr] desk:gap-12 desk:px-10 desk:py-11">
        <div className="min-w-0">
          <h1 className="font-display text-[31px] leading-[1.45] tracking-[-0.035em] desk:text-[clamp(2.125rem,3.4vw,2.875rem)]"><span className="block">A little closer,</span> one letter at a time.</h1>
          <p className="mt-4 max-w-[40ch] text-xl text-muted">Write to a friend, send a letter at your own pace, and keep the conversation in one place.</p>
          <Link className={`${primary} mt-5`} to="/correspondences"><Icon name="envelope-simple" className="size-5 invert" />Open demo mailbox</Link>
        </div>
        <img src="/envoi/fountain-pen.jpg" alt="A black fountain pen resting on a sheet of white paper" fetchPriority="high" className="aspect-[2/1] w-full rounded-[5px] border border-rule object-cover object-[center_30%] desk:aspect-[7/5]" />
      </section>
      <section id="how-it-works" aria-labelledby="how-it-works-title" className="border-y border-rule bg-sheet">
        <div className="mx-auto max-w-[1180px] px-[22px] py-7 desk:px-10 desk:py-8">
          <h2 id="how-it-works-title" className="font-letter text-3xl font-medium leading-[1.3]">How Envoi works</h2>
          <ol className="mt-3 grid divide-y divide-rule desk:mt-5 desk:grid-cols-3 desk:divide-x desk:divide-y-0">
            {landingSteps.map(({ icon, heading, description }) => <li key={heading} className="flex items-start gap-3 py-4 last:pb-0 desk:px-6 desk:py-1 desk:first:pl-0 desk:last:pr-0">
              <span className="grid size-10 shrink-0 place-items-center rounded-[5px] bg-blush"><Icon name={icon} className="size-5" /></span>
              <div><h3 className={sectionTitle}>{heading}</h3><p className="mt-1 max-w-[33ch] text-muted">{description}</p></div>
            </li>)}
          </ol>
        </div>
      </section>
    </main>
    <footer className="mx-auto flex w-full max-w-[1180px] flex-wrap justify-between gap-x-5 gap-y-1 px-[22px] py-4 text-base text-muted desk:px-10">
      <span>Envoi · CS348 demo</span>
      <small className="text-base">Photograph by Elisabeth Ende on Pexels</small>
    </footer>
  </>
}

function Mailbox({ user, users, selectUser }: { user: User; users: User[]; selectUser: (id: number) => void }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [search] = useSearchParams()
  const [filters, setFilters] = useState<Filters>(emptyFilters)
  const [action, setAction] = useState<{ type: 'send' | 'delete'; letter: Letter } | null>(null)
  const [notice, setNotice] = useState('')
  const relationship = useMatch('/correspondences/:id')
  const read = useMatch('/letters/:id')
  const journey = useMatch('/letters/:id/journey')
  const edit = useMatch('/drafts/:id')
  const reporting = pathname === '/report'
  const { report, options, save, send, remove } = useMailbox(user.id, reporting ? filters : emptyFilters)
  const letters = report.data?.letters ?? []
  const drafts = letters.filter((letter) => letter.can_edit)
  const people = options.data ? correspondences(options.data, letters) : []
  const person = people.find((item) => item.id === Number(relationship?.params.id))
  const letter = letters.find((item) => item.id === Number(read?.params.id ?? journey?.params.id ?? edit?.params.id))
  const preselected = options.data?.recipients.find((item) => item.id === Number(search.get('to')))?.id
  const compose = pathname === '/write'
  const backTo = edit ? '/drafts' : preselected && people.some((item) => item.id === preselected) ? `/correspondences/${preselected}` : '/correspondences'
  const mutation = action?.type === 'send' ? send : remove
  const linkStyle = ({ isActive }: { isActive: boolean }) => `inline-flex min-h-11 items-center border-b-2 px-1 text-base font-bold whitespace-nowrap desk:text-lg ${isActive ? 'border-plum text-plum' : 'border-transparent hover:border-control'}`

  function review(item: Letter) {
    send.reset()
    setAction({ type: 'send', letter: item })
  }
  function deleteDraft(item: Letter) {
    remove.reset()
    setAction({ type: 'delete', letter: item })
  }
  function confirmAction() {
    if (!action) return
    const item = action.letter
    if (action.type === 'send') {
      send.mutate(item.id, { onSuccess: () => {
        setAction(null)
        setNotice('Letter sent.')
        navigate(item.mode === 'penpal' ? `/letters/${item.id}/journey` : `/letters/${item.id}`)
      } })
    } else {
      remove.mutate(item.id, { onSuccess: () => {
        setAction(null)
        setNotice('Draft deleted.')
        if (!reporting) navigate('/drafts')
      } })
    }
  }

  const missing = <Empty heading="This page is unavailable"><Link to="/correspondences" className={primary}>Back to correspondences</Link></Empty>
  function content() {
    if (reporting && options.data) return <MailboxReport data={report.isError ? undefined : report.data} options={options.data} filters={filters} setFilters={setFilters} fetching={report.isFetching} review={review} remove={deleteDraft} />
    if (!options.data || !report.data) return null
    if (pathname === '/correspondences') return <CorrespondenceList people={people} />
    if (pathname === '/drafts') return <Drafts letters={drafts} review={review} remove={deleteDraft} />
    if (relationship) return person ? <Timeline person={person} /> : missing
    if (read) return letter ? <Reader letter={letter} fromReport={search.get('from') === 'report'} review={review} remove={deleteDraft} /> : missing
    if (journey) return letter?.is_sent && letter.status !== 'draft' ? <Journey letter={letter} /> : missing
    if (compose || (edit && letter?.can_edit)) return <>
      <Back to={backTo}>{edit ? 'Drafts' : 'Correspondences'}</Back>
      <h1 className={`${title} mb-6`}>{edit ? 'Edit your draft' : 'Write a letter'}</h1>
      <LetterForm key={letter?.id ?? preselected ?? 'new'} letter={edit ? letter : undefined} recipientId={preselected} backTo={backTo}
        options={options.data} pending={save.isPending} error={save.error?.message}
        onSave={async (draft) => { await save.mutateAsync({ draft, id: edit ? letter?.id : undefined }) }}
        onSaved={() => { setNotice('Draft saved.'); navigate('/drafts') }} />
    </>
    return missing
  }

  return <>
    <header className="border-b border-rule">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-5 gap-y-2 px-[22px] py-4 desk:min-h-[100px] desk:px-[clamp(1.5rem,3vw,4rem)]">
        <Wordmark />
        <nav aria-label="Mailbox" className="order-last flex w-full flex-wrap items-center gap-x-3 desk:order-none desk:w-auto desk:flex-1 desk:justify-center desk:gap-x-6">
          <NavLink to="/correspondences" className={linkStyle}>Correspondences</NavLink>
          <NavLink to="/drafts" className={linkStyle}>Drafts</NavLink>
          <NavLink to="/report" className={linkStyle}>Mailbox report</NavLink>
        </nav>
        {!compose && !edit && <Link to="/write" className={`${primary} ml-auto`}><Icon name="pen-nib" className="size-5 invert" />Write a letter</Link>}
        <label className="flex min-w-0 items-center gap-2 text-base text-muted desk:ml-auto">
          <span className="shrink-0">Demo identity</span>
          <select className={`${field} max-w-40`} value={user.id} disabled={compose || Boolean(edit)} onChange={(event) => selectUser(Number(event.target.value))}>
            {users.map((item) => <option key={item.id} value={item.id}>{item.display_name}</option>)}
          </select>
        </label>
      </div>
    </header>
    <main id="main-content" tabIndex={-1} className={page}>
      <div role="status" className={notice && !compose && !edit ? 'mb-5 rounded-[5px] bg-sage px-4 py-2 text-pine' : 'sr-only'}>{!compose && !edit ? notice : ''}</div>
      {(report.isError || options.isError) && <Issue retry={() => { void report.refetch(); void options.refetch() }}>{report.error?.message ?? options.error?.message}</Issue>}
      {(report.isPending || options.isPending) && <p role="status" className="mb-5 text-muted">Opening your mailbox…</p>}
      {content()}
    </main>
    <footer className="border-t border-rule"><div className="mx-auto flex max-w-[1180px] flex-wrap gap-x-4 gap-y-1 px-[22px] py-5 text-base text-muted desk:px-10">
      <span>Envoi · CS348 Stage 3</span><span>Local demo · Identity selection is not authentication</span>
    </div></footer>
    {action && <Confirm heading={action.type === 'send' ? 'Send this letter?' : 'Delete this draft?'}
      pending={mutation.isPending} error={mutation.error?.message} cancel={() => setAction(null)} confirm={confirmAction}
      action={action.type === 'send' ? 'Send letter' : 'Delete draft'} waiting={action.type === 'send' ? 'Sending…' : 'Deleting…'}>
      <p className="font-bold wrap-anywhere text-ink">{action.letter.subject}</p>
      {action.type === 'send' ? <><p>To {action.letter.recipient_name}. {action.letter.mode === 'direct'
        ? 'Direct letters arrive immediately.'
        : options.data ? `Expected to arrive in about ${options.data.penpal_delivery_seconds} seconds.` : 'This letter will spend time in transit.'}</p>
        <p>Once sent, the letter cannot be edited or deleted.</p></> : <p>This draft will be permanently removed.</p>}
    </Confirm>}
  </>
}

export default function App() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const previousPath = useRef(pathname)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const users = useQuery({ queryKey: ['users'], queryFn: api.users, enabled: pathname !== '/' })
  const selectedUser = users.data?.find((user) => user.id === selectedId) ?? users.data?.find((user) => user.username === 'ruhaan') ?? users.data?.[0]

  useEffect(() => {
    if (previousPath.current !== pathname) {
      previousPath.current = pathname
      window.scrollTo(0, 0)
      document.getElementById('main-content')?.focus({ preventScroll: true })
    }
  }, [pathname])

  return <div className="flex min-h-screen flex-col">
    <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-sheet focus:p-3">Skip to content</a>
    {pathname === '/' ? <Landing /> : selectedUser && users.data ?
      <Mailbox key={selectedUser.id} user={selectedUser} users={users.data} selectUser={(id) => { setSelectedId(id); navigate('/correspondences') }} /> :
      <><header className="border-b border-rule px-[22px] py-4"><Wordmark /></header><main id="main-content" tabIndex={-1} className={page}>
        <h1 className={title}>Your correspondences</h1>
        {users.isPending && <p role="status" className="mt-5 text-muted">Connecting to your mailbox…</p>}
        {users.error && <Issue retry={() => void users.refetch()}>Could not load demo users. {users.error.message}</Issue>}
        {users.data?.length === 0 && <p className="mt-5 text-muted">No demo users are available. Load the demo data to begin.</p>}
      </main></>}
  </div>
}
