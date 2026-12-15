import { useState, useEffect } from 'react'
import { LayoutDashboard, CheckSquare, CalendarDays, BookOpen, MessagesSquare, Sparkles, Settings as Cog, Plus, Trash2, Pencil, LogOut } from 'lucide-react'
import { sb, ymd, useSession, Data, useD } from './db'

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)
const daysUntil = (date: string) => Math.round((new Date(date + 'T00:00:00').getTime() - new Date(ymd() + 'T00:00:00').getTime()) / 86400000)
const urgency = (date?: string, done = false) => { if (!date || done) return ''; const n = daysUntil(date); return n < 0 ? 'urgent overdue' : n === 0 ? 'urgent today' : n <= 1 ? 'urgent tomorrow' : n <= 7 ? 'urgent soon' : '' }
const assessmentTypes = ['midterm', 'final', 'assignment', 'quiz', 'presentation', 'project', 'practical exam', 'ospe', 'other']
const Bar = ({ v }: { v: number }) => <div className="bar"><i style={{ width: v + '%' }} /></div>
const code = (d: any, id: string) => d.courses.find((c: any) => c.id === id)?.code || ''
const Empty = ({ t }: { t: string }) => <p className="muted">{t}</p>
function CourseSel({ v, on }: any) {
  const { d } = useD()
  return <select value={v || ''} onChange={e => on(e.target.value || null)}><option value="">No course</option>{d.courses.map((c: any) => <option key={c.id} value={c.id}>{c.code || c.name}</option>)}</select>
}

function Auth({ onDemo }: any) {
  const [m, setM] = useState('in'), [e, setE] = useState(''), [p, setP] = useState(''), [n, setN] = useState(''), [msg, setMsg] = useState('')
  const go = async (ev: any) => {
    ev.preventDefault(); if (!sb) return
    const r: any = m === 'up' ? await sb.auth.signUp({ email: e, password: p, options: { data: { full_name: n } } })
      : m === 'in' ? await sb.auth.signInWithPassword({ email: e, password: p }) : await sb.auth.resetPasswordForEmail(e, { redirectTo: location.origin })
    setMsg(r.error ? r.error.message : m === 'in' ? '' : 'Check your email to continue.')
  }
  return <div className="center"><div className="glass auth">
    <h1 className="logo">Uni <b>On</b></h1><p className="muted">Your University. Your World. Always On.</p>
    {sb ? <form onSubmit={go}>
      {m === 'up' && <input placeholder="Full name" value={n} onChange={x => setN(x.target.value)} required />}
      <input type="email" placeholder="Email" value={e} onChange={x => setE(x.target.value)} required />
      {m !== 'reset' && <input type="password" placeholder="Password" minLength={6} value={p} onChange={x => setP(x.target.value)} required />}
      <button className="btn">{m === 'in' ? 'Log in' : m === 'up' ? 'Create account' : 'Send reset link'}</button>
      {msg && <p className="muted">{msg}</p>}
      <p className="muted links"><a onClick={() => setM('in')}>Log in</a><a onClick={() => setM('up')}>Sign up</a><a onClick={() => setM('reset')}>Forgot password</a></p>
    </form> : <><p className="muted">Supabase isn't configured, so the app runs in local demo mode. Add your keys in .env to enable accounts.</p><button className="btn" onClick={onDemo}>Open demo</button></>}
  </div></div>
}

function Dashboard({ go }: any) {
  const { d, profile, upd } = useD(); const t = ymd()
  const open = d.tasks.filter((x: any) => !x.done), dueToday = open.filter((x: any) => x.due && x.due <= t)
  const events = [...d.events.map((e: any) => ({ ...e, due: e.date, source: 'event' })), ...d.tasks.filter((x: any) => !x.done && x.due).map((x: any) => ({ ...x, date: x.due, time: '', type: 'task', source: 'task' }))].filter((e: any) => e.date >= t).sort((a: any, b: any) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))).slice(0, 8)
  const done = d.tasks.filter((x: any) => x.done).length, studied = d.lectures.filter((l: any) => l.studied).length
  return <>
    <h2>Welcome back, {profile.full_name?.split(' ')[0]}</h2>
    <div className="grid stats">
      <div className="glass"><span className="muted">Due today</span><big>{dueToday.length}</big></div>
      <div className="glass"><span className="muted">Tasks done</span><big>{pct(done, d.tasks.length)}%</big><Bar v={pct(done, d.tasks.length)} /></div>
      <div className="glass"><span className="muted">Lectures studied</span><big>{pct(studied, d.lectures.length)}%</big><Bar v={pct(studied, d.lectures.length)} /></div>
    </div>
    <div className="grid two">
      <div className="glass"><h3>Today's tasks</h3>{dueToday.length ? dueToday.map((x: any) => <label key={x.id} className="row"><input type="checkbox" onChange={() => upd('tasks', x.id, { done: true })} />{x.title}<span className="tag">{code(d, x.course_id)}</span></label>) : <Empty t="Nothing due today." />}</div>
      <div className="glass"><h3>Upcoming events</h3>{events.length ? events.map((e: any) => <div key={e.id} className={'row '+urgency(e.date,e.done)}>{e.date} {e.time}<b>{e.title}</b><span className={'tag ' + e.type}>{e.type}</span></div>) : <Empty t="No upcoming events." />}</div>
      <div className="glass"><h3>Courses</h3>{d.courses.length ? d.courses.map((c: any) => { const ls = d.lectures.filter((l: any) => l.course_id === c.id); return <div key={c.id}><div className="row">{c.code} · {c.name}<span>{pct(ls.filter((l: any) => l.studied).length, ls.length)}%</span></div><Bar v={pct(ls.filter((l: any) => l.studied).length, ls.length)} /></div> }) : <Empty t="Add your first course." />}</div>
      <div className="glass"><h3>Urgent deadlines · next 7 days</h3>{[...open.filter((x: any) => x.due).map((x: any) => ({...x,date:x.due,type:'task'})), ...d.events.filter((e:any)=>e.type !== 'lecture' && e.date >= t).map((e:any)=>({...e}))].filter((x:any)=>daysUntil(x.date) <= 7 && daysUntil(x.date) >= 0).sort((a:any,b:any)=>a.date.localeCompare(b.date)).map((x:any)=><div key={x.id} className={'row '+urgency(x.date,x.done)}>{x.date}<b>{x.title}</b><span className="tag">{x.type}</span></div>)}{!([...open.filter((x:any)=>x.due),...d.events.filter((e:any)=>e.type !== 'lecture')].some((x:any)=>{const dt=x.due||x.date;return dt && daysUntil(dt)>=0 && daysUntil(dt)<=7}))&&<Empty t="No urgent deadlines."/>}</div>
    </div>
    <div className="actions">{[['tasks', 'New task'], ['calendar', 'New event'], ['courses', 'New course'], ['ai', 'Ask the assistant']].map(([p, l]) => <button key={p} className="btn ghost" onClick={() => go(p)}><Plus size={16} />{l}</button>)}</div>
  </>
}

