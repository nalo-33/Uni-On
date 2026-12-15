import { createClient } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState, ReactNode } from 'react'

const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const sb = url && key ? createClient(url, key) : null
const p2 = (n: number) => String(n).padStart(2, '0')
export const ymd = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
const off = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d) }
const seed = () => ({
  courses: [{ id: 'c1', name: 'Data Structures', code: 'CS201', doctor: 'Dr. Salem', grade: 88 }, { id: 'c2', name: 'Calculus II', code: 'MATH102', doctor: 'Dr. Noor', grade: null }],
  lectures: [{ id: 'l1', course_id: 'c1', title: 'Arrays & lists', studied: true }, { id: 'l2', course_id: 'c1', title: 'Trees', studied: false }, { id: 'l3', course_id: 'c2', title: 'Integration by parts', studied: true }, { id: 'l4', course_id: 'c2', title: 'Series', studied: false }],
  tasks: [{ id: 't1', title: 'Finish lab report', priority: 'high', due: off(0), course_id: 'c1', done: false }, { id: 't2', title: 'Practice integrals', priority: 'medium', due: off(2), course_id: 'c2', done: false }, { id: 't3', title: 'Read chapter 4', priority: 'low', due: off(0), course_id: 'c1', done: true }],
  events: [{ id: 'e1', title: 'Midterm: Data Structures', type: 'exam', date: off(5), time: '10:00', course_id: 'c1' }, { id: 'e2', title: 'Calculus lecture', type: 'lecture', date: off(1), time: '09:00', course_id: 'c2' }],
})

export function useSession() {
  const [user, setUser] = useState<any>(undefined)
  useEffect(() => {
    if (!sb) { const u = localStorage.getItem('uo:demo'); setUser(u ? JSON.parse(u) : null); return }
    sb.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null))
    const { data } = sb.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null))
    return () => data.subscription.unsubscribe()
  }, [])
  return [user, setUser] as const
}

const Ctx = createContext<any>(null)
export const useD = () => useContext(Ctx)
const T = ['courses', 'lectures', 'tasks', 'events']

export function Data({ user, children }: { user: any; children: ReactNode }) {
  const [d, setD] = useState<any>({ courses: [], lectures: [], tasks: [], events: [] })
  const [profile, setProfile] = useState<any>({ full_name: user.user_metadata?.full_name || 'Student' })
  const [ready, setReady] = useState(false)
  const k = 'uo:' + user.id
  useEffect(() => {
    (async () => {
      if (sb) {
        const out: any = {}
        for (const t of T) out[t] = (await sb.from(t).select('*').order('created_at')).data || []
        setD(out)
        const p = (await sb.from('profiles').select('*').eq('id', user.id).maybeSingle()).data
        if (p) setProfile(p)
      } else {
        const s = localStorage.getItem(k)
        const o = s ? JSON.parse(s) : { ...seed(), profile: { full_name: 'Demo Student', university: 'Demo University', major: 'Computer Science', year: '2', city: 'Riyadh', notifications: true } }
        setProfile(o.profile); setD({ courses: o.courses, lectures: o.lectures, tasks: o.tasks, events: o.events })
      }
      setReady(true)
    })()
  }, [user.id])
  useEffect(() => { if (!sb && ready) localStorage.setItem(k, JSON.stringify({ ...d, profile })) }, [d, profile, ready])

  const add = async (t: string, row: any) => {
    if (sb) { const { data, error } = await sb.from(t).insert({ ...row, user_id: user.id }).select().single(); if (error) return alert(error.message); setD((p: any) => ({ ...p, [t]: [...p[t], data] })) }
    else setD((p: any) => ({ ...p, [t]: [...p[t], { ...row, id: crypto.randomUUID() }] }))
  }
  const upd = async (t: string, id: string, patch: any) => {
    if (sb) { const { error } = await sb.from(t).update(patch).eq('id', id); if (error) return alert(error.message) }
    setD((p: any) => ({ ...p, [t]: p[t].map((r: any) => r.id === id ? { ...r, ...patch } : r) }))
  }
  const del = async (t: string, id: string) => {
    if (sb) { const { error } = await sb.from(t).delete().eq('id', id); if (error) return alert(error.message) }
    setD((p: any) => {
      const n = { ...p, [t]: p[t].filter((r: any) => r.id !== id) }
      if (t === 'courses') { n.lectures = n.lectures.filter((l: any) => l.course_id !== id); for (const x of ['tasks', 'events']) n[x] = n[x].map((r: any) => r.course_id === id ? { ...r, course_id: null } : r) }
      return n
    })
  }
  const saveProfile = async (patch: any) => {
    const np = { ...profile, ...patch }; setProfile(np)
    if (sb) await sb.from('profiles').upsert({ id: user.id, ...np })
  }
  return <Ctx.Provider value={{ d, add, upd, del, profile, saveProfile, user }}>{ready ? children : null}</Ctx.Provider>
}
