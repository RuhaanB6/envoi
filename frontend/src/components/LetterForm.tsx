import { useEffect, useRef } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import type { FieldErrors, Resolver } from 'react-hook-form'
import { z } from 'zod'
import { Link, useBeforeUnload, useBlocker } from 'react-router-dom'
import type { Letter, LetterDraft, Options } from '../api'
import { Issue, field, letterText, primary, secondary, sectionTitle, sheet } from './Design'

const schema = z.object({
  recipient_id: z.number().int().positive('Choose a recipient.'),
  penpalship_id: z.number().int().positive().nullable(),
  subject: z.string().trim().min(1, 'Add a subject.').max(200),
  body: z.string().trim().min(1, 'Write a letter.').max(50000),
  mode: z.enum(['direct', 'penpal']),
}).superRefine((value, context) => {
  if (value.mode === 'penpal' && !value.penpalship_id)
    context.addIssue({ code: 'custom', path: ['penpalship_id'], message: 'Choose a pen-palship.' })
})

const resolver: Resolver<LetterDraft> = async (values) => {
  const result = schema.safeParse(values)
  if (result.success) return { values: result.data, errors: {} }
  const errors: FieldErrors<LetterDraft> = {}
  for (const issue of result.error.issues) {
    const key = issue.path[0] as keyof LetterDraft
    errors[key] = { type: 'validate', message: issue.message }
  }
  return { values: {}, errors }
}

interface Props {
  letter?: Letter; recipientId?: number; options: Options; pending: boolean; error?: string;
  onSave: (draft: LetterDraft) => Promise<void>; onSaved: () => void; backTo: string;
}

export function LetterForm({ letter, recipientId, options, pending, error, onSave, onSaved, backTo }: Props) {
  const initialPair = options.penpalships.find((pair) => pair.correspondent_id === recipientId)
  const { register, handleSubmit, control, setValue, formState: { errors, isDirty } } = useForm<LetterDraft>({
    resolver,
    defaultValues: letter ? {
      recipient_id: letter.recipient_id, penpalship_id: letter.penpalship_id,
      subject: letter.subject, body: letter.body, mode: letter.mode,
    } : {
      recipient_id: recipientId ?? 0, penpalship_id: initialPair?.id ?? null,
      subject: '', body: '', mode: initialPair ? 'penpal' : 'direct',
    },
  })
  const allowExit = useRef(false)
  const blocker = useBlocker(() => !allowExit.current && (isDirty || pending))
  useBeforeUnload((event) => {
    if (!allowExit.current && (isDirty || pending)) event.preventDefault()
  })
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (!pending && window.confirm('Leave without saving your changes?')) blocker.proceed()
    else blocker.reset()
  }, [blocker, pending])
  const mode = useWatch({ control, name: 'mode' })
  const recipient = useWatch({ control, name: 'recipient_id' })
  const body = useWatch({ control, name: 'body' })
  const words = body.trim() ? body.trim().split(/\s+/u).length : 0
  const person = options.recipients.find((item) => item.id === recipient)
  const pairs = options.penpalships.filter((pair) => pair.correspondent_id === recipient)
  const messages = Object.values(errors).map((item) => item.message).filter(Boolean)

  return <form onSubmit={(event) => void handleSubmit(async (draft) => {
    try {
      await onSave(draft)
    } catch {
      return
    }
    allowExit.current = true
    onSaved()
  })(event)}>
    {(messages.length > 0 || error) && <Issue>{error || messages.join(' ')}</Issue>}
    <fieldset disabled={pending} className="grid min-w-0 gap-7 desk:grid-cols-[minmax(0,1fr)_minmax(210px,25%)] desk:gap-10">
      <legend className="sr-only">{letter ? 'Edit your draft' : 'Write a letter'}</legend>
      <section className={`${sheet} space-y-5 px-[22px] py-6 desk:px-10 desk:py-8`}>
        <div className="grid gap-4 lg:grid-cols-2">
          <label><span id="recipient-label">To</span><select aria-labelledby="recipient-label" aria-invalid={Boolean(errors.recipient_id)} {...register('recipient_id', { valueAsNumber: true, onChange: () => setValue('penpalship_id', null) })} className={field}>
            <option value={0}>Choose a recipient</option>
            {options.recipients.map((item) => <option key={item.id} value={item.id}>{item.display_name} (@{item.username})</option>)}
          </select></label>
          <label><span id="mode-label">Letter mode</span><select aria-labelledby="mode-label" {...register('mode', { onChange: () => setValue('penpalship_id', null) })} className={field}>
            <option value="direct">Direct</option><option value="penpal">Pen pal</option>
          </select></label>
        </div>
        {mode === 'penpal' && <label className="block"><span id="pair-label">Pen-palship</span>
          <select aria-labelledby="pair-label" aria-invalid={Boolean(errors.penpalship_id)} {...register('penpalship_id', { setValueAs: (value: string) => value ? Number(value) : null })} className={field}>
            <option value="">Choose an existing pen-palship</option>
            {pairs.map((pair) => <option key={pair.id} value={pair.id}>With {pair.correspondent_name} · #{pair.id}</option>)}
          </select>
          {!pairs.length && <span className="mt-2 block text-base text-muted">Choose a recipient with an active pen-palship or use direct mode.</span>}
        </label>}
        <label className="block">Subject<input aria-invalid={Boolean(errors.subject)} {...register('subject')} maxLength={200} className={field} placeholder="What’s on your mind?" /></label>
        <label className="block">Your letter<textarea aria-invalid={Boolean(errors.body)} {...register('body')} maxLength={50000} rows={8} className={`${field} ${letterText} mt-1 min-h-64 resize-y field-sizing-content`} placeholder="Dear friend…" /></label>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rule pt-3 text-base text-muted">
          <span>Private until you send</span><span>{words} {words === 1 ? 'word' : 'words'}</span>
        </div>
      </section>
      <aside className="min-w-0">
        <h2 className={sectionTitle}>{person ? `Writing to ${person.display_name}` : 'Your draft'}</h2>
        <p className="mt-3 border-l-4 border-coral bg-blush px-4 py-3 text-base text-plum">Save your draft to keep writing later or review it before sending.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="submit" className={primary}>{pending ? 'Saving…' : letter ? 'Save changes' : 'Save draft'}</button>
          {!pending && <Link to={backTo} className={secondary}>Cancel</Link>}
        </div>
      </aside>
    </fieldset>
  </form>
}