function Tasks() {
  const { d, add, upd, del } = useD(); const [f, setF] = useState('all')
  const [title, setT] = useState(''), [priority, setP] = useState('medium'), [due, setDue] = useState(ymd()), [course, setC] = useState<any>(null)
  const t = ymd(), wk = (() => { const x = new Date(); x.setDate(x.getDate() + 7); return ymd(x) })()
  const list = d.tasks.filter((x: any) => f === 'done' ? x.done : f === 'today' ? !x.done && x.due === t : f === 'week' ? !x.done && x.due >= t && x.due <= wk : f === 'overdue' ? !x.done && x.due < t : true)
  const pr = { high: 0, medium: 1, low: 2 } as any
  return <>
    <h2>Daily Tasks</h2><div className="glass"><span className="muted">Completion</span> <b>{pct(d.tasks.filter((x: any) => x.done).length, d.tasks.length)}%</b><Bar v={pct(d.tasks.filter((x: any) => x.done).length, d.tasks.length)} /></div>
    <form className="glass form" onSubmit={e => { e.preventDefault(); if (title.trim()) { add('tasks', { title, priority, due, course_id: course, done: false }); setT('') } }}>
      <input placeholder="What needs doing?" value={title} onChange={e => setT(e.target.value)} />
      <select value={priority} onChange={e => setP(e.target.value)}><option>high</option><option>medium</option><option>low</option></select>
      <input type="date" value={due} onChange={e => setDue(e.target.value)} /><CourseSel v={course} on={setC} /><button className="btn"><Plus size={16} />Add</button>
    </form>
    <div className="chips">{['all', 'today', 'week', 'overdue', 'done'].map(x => <button key={x} className={'chip ' + (f === x ? 'on' : '')} onClick={() => setF(x)}>{x}</button>)}</div>
    <div className="glass">{list.length ? list.sort((a: any, b: any) => pr[a.priority] - pr[b.priority]).map((x: any) => <div key={x.id} className={'row ' + (x.done ? 'done' : '') + ' ' + urgency(x.due, x.done)}>
      <input type="checkbox" checked={x.done} onChange={() => upd('tasks', x.id, { done: !x.done })} /><b>{x.title}</b><span className={'tag ' + x.priority}>{x.priority}</span><span className="muted">{x.due}</span><span className="tag">{code(d, x.course_id)}</span>
      <button className="icon" onClick={() => { const v = prompt('Edit task title', x.title); if (v) upd('tasks', x.id, { title: v }); const dt = prompt('Due date (YYYY-MM-DD)', x.due || ''); if (dt && /^\d{4}-\d{2}-\d{2}$/.test(dt)) upd('tasks', x.id, { due: dt }) }}><Pencil size={15} /></button>
      <button className="icon" onClick={() => del('tasks', x.id)}><Trash2 size={15} /></button></div>) : <Empty t="No tasks here. Add one above." />}</div>
  </>
}

