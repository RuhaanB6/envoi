import type { Letter, Options } from './api'

const dateTime = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric',
  hour: 'numeric', minute: '2-digit', second: '2-digit', timeZoneName: 'short',
})
const calendarDate = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' })

export const dateLabel = (value: string | null) => value ? dateTime.format(new Date(value)) : 'Date unavailable'
export const dayLabel = (value: string | null) => value ? calendarDate.format(new Date(value)) : 'Date unavailable'
export const otherId = (letter: Letter) => letter.is_sent ? letter.recipient_id : letter.sender_id
export const otherName = (letter: Letter) => letter.is_sent ? letter.recipient_name : letter.sender_name
export const letterTime = (letter: Letter) => letter.is_sent
  ? letter.send_at ?? letter.created_at
  : letter.delivered_at ?? letter.created_at

export function modeLabel(mode: string) {
  return mode === 'penpal' ? 'Pen pal' : 'Direct'
}

export function letterDateText(letter: Letter) {
  if (letter.status === 'draft') return `Created: ${dateLabel(letter.created_at)}`
  if (!letter.is_sent) return `Received: ${dateLabel(letter.delivered_at)}`
  if (letter.status === 'in_transit') {
    return `Sent: ${dateLabel(letter.send_at)} · Expected arrival: ${dateLabel(letter.deliver_at)}`
  }
  return `Sent: ${dateLabel(letter.send_at)}`
}

export interface Person { id: number; name: string; penpal: boolean; letters: Letter[] }

export function correspondences(options: Options, letters: Letter[]): Person[] {
  const people = new Map<number, Person>()
  for (const person of options.correspondents) {
    people.set(person.id, { id: person.id, name: person.display_name, penpal: false, letters: [] })
  }
  for (const pair of options.penpalships) {
    people.set(pair.correspondent_id, { id: pair.correspondent_id, name: pair.correspondent_name, penpal: true, letters: [] })
  }
  for (const letter of letters) people.get(otherId(letter))?.letters.push(letter)
  return Array.from(people.values())
    .map((person) => ({ ...person, letters: person.letters.sort((a, b) => Date.parse(letterTime(b)) - Date.parse(letterTime(a)) || b.id - a.id) }))
    .sort((a, b) => recentTime(b) - recentTime(a) || a.name.localeCompare(b.name))
}

function recentTime(person: Person) {
  return person.letters[0] ? Date.parse(letterTime(person.letters[0])) : 0
}
