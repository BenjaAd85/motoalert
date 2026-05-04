'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Mode = 'sign_in' | 'sign_up'

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>('sign_in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setMessage(null)

    const supabase = createClient()

    if (mode === 'sign_up') {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { display_name: displayName || 'Rider' } },
      })
      if (error) {
        setMessage({ type: 'error', text: error.message })
      } else {
        setMessage({
          type: 'success',
          text: 'Check your email to confirm your account, then sign in.',
        })
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) {
        setMessage({ type: 'error', text: error.message })
      } else {
        window.location.href = '/map'
      }
    }

    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-hud-bg flex flex-col items-center justify-center px-4">
      {/* Logo */}
      <div className="mb-10 text-center">
        <div className="text-6xl mb-4 text-hud-primary font-mono">⬡</div>
        <h1 className="text-hud-text text-3xl font-bold tracking-[0.2em] uppercase">MotoAlert</h1>
        <p className="text-hud-text-dim font-mono text-xs mt-2 tracking-[0.25em] uppercase">
          Tactical Hazard Intelligence
        </p>
      </div>

      <div className="w-full max-w-sm bg-hud-surface border border-hud-border rounded-xl p-6 shadow-2xl">
        {/* Tabs */}
        <div className="flex rounded-lg bg-hud-card border border-hud-border p-1 mb-6 gap-1">
          {(['sign_in', 'sign_up'] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => { setMode(m); setMessage(null) }}
              className={`flex-1 py-2 rounded-md text-xs font-bold tracking-[0.15em] uppercase transition-all ${
                mode === m
                  ? 'bg-hud-primary text-hud-bg'
                  : 'text-hud-text-dim hover:text-hud-text'
              }`}
            >
              {m === 'sign_in' ? 'Sign In' : 'Enlist'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'sign_up' && (
            <div>
              <label className="text-hud-text-dim font-mono text-xs uppercase tracking-[0.2em] mb-1.5 block">
                Rider Callsign
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. FastMoto42"
                className="w-full bg-hud-card text-hud-text placeholder-hud-text-muted rounded-lg px-4 py-3 border border-hud-border focus:border-hud-primary/60 outline-none text-sm font-hud"
              />
            </div>
          )}

          <div>
            <label className="text-hud-text-dim font-mono text-xs uppercase tracking-[0.2em] mb-1.5 block">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rider@domain.com"
              autoComplete="email"
              className="w-full bg-hud-card text-hud-text placeholder-hud-text-muted rounded-lg px-4 py-3 border border-hud-border focus:border-hud-primary/60 outline-none text-sm font-hud"
            />
          </div>

          <div>
            <label className="text-hud-text-dim font-mono text-xs uppercase tracking-[0.2em] mb-1.5 block">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete={mode === 'sign_in' ? 'current-password' : 'new-password'}
              minLength={8}
              className="w-full bg-hud-card text-hud-text placeholder-hud-text-muted rounded-lg px-4 py-3 border border-hud-border focus:border-hud-primary/60 outline-none text-sm font-hud"
            />
          </div>

          {message && (
            <div
              className={`rounded-lg p-3 text-xs font-mono tracking-wide ${
                message.type === 'error'
                  ? 'bg-hud-secondary/10 border border-hud-secondary/30 text-hud-secondary'
                  : 'bg-hud-primary/10 border border-hud-primary/30 text-hud-primary'
              }`}
            >
              {message.text}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-lg bg-hud-primary text-hud-bg font-bold text-sm tracking-[0.2em] uppercase transition-all active:scale-95 disabled:opacity-50 mt-2"
          >
            {loading
              ? 'AUTHENTICATING…'
              : mode === 'sign_in'
              ? '◉ DEPLOY TO HUD'
              : '⬡ ENLIST AS RIDER'}
          </button>
        </form>
      </div>

      <p className="text-hud-text-muted font-mono text-xs mt-6 text-center max-w-xs tracking-wide">
        Report hazards responsibly. Check local laws regarding radar detector usage.
      </p>
    </div>
  )
}