function Calendar() {
  const { d, add, upd, del } = useD(); const [view, setV] = useState('month'), [cur, setCur] = useState(new Date()), [sel, setSel] = useState(ymd())
  const [title, setT] = useState(''), [type, setTy] = useState('lecture'), [time, setTi] = useState('09:00'), [course, setC] = useState<any>(null)
  const ev = (day: string) => [...d.events.filter((e: any) => e.date === day), ...d.tasks.filter((t: any) => t.due === day).map((t: any) => ({ ...t, date: t.due, time: '', type: 'task', _task: true }))].sort((a: any, b: any) => (a.time || '').localeCompare(b.time || ''))
  const shift = (n: number) => { const x = new Date(cur); view === 'month' ? x.setMonth(x.getMonth() + n) : x.setDate(x.getDate() + n * (view === 'week' ? 7 : 1)); setCur(x) }
  const first = new Date(cur.getFullYear(), cur.getMonth(), 1), pad = first.getDay(), n = new Date(cur.getFullYear(), cur.getMonth() + 1, 0).getDate()
  const days = view === 'month' ? [...Array(pad).fill(null), ...Array.from({ length: n }, (_, i) => ymd(new Date(cur.getFullYear(), cur.getMonth(), i + 1)))]
    : view === 'week' ? Array.from({ length: 7 }, (_, i) => { const x = new Date(cur); x.setDate(x.getDate() - x.getDay() + i); return ymd(x) }) : [ymd(cur)]
  const Item = ({ e }: any) => <div className={'row ' + urgency(e.date, e.done)}><span className="muted">{e.time}</span><b>{e.title}</b><span className={'tag ' + e.type}>{e.type}</span><span className="tag">{code(d, e.course_id)}</span>
    <button className="icon" onClick={() => { const v = prompt('Edit title', e.title); if (v) upd(e._task ? 'tasks' : 'events', e.id, { title: v }) }}><Pencil size={15} /></button><button className="icon" onClick={() => del(e._task ? 'tasks' : 'events', e.id)}><Trash2 size={15} /></button></div>
  return <>
    <h2>My Calendar <span className="muted small">private to you</span></h2>
    <div className="chips"><button className="chip" onClick={() => shift(-1)}>‹</button><b>{cur.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</b><button className="chip" onClick={() => shift(1)}>›</button>
      {['month', 'week', 'day'].map(v => <button key={v} className={'chip ' + (view === v ? 'on' : '')} onClick={() => setV(v)}>{v}</button>)}</div>
    <div className={'glass cal ' + view}>{view === 'month' && ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x, i) => <div key={i} className="muted c">{x}</div>)}
      {days.map((day: any, i: number) => day ? <div key={i} className={'cell ' + (day === sel ? 'sel ' : '') + (day === ymd() ? 'today' : '')} onClick={() => setSel(day)}><span>{view === 'month' ? +day.slice(8) : day}</span>{ev(day).slice(0, view === 'month' ? 2 : 9).map((e: any) => <i key={e.id} className={'dot ' + e.type + ' ' + urgency(e.date, e.done)}>{e.title}</i>)}</div> : <div key={i} />)}</div>
    <form className="glass form" onSubmit={e => { e.preventDefault(); if (title.trim()) { add('events', { title, type, date: sel, time, course_id: course }); setT('') } }}>
      <input placeholder={`New event on ${sel}`} value={title} onChange={e => setT(e.target.value)} />
      <select value={type} onChange={e => setTy(e.target.value)}><option value="lecture">Lecture</option><option value="midterm">Midterm</option><option value="final">Final</option><option value="assignment">Assignment</option><option value="quiz">Quiz</option><option value="presentation">Presentation</option><option value="project">Project</option><option value="practical exam">Practical Exam</option><option value="ospe">OSPE</option><option value="other">Other</option><option value="appointment">Personal event</option></select>
      <input type="time" value={time} onChange={e => setTi(e.target.value)} /><CourseSel v={course} on={setC} /><button className="btn"><Plus size={16} />Add</button></form>
    <div className="glass"><h3>{sel}</h3>{ev(sel).length ? ev(sel).map((e: any) => <Item key={e.id} e={e} />) : <Empty t="No events on this day." />}</div>
    <div className="glass"><h3>Upcoming</h3>{[...d.events.map((e:any)=>({...e,_task:false})),...d.tasks.filter((t:any)=>!t.done&&t.due).map((t:any)=>({...t,date:t.due,type:'task',_task:true}))].filter((e:any)=>e.date>=ymd()).sort((a:any,b:any)=>a.date.localeCompare(b.date)).slice(0,10).map((e:any)=><div key={(e._task?'task-':'event-')+e.id} className={'row '+urgency(e.date,e.done)}>{e.date}<b>{e.title}</b><span className="tag">{e.type}</span></div>)}</div>
  </>
}

