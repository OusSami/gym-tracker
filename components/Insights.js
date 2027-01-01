import { useState, useEffect } from 'react'
import BodyRecovery from './BodyRecovery'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceDot } from 'recharts'
import { mondayOf, stalledLifts, weekCounts, goalStreak, recovery, legSubRecovery, nutritionVsTraining } from '../lib/insights'

const card = { background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 14, padding: '14px 16px', marginBottom: 14 }
const title = { fontSize: '.62rem', fontWeight: 700, letterSpacing: 1.5, color: 'rgba(255,255,255,0.4)', marginBottom: 10 }

export default function Insights({ sessions, userId }) {
  const [goal, setGoal] = useState(4)
  const [meals, setMeals] = useState(null)
  useEffect(() => {
    if (!userId) return
    const to = new Date(), from = new Date(); from.setDate(from.getDate() - 30)
    const f = d => d.toISOString().split('T')[0]
    fetch(`/api/meals?userId=${userId}&from=${f(from)}&to=${f(to)}`).then(r => r.json()).then(d => setMeals(d.meals || [])).catch(() => {})
  }, [userId])
  const rec = recovery(sessions)
  const nv = meals ? nutritionVsTraining(meals, sessions) : null
  useEffect(() => { try { const g = parseInt(localStorage.getItem('gt_week_goal')); if (g) setGoal(g) } catch (e) {} }, [])
  const changeGoal = d => { const g = Math.min(7, Math.max(1, goal + d)); setGoal(g); try { localStorage.setItem('gt_week_goal', String(g)) } catch (e) {} }

  const weeks = weekCounts(sessions, 12)
  const streak = goalStreak(weeks, goal)
  const thisWeek = weeks[weeks.length - 1]
  const stalled = stalledLifts(sessions, 3).slice(0, 6)

  return (
    <>
      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div style={{ ...title, marginBottom: 0 }}>CONSISTENCY</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '.72rem', color: 'rgba(255,255,255,0.5)' }}>
            Goal
            <button onClick={() => changeGoal(-1)} style={{ width: 22, height: 22, borderRadius: 6, background: 'rgba(255,255,255,0.06)', border: 'none', color: '#fff', cursor: 'pointer' }}>-</button>
            <b style={{ color: '#fff' }}>{goal}/wk</b>
            <button onClick={() => changeGoal(1)} style={{ width: 22, height: 22, borderRadius: 6, background: 'rgba(255,255,255,0.06)', border: 'none', color: '#fff', cursor: 'pointer' }}>+</button>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 18, marginBottom: 12 }}>
          <div><div className="bb" style={{ fontSize: '1.8rem', color: 'var(--accent)', lineHeight: 1 }}>{streak}</div><div style={{ fontSize: '.65rem', color: 'rgba(255,255,255,0.4)' }}>WEEK STREAK</div></div>
          <div><div className="bb" style={{ fontSize: '1.8rem', lineHeight: 1 }}>{thisWeek.count}/{goal}</div><div style={{ fontSize: '.65rem', color: 'rgba(255,255,255,0.4)' }}>THIS WEEK</div></div>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {weeks.map(w => (
            <div key={w.monday} style={{ display: 'flex', flexDirection: 'column', gap: 3, flex: 1 }}>
              {w.days.map(d => <div key={d.date} style={{ aspectRatio: '1', borderRadius: 3, background: d.on ? 'var(--accent)' : 'rgba(255,255,255,0.07)' }} />)}
            </div>
          ))}
        </div>
        <div style={{ fontSize: '.6rem', color: 'rgba(255,255,255,0.3)', marginTop: 6 }}>Last 12 weeks · Mon to Sun</div>
      </div>

      <div style={card}>
        <div style={title}>MUSCLE RECOVERY</div>
        <BodyRecovery rec={[...rec, ...legSubRecovery(sessions)]} sessions={sessions} />
      </div>

      {nv && (nv.training || nv.rest) && (
        <div style={card}>
          <div style={title}>FOOD VS TRAINING · LAST 30 DAYS</div>
          <div style={{ display: 'flex', gap: 10 }}>
            {[['Training days', nv.training], ['Rest days', nv.rest]].map(([l, v]) => (
              <div key={l} style={{ flex: 1, padding: '10px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: 12 }}>
                <div style={{ fontSize: '.65rem', color: 'rgba(255,255,255,0.4)', marginBottom: 4 }}>{l}</div>
                {v ? (<><div className="bb" style={{ fontSize: '1.4rem', lineHeight: 1 }}>{v.cal} <span style={{ fontSize: '.7rem', color: 'rgba(255,255,255,0.4)' }}>kcal</span></div>
                  <div style={{ fontSize: '.74rem', color: 'var(--accent)', marginTop: 3 }}>{v.pro} g protein</div>
                  <div style={{ fontSize: '.6rem', color: 'rgba(255,255,255,0.3)', marginTop: 2 }}>{v.n} logged days</div></>) : <div style={{ fontSize: '.75rem', color: 'rgba(255,255,255,0.3)' }}>No data</div>}
              </div>
            ))}
          </div>
          {nv.training && nv.rest && nv.training.cal < nv.rest.cal && (
            <div style={{ fontSize: '.7rem', color: '#f59e0b', marginTop: 8 }}>You eat less on training days than rest days. Fuel your workouts.</div>
          )}
        </div>
      )}

      {stalled.length > 0 && (
        <div style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <div style={title}>STALLED LIFTS</div>
            <a href="/check-weights" style={{ fontSize: '.66rem', fontWeight: 700, color: 'var(--accent)', textDecoration: 'none' }}>Check logged weights ›</a>
          </div>
          {stalled.map(s => {
            const wt = x => !x ? '-' : (x.w > 0 ? x.w + ' kg × ' + x.r : x.r + ' reps')
            const hot = s.n >= 10
            const col = hot ? '#ef4444' : '#f59e0b'
            const ser = s.series || []
            const mx = Math.max(...ser.map(p => p.v), 0)
            const bestPt = ser.find(p => p.v === mx)
            const fd = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
            const showHeavy = s.heavy && s.best && s.heavy.w > s.best.w
            return (
              <div key={s.name} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '10px 12px', marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: '.84rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.name}</div>
                  <div style={{ fontSize: '.64rem', fontWeight: 800, padding: '3px 9px', borderRadius: 10, background: hot ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.15)', color: col, whiteSpace: 'nowrap' }}>{s.n} sessions flat</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
                  <div style={{ flex: 1, display: 'grid', gridTemplateColumns: showHeavy ? '1fr 1fr 1fr' : '1fr 1fr', gap: 6 }}>
                    {[['BEST SET', wt(s.best), 'var(--accent)'], ...(showHeavy ? [['HEAVIEST', wt(s.heavy), '#fff']] : []), ['LAST TIME', wt(s.last), '#fff']].map(([l, v, c]) => (
                      <div key={l}>
                        <div style={{ fontSize: '.5rem', letterSpacing: 1, color: 'rgba(255,255,255,0.4)', marginBottom: 2 }}>{l}</div>
                        <div style={{ fontSize: '.78rem', fontWeight: 700, color: c }}>{v}</div>
                      </div>
                    ))}
                  </div>
                </div>
                {ser.length > 1 && (
                  <div style={{ height: 78, marginTop: 6 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={ser} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
                        <XAxis dataKey="d" hide />
                        <YAxis hide domain={['dataMin - 3', 'dataMax + 3']} />
                        <Tooltip cursor={{ stroke: 'rgba(255,255,255,0.25)' }} content={({ active, payload }) => {
                          if (!active || !payload || !payload.length) return null
                          const p = payload[0].payload
                          return (
                            <div style={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 8, padding: '8px 12px', fontSize: 12 }}>
                              <div style={{ color: '#888', fontSize: 11, marginBottom: 3 }}>{fd(p.d)}</div>
                              <div style={{ fontWeight: 700 }}>{p.w > 0 ? p.w + ' kg × ' + p.r : p.r + ' reps'}</div>
                              {p.w > 0 && <div style={{ color: '#888', fontSize: 11 }}>est. 1RM {Math.round(p.v)} kg</div>}
                            </div>
                          )
                        }} />
                        <Line type="monotone" dataKey="v" stroke={col} strokeWidth={2} dot={{ r: 2.5, fill: col, strokeWidth: 0 }} activeDot={{ r: 5, fill: '#fff' }} />
                        {bestPt && <ReferenceDot x={bestPt.d} y={bestPt.v} r={4} fill="#fff" stroke="var(--accent)" strokeWidth={2} />}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
                <div style={{ fontSize: '.66rem', color: 'rgba(255,255,255,0.5)', marginTop: 7 }}>
                  {hot ? 'Time to change it: swap the variation or take a deload week.' : s.best && s.best.w > 0 ? 'Try ' + (Math.round((s.best.w + 2.5) * 10) / 10) + ' kg for ' + Math.max(4, s.best.r - 2) + ' reps, or add 1 rep to your last set.' : 'Add 2 reps to your best set.'}
                  {s.bestDate ? ' Best set was on ' + new Date(s.bestDate + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + '.' : ''}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}
