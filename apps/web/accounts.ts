import type { SupabaseClient, User } from '@supabase/supabase-js'
import {
  learnerStorage,
  useLearnerStorage,
  empty,
  strategy,
  sameRecords,
  validateCopy,
  combine,
  type Copy,
  type RecordsMap,
} from './learnerStorage.ts'
import { exportProgress } from './backup.ts'
import { themeIds, type Theme } from './themes.ts'

export let client: SupabaseClient | undefined
export let user: User | undefined
export let username = ''
// Allow a round trip through the hosted proxy, which has its own 16s upstream limit.
const accountSignal = () => AbortSignal.timeout(24000)
let profileRequest: Promise<void> | undefined
export let loadingProfile = false
let profileTimer: number
let profileRetries = 0
export function loadProfile() {
  if (profileRequest) return profileRequest
  clearTimeout(profileTimer)
  loadingProfile = true
  profileRequest = fetchProfile()
    .then(() => {
      profileRetries = 0
    })
    .catch((error) => {
      if (!username && profileRetries < 2) {
        profileTimer = window.setTimeout(refreshMissingProfile, [2500, 10000][profileRetries++])
      }
      throw error
    })
    .finally(() => {
      profileRequest = undefined
      loadingProfile = false
      emit()
    })
  emit()
  return profileRequest
}
function refreshMissingProfile() {
  if (!username && navigator.onLine) void loadProfile().catch(() => undefined)
}
async function fetchProfile() {
  if (!client || !user) return
  const db = client.from('learner_profiles')
  const uid = user.id
  const read = () =>
    db.select('username').eq('user_id', uid).abortSignal(accountSignal()).maybeSingle()
  try {
    let result = await read()
    if (!result.error && !result.data) {
      // Concurrent first sign-ins must never replace an existing choice.
      const created = await db
        .insert({ user_id: uid })
        .select('username')
        .abortSignal(accountSignal())
        .single()
      result = created.error?.code === '23505' ? await read() : created
    }
    if (!result.data?.username) throw Error()
    username = result.data.username
    emit()
  } catch {
    throw Error('Username unavailable. Please retry.')
  }
}
export async function rename(input: string) {
  const name = input.trim().toLowerCase()
  if (!/^[a-z][a-z0-9_]{2,23}$/.test(name)) throw Error('Choose a valid username.')
  if (!user || !client || !username) throw Error('Reload your profile first.')
  const { data, error } = await client
    .from('learner_profiles')
    .update({ username: name })
    .eq('user_id', user.id)
    .eq('username', username)
    .select('username')
    .abortSignal(accountSignal())
    .single()
  if (error?.code === '23505') throw Error('That username is taken. Try another.')
  if (!data) throw Error('Could not confirm the change. Reload your profile and retry.')
  username = data.username
  emit()
}
export let recovery = false
export function finishRecovery() {
  recovery = false
  notice = ''
}
export let notice = ''
export function dismissNotice() {
  notice = ''
}
export let status = 'Checking progress…'
// undefined means the lookup failed. Only a successful empty result permits a choice.
export let lockedTheme: Theme | null | undefined
export let nextThemeChange = 0
type ThemeRow = { theme: Theme; next_change_at: string | null }
function applyTheme(row: ThemeRow | null) {
  const next = row?.next_change_at ? Date.parse(row.next_change_at) : 0
  if (row && (!themeIds.includes(row.theme) || !Number.isFinite(next)))
    throw Error('Theme unavailable')
  nextThemeChange = next
  lockedTheme = row?.theme ?? null
  return lockedTheme
}
export async function readTheme() {
  if (!client || !user) return
  const { data, error } = await client
    .from('learner_themes')
    .select('theme,next_change_at')
    .eq('user_id', user.id)
    .abortSignal(accountSignal())
    .maybeSingle()
  if (error) throw Error('Theme unavailable')
  return applyTheme(data)
}
export async function lockTheme(theme: Theme) {
  if (!client || !user || lockedTheme === undefined || !themeIds.includes(theme))
    throw Error('Theme unavailable')
  if (lockedTheme) return lockedTheme
  const { data, error } = await client
    .from('learner_themes')
    .insert({ user_id: user.id, theme })
    .select('theme,next_change_at')
    .abortSignal(accountSignal())
    .single()
  if (!error && data?.theme === theme) return applyTheme(data)
  // A competing tab or a lost reply may have already committed a choice.
  const existing = await readTheme()
  if (!existing) throw Error('Theme not saved')
  return existing
}
export async function switchTheme(theme: Theme) {
  if (!client || !user || !lockedTheme || theme === lockedTheme || !themeIds.includes(theme))
    throw Error('Invalid theme switch')
  const previous = lockedTheme
  const { data, error } = await client
    .rpc('switch_learner_theme', { expected_theme: previous, new_theme: theme })
    .abortSignal(accountSignal())
    .maybeSingle<ThemeRow>()
  if (!error && data?.theme === theme) return applyTheme(data)
  // A lost response or a switch from a second device must not spend another turn.
  const current = await readTheme()
  if (!current || (current === previous && nextThemeChange <= Date.now()))
    throw Error('Switch not saved')
  return current
}
export let pending: Copy | undefined
let cache: ReturnType<typeof learnerStorage> | undefined
let busy = false
let timer: number
let retryTimer: number
let failures = 0
function scheduleRetry() {
  clearTimeout(retryTimer)
  if (failures < 3 && navigator.onLine) {
    retryTimer = window.setTimeout(() => void sync(), [3000, 9000, 24000][failures++])
  }
}
const emit = () => window.dispatchEvent(new Event('account-change'))
function report(text: string) {
  status = text
  emit()
}
function changed() {
  if (!cache || !cache.read().dirty) return
  if (!pending) report('Saved here · sync pending')
  clearTimeout(timer)
  timer = window.setTimeout(() => void sync(), 1800)
}
export const localRecords = () => cache?.read().records ?? {}
export const guestRecords = (): RecordsMap => JSON.parse(exportProgress(localStorage)).records
export function importGuest(preferGuest: boolean) {
  if (!cache || busy || pending) throw Error('Wait for sync to finish.')
  const local = cache.read(),
    guest = guestRecords()
  const merged = preferGuest ? combine(guest, local.records) : combine(local.records, guest)
  cache.write({ ...local, records: merged.records, dirty: true })
  location.reload()
}
export function resolveConflict(preferDevice: boolean) {
  if (!cache || !pending || busy) return
  const here = cache.read()
  const merged = preferDevice
    ? combine(here.records, pending.records)
    : combine(pending.records, here.records)
  cache.write({
    revision: pending.revision,
    records: merged.records,
    dirty:
      preferDevice ||
      merged.added > 0 ||
      JSON.stringify(merged.records) !== JSON.stringify(pending.records),
  })
  location.reload()
}
export async function sync(starting = false) {
  if (!client || !user || !cache || busy || pending) return
  clearTimeout(retryTimer)
  busy = true
  const db = client.from('learner_progress'),
    uid = user.id
  try {
    const { data, error } = await db
      .select('revision,records')
      .eq('user_id', uid)
      .abortSignal(accountSignal())
      .maybeSingle()
    if (error) throw error
    const remote: Copy = data ? validateCopy(data) : empty()
    const local = cache.read()
    // If the write succeeded but the reply was lost, acknowledge only the exact same copy.
    if (
      local.dirty &&
      remote.revision === local.revision + 1 &&
      sameRecords(local.records, remote.records)
    ) {
      cache.write({ ...remote, dirty: false })
      failures = 0
      report('Up to date')
      return
    }
    const action = strategy(local, remote)
    if (action === 'stale') throw Error()
    if (action === 'conflict' || (action === 'pull' && !starting)) {
      pending = remote
      report(action === 'pull' ? 'Cloud update available' : 'Choose which edits to keep')
      return
    }
    if (action === 'pull') cache.write({ ...remote, dirty: false })
    if (action === 'push') {
      const revision = local.revision + 1
      const values = validateCopy({ revision, records: local.records })
      const query =
        local.revision === 0
          ? db.insert({ ...values, user_id: uid })
          : db.update(values).eq('user_id', uid).eq('revision', local.revision)
      const result = await query.select('revision').abortSignal(accountSignal()).single()
      if (result.error || !result.data) throw Error()
      const now = cache.read()
      if (now.revision === local.revision)
        cache.write({
          ...now,
          revision,
          dirty: JSON.stringify(now.records) !== JSON.stringify(local.records),
        })
    }
    failures = 0
    if (cache.read().dirty) changed()
    else report('Up to date')
  } catch {
    scheduleRetry()
    report('Sync unavailable · retry or export a backup')
  } finally {
    busy = false
    emit()
  }
}
export const redirect = (reset = false) =>
  location.origin + '/?account=' + (reset ? 'reset' : 'welcome')