function Courses() {
  const { d, add, upd, del } = useD(); const [f, setF] = useState({ name: '', code: '', doctor: '' }), [open, setO] = useState<string | null>(null), [lt, setLt] = useState(''), [at, setAt] = useState(''), [atype, setAType] = useState('assignment'), [adate, setADate] = useState(ymd()), [atime, setATime] = useState('09:00')
  return <>
    <h2>My Courses</h2>
    <form className="glass form" onSubmit={e => { e.preventDefault(); if (f.name.trim()) { add('courses', { ...f, grade: null }); setF({ name: '', code: '', doctor: '' }) } }}>
      <input placeholder="Course name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /><input placeholder="Code" value={f.code} onChange={e => setF({ ...f, code: e.target.value })} />
      <input placeholder="Instructor" value={f.doctor} onChange={e => setF({ ...f, doctor: e.target.value })} /><button className="btn"><Plus size={16} />Add course</button></form>
    {!d.courses.length && <Empty t="No courses yet. Add one above." />}
    {d.courses.map((c: any) => { const ls = d.lectures.filter((l: any) => l.course_id === c.id), p = pct(ls.filter((l: any) => l.studied).length, ls.length), ts = d.tasks.filter((t: any) => t.course_id === c.id), es = d.events.filter((e: any) => e.course_id === c.id && e.date >= ymd())
      return <div key={c.id} className="glass"><div className="row" onClick={() => setO(open === c.id ? null : c.id)}><b>{c.code} · {c.name}</b><span className="muted">{c.doctor}</span><span>{p}%</span><button className="icon" onClick={ev => { ev.stopPropagation(); if (confirm('Delete this course and its lectures?')) del('courses', c.id) }}><Trash2 size={15} /></button></div><Bar v={p} />
        {open === c.id && <div className="sub">
          <label className="row">Grade <input type="number" className="s" defaultValue={c.grade ?? ''} onBlur={e => upd('courses', c.id, { grade: e.target.value === '' ? null : +e.target.value })} /></label>
          <h4>Lectures</h4>{ls.map((l: any) => <div key={l.id} className="row"><input type="checkbox" checked={l.studied} onChange={() => upd('lectures', l.id, { studied: !l.studied })} />{l.title}<button className="icon" onClick={() => del('lectures', l.id)}><Trash2 size={15} /></button></div>)}
          <form className="form" onSubmit={e => { e.preventDefault(); if (lt.trim()) { add('lectures', { course_id: c.id, title: lt, studied: false }); setLt('') } }}><input placeholder="Add lecture" value={lt} onChange={e => setLt(e.target.value)} /><button className="btn"><Plus size={16} /></button></form>
          <h4>Assessments & Exams</h4>
          <div className="chips"><button type="button" className="chip" onClick={()=>{setAType('midterm');setAt(c.name+' Midterm')}}>＋ Midterm</button><button type="button" className="chip" onClick={()=>{setAType('final');setAt(c.name+' Final')}}>＋ Final</button><span className="muted small">Or choose a custom assessment below</span></div>
          <form className="glass form" onSubmit={e => { e.preventDefault(); if (at.trim()) { add('events', { title: at, type: atype, date: adate, time: atime, course_id: c.id }); setAt('') } }}>
            <input placeholder="Assessment title (e.g. Anatomy Midterm)" value={at} onChange={e=>setAt(e.target.value)} required />
            <select value={atype} onChange={e=>setAType(e.target.value)}>{assessmentTypes.map(x=><option key={x} value={x}>{x}</option>)}</select>
            <input type="date" value={adate} onChange={e=>setADate(e.target.value)} required /><input type="time" value={atime} onChange={e=>setATime(e.target.value)} />
            <button className="btn"><Plus size={16}/>Add assessment</button>
          </form>
          {d.events.filter((e:any)=>e.course_id===c.id && e.type!=='lecture').sort((a:any,b:any)=>a.date.localeCompare(b.date)).map((e:any)=><div key={e.id} className={'row '+urgency(e.date)}><b>{e.title}</b><span className="tag">{e.type}</span><span>{e.date}</span><button className="icon" onClick={()=>del('events',e.id)}><Trash2 size={15}/></button></div>)}
          <h4>Open tasks ({ts.filter((t: any) => !t.done).length})</h4>{ts.map((t: any) => <div key={t.id} className={'row ' + (t.done ? 'done' : '')}>{t.title}<span className="muted">{t.due}</span></div>)}
          <h4>Upcoming events</h4>{es.length ? es.map((e: any) => <div key={e.id} className={'row '+urgency(e.date)}>{e.date} <b>{e.title}</b><span className={'tag ' + e.type}>{e.type}</span></div>) : <Empty t="None scheduled." />}
        </div>}</div> })}
  </>
}

function Connect() {
  const { user } = useD(); const [groups, setG] = useState<any[]>([]), [cur, setCur] = useState<any>(null), [msgs, setM] = useState<any[]>([]), [txt, setTx] = useState(''), [name, setN] = useState(''), [joinCode, setJ] = useState('')
  const load = async () => { if (!sb) return; const { data } = await sb.from('group_members').select('groups(*)').eq('user_id', user.id); setG((data || []).map((r: any) => r.groups).filter(Boolean)) }
  useEffect(() => { load() }, [])
  useEffect(() => {
    if (!sb || !cur) return
    sb.from('messages').select('*, profiles(full_name)').eq('group_id', cur.id).order('created_at').then(({ data }) => setM(data || []))
    const ch = sb.channel('g' + cur.id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `group_id=eq.${cur.id}` }, (p: any) => setM(m => m.some(x => x.id === p.new.id) ? m : [...m, p.new])).subscribe()
    return () => { sb.removeChannel(ch) }
  }, [cur?.id])
  if (!sb) return <><h2>Uni Connect</h2><div className="glass"><p>Study groups and messaging use Supabase Realtime. Add your Supabase keys in <code>.env</code> and run <code>supabase/schema.sql</code> to enable them.</p></div></>
  const create = async () => { if (!name.trim()) return; const c = Math.random().toString(36).slice(2, 8).toUpperCase(); const { data, error } = await sb!.from('groups').insert({ name, code: c, created_by: user.id }).select().single(); if (error) return alert(error.message); await sb!.from('group_members').insert({ group_id: data.id, user_id: user.id }); setN(''); load() }
  const join = async () => { const { error } = await sb!.rpc('join_group', { invite: joinCode.trim().toUpperCase() }); if (error) return alert(error.message); setJ(''); load() }
  const send = async () => { if (!txt.trim()) return; await sb!.from('messages').insert({ group_id: cur.id, user_id: user.id, body: txt }); setTx('') }
  return <>
    <h2>Uni Connect</h2>
    <div className="glass form"><input placeholder="New study group name" value={name} onChange={e => setN(e.target.value)} /><button className="btn" onClick={create}>Create</button><input placeholder="Invite code" value={joinCode} onChange={e => setJ(e.target.value)} /><button className="btn ghost" onClick={join}>Join</button></div>
    <div className="chips">{groups.map(g => <button key={g.id} className={'chip ' + (cur?.id === g.id ? 'on' : '')} onClick={() => setCur(g)}>{g.name}</button>)}</div>
    {cur ? <div className="glass"><p className="muted">Invite code: <b>{cur.code}</b></p><div className="chat">{msgs.map(m => <div key={m.id} className={'msg ' + (m.user_id === user.id ? 'me' : '')}><small>{m.profiles?.full_name || ''}</small>{m.body}</div>)}</div>
      <div className="form"><input placeholder="Message" value={txt} onChange={e => setTx(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} /><button className="btn" onClick={send}>Send</button></div></div> : <Empty t="Create or join a group to start chatting." />}
  </>
}