export async function setup(config?: boolean) {
  if (!config) return
  const { createClient } = await import('@supabase/supabase-js')
  client = createClient(location.origin + '/api/accounts', 'bytetrail-local', {
    auth: { storageKey: 'bytetrail.auth', flowType: 'pkce', detectSessionInUrl: false },
  })
  const params = new URLSearchParams(location.search)
  if (params.has('code') || params.has('error')) {
    const code = params.get('code')
    history.replaceState(null, '', '/')
    const result = code ? await client.auth.exchangeCodeForSession(code) : null
    if (!result || result.error)
      notice = 'Link expired or cancelled. Try again in the browser where you started.'
    else {
      recovery = params.get('account') === 'reset'
      notice = recovery ? 'Choose a new password.' : 'Signed in. Review your progress below.'
    }
  }
  user = (await client.auth.getSession()).data.session?.user
  if (user) {
    cache = learnerStorage(localStorage, user.id, changed)
    if (
      !notice &&
      !localStorage.getItem(cache.key) &&
      Object.keys(guestRecords()).some((k) => k !== 'bytetrail.node.1.progress')
    ) {
      notice = 'Guest work found. Review guest progress to import it, or close to keep it separate.'
    }
    useLearnerStorage(cache.view, user.id)
    // Profile data is independent of progress and should never block the course.
    refreshMissingProfile()
    await Promise.all([sync(true), readTheme().catch(() => undefined)])
    function refresh() {
      refreshMissingProfile()
      void sync()
    }
    window.addEventListener('online', refresh)
    window.addEventListener('focus', refresh)
    window.setInterval(() => {
      if (!document.hidden) refresh()
    }, 60000)
  }
  client.auth.onAuthStateChange((event, session) => {
    if (event === 'INITIAL_SESSION') return
    if (session?.user.id !== user?.id) location.reload()
    else if (session) {
      user = session.user
      emit()
    }
  })
}