function AI() {
  const { d } = useD(); const [mode, setMode] = useState('explain'), [q, setQ] = useState(''), [out, setOut] = useState(''), [busy, setB] = useState(false)
  const run = async () => {
    if (!sb) return setOut('The assistant needs a Supabase backend. See README → "AI assistant".')
    setB(true); const ctx = `Courses: ${d.courses.map((c: any) => c.name).join(', ')}. Open tasks: ${d.tasks.filter((t: any) => !t.done).map((t: any) => t.title).join(', ')}.`
    const { data, error } = await sb.functions.invoke('ai-assistant', { body: { mode, prompt: q, context: ctx } }); setB(false)
    setOut(error ? 'The assistant is not available yet: ' + error.message : data.text)
  }
  return <><h2>AI Study Assistant</h2><div className="glass">
    <div className="chips">{[['explain', 'Explain'], ['summarize', 'Summarize'], ['mcq', 'MCQs'], ['flashcards', 'Flashcards'], ['plan', 'Study plan'], ['ask', 'Ask']].map(([k, l]) => <button key={k} className={'chip ' + (mode === k ? 'on' : '')} onClick={() => setMode(k)}>{l}</button>)}</div>
    <textarea rows={5} placeholder="Paste a topic, lecture notes, or a question" value={q} onChange={e => setQ(e.target.value)} />
    <button className="btn" disabled={busy || !q.trim()} onClick={run}><Sparkles size={16} />{busy ? 'Thinking…' : 'Generate'}</button>
    {out && <pre className="out">{out}</pre>}</div></>
}

function Profile({ onOut }: any) {
  const { profile, saveProfile } = useD(); const [p, setP] = useState(profile), [th, setTh] = useState(localStorage.getItem('uo:theme') || 'dark')
  const F = (k: string, l: string) => <input placeholder={l} value={p[k] || ''} onChange={e => setP({ ...p, [k]: e.target.value })} />
  const theme = (t: string) => { setTh(t); localStorage.setItem('uo:theme', t); document.documentElement.dataset.theme = t }
  return <><h2>Profile & Settings</h2><div className="glass form col">
    <div className="avatar">{(p.full_name || '?')[0]}</div>{F('full_name', 'Name')}{F('university', 'University')}{F('major', 'Major')}{F('year', 'Study year')}{F('city', 'City')}
    <label className="row"><input type="checkbox" checked={!!p.notifications} onChange={e => setP({ ...p, notifications: e.target.checked })} />Notifications</label>
    <div className="chips">{['dark', 'light'].map(t => <button key={t} className={'chip ' + (th === t ? 'on' : '')} onClick={() => theme(t)}>{t} mode</button>)}</div>
    <button className="btn" onClick={() => saveProfile(p)}>Save changes</button><button className="btn ghost" onClick={onOut}><LogOut size={16} />Log out</button></div></>
}

const NAV: [string, string, any][] = [['dash', 'Overview', LayoutDashboard], ['tasks', 'Tasks', CheckSquare], ['calendar', 'Calendar', CalendarDays], ['courses', 'Courses', BookOpen], ['connect', 'Connect', MessagesSquare], ['ai', 'AI', Sparkles], ['profile', 'Profile', Cog]]
export default function App() {
  const [user, setUser] = useSession(), [page, setPage] = useState('dash')
  if (user === undefined) return null
  if (!user) return <Auth onDemo={() => { const u = { id: 'demo', user_metadata: { full_name: 'Demo Student' } }; localStorage.setItem('uo:demo', JSON.stringify(u)); setUser(u) }} />
  const out = async () => { if (sb) await sb.auth.signOut(); else { localStorage.removeItem('uo:demo'); setUser(null) } }
  return <Data user={user}><div className="shell"><nav className="glass nav"><h1 className="logo">Uni <b>On</b></h1>{NAV.map(([k, l, I]) => <button key={k} className={page === k ? 'on' : ''} onClick={() => setPage(k)}><I size={20} /><span>{l}</span></button>)}</nav>
    <main>{page === 'dash' && <Dashboard go={setPage} />}{page === 'tasks' && <Tasks />}{page === 'calendar' && <Calendar />}{page === 'courses' && <Courses />}{page === 'connect' && <Connect />}{page === 'ai' && <AI />}{page === 'profile' && <Profile onOut={out} />}</main></div></Data>
}
