'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

const FEATURES = [
  { icon: '⚔️', label: 'Arena Battles', desc: 'Real-time typing duels against players worldwide', color: '#00d4ff' },
  { icon: '🗺️', label: 'Story Adventure', desc: 'Story-driven challenges across fantasy realms', color: '#a855f7' },
  { icon: '🏆', label: 'Leaderboards', desc: 'Climb global rankings and earn legendary titles', color: '#ffd700' },
  { icon: '🤖', label: 'AI Coach', desc: 'Personalised lessons that adapt to your weaknesses', color: '#22ff66' },
  { icon: '⚡', label: 'Power-ups', desc: 'Boost your typing power with epic collectible items', color: '#ff6b35' },
  { icon: '👥', label: 'Guilds & Chat', desc: 'Team up, chat, and conquer together', color: '#f472b6' },
];

const STATS = [
  { value: '12,847', label: 'Active Players', color: '#00d4ff' },
  { value: '89.2K', label: 'Battles Fought', color: '#ffd700' },
  { value: '4.9M', label: 'Keys Pressed', color: '#22ff66' },
];

const DEMO_WORDS = 'the quick brown fox jumps over the lazy dog and types at the speed of light';

export default function HomePage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [typed, setTyped] = useState('');
  const [demoActive, setDemoActive] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const localParticles: { x: number; y: number; vx: number; vy: number; size: number; alpha: number }[] = [];
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      localParticles.length = 0;
      for (let i = 0; i < 100; i++) {
        localParticles.push({
          x: Math.random() * canvas.width, y: Math.random() * canvas.height,
          vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4,
          size: 1 + Math.random() * 1.5, alpha: 0.15 + Math.random() * 0.3,
        });
      }
    };
    resize();
    window.addEventListener('resize', resize);
    let animId: number;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of localParticles) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0,212,255,${p.alpha})`;
        ctx.fill();
      }
      animId = requestAnimationFrame(animate);
    };
    animate();
    return () => { cancelAnimationFrame(animId); window.removeEventListener('resize', resize); };
  }, []);

  const handleKey = (e: React.KeyboardEvent) => {
    if (!demoActive) return;
    const expected = DEMO_WORDS[typed.length];
    if (e.key === expected) setTyped(t => t + e.key);
    else if (e.key === 'Backspace') setTyped(t => t.slice(0, -1));
  };

  return (
    <main
      style={{ background: 'linear-gradient(135deg,#06061a 0%,#0a0a1f 50%,#06061a 100%)', minHeight: '100vh', fontFamily: "'Inter',system-ui,sans-serif", color: '#e8e8f0', overflowX: 'hidden' }}
      onKeyDown={handleKey}
      tabIndex={0}
      aria-label="TypingKing home"
    >
      {/* Particle canvas */}
      <canvas ref={canvasRef} style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }} aria-hidden="true" />

      {/* Ambient glows */}
      <div aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse 60% 40% at 20% 20%,rgba(0,212,255,0.06) 0%,transparent 70%), radial-gradient(ellipse 50% 40% at 80% 70%,rgba(124,58,237,0.06) 0%,transparent 70%)' }} />

      {/* NAV */}
      <nav style={{ position: 'relative', zIndex: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem 2rem', borderBottom: '1px solid rgba(255,255,255,0.05)', backdropFilter: 'blur(12px)', background: 'rgba(6,6,26,0.7)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <rect x="2" y="8" width="28" height="18" rx="3" stroke="#00d4ff" strokeWidth="1.5" fill="rgba(0,212,255,0.07)" />
            <rect x="5" y="11" width="4" height="2" rx="0.5" fill="#00d4ff" opacity="0.8" />
            <rect x="10" y="11" width="4" height="2" rx="0.5" fill="#7c3aed" opacity="0.8" />
            <rect x="15" y="11" width="4" height="2" rx="0.5" fill="#ffd700" opacity="0.8" />
            <rect x="20" y="11" width="4" height="2" rx="0.5" fill="#22ff66" opacity="0.8" />
            <rect x="5" y="15" width="4" height="2" rx="0.5" fill="#7c3aed" opacity="0.8" />
            <rect x="10" y="15" width="4" height="2" rx="0.5" fill="#ffd700" opacity="0.8" />
            <rect x="15" y="15" width="4" height="2" rx="0.5" fill="#00d4ff" opacity="0.8" />
            <rect x="20" y="15" width="4" height="2" rx="0.5" fill="#ff3366" opacity="0.8" />
            <rect x="7" y="19" width="18" height="2" rx="0.5" fill="#00d4ff" opacity="0.5" />
          </svg>
          <span style={{ fontWeight: 800, fontSize: '1.25rem', background: 'linear-gradient(90deg,#00d4ff,#a855f7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            TypingKing
          </span>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <Link href="/login" style={{ color: '#a0a0c0', textDecoration: 'none', fontWeight: 500, fontSize: '0.9rem', transition: 'color 0.2s' }}>
            Sign In
          </Link>
          <Link href="/register" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1.25rem', background: 'linear-gradient(135deg,#00d4ff,#0099cc)', color: '#06061a', fontWeight: 700, fontSize: '0.9rem', borderRadius: '0.5rem', textDecoration: 'none', transition: 'box-shadow 0.2s,transform 0.2s' }}
            onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.boxShadow = '0 0 20px rgba(0,212,255,0.5)'; (e.currentTarget as HTMLAnchorElement).style.transform = 'translateY(-1px)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.boxShadow = 'none'; (e.currentTarget as HTMLAnchorElement).style.transform = 'none'; }}>
            Get Started
          </Link>
        </div>
      </nav>

      {/* HERO */}
      <section style={{ position: 'relative', zIndex: 5, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '5rem 1.5rem 4rem' }}>
        {/* Badge */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 1rem', background: 'rgba(0,212,255,0.08)', border: '1px solid rgba(0,212,255,0.2)', borderRadius: '999px', fontSize: '0.8rem', color: '#00d4ff', marginBottom: '1.5rem', backdropFilter: 'blur(8px)' }}>
          <span>🚀</span> The #1 Typing Battle Arena
        </div>

        <h1 style={{ fontSize: 'clamp(2.8rem,7vw,5.5rem)', fontWeight: 900, lineHeight: 1.05, marginBottom: '1.25rem', letterSpacing: '-0.03em' }}>
          <span style={{ display: 'block', background: 'linear-gradient(135deg,#ffffff 0%,#a0c4ff 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Master the</span>
          <span style={{ display: 'block', background: 'linear-gradient(135deg,#00d4ff 0%,#a855f7 50%,#ffd700 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Keyboard.</span>
          <span style={{ display: 'block', background: 'linear-gradient(135deg,#ffffff 0%,#a0c4ff 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Conquer the</span>
          <span style={{ display: 'block', background: 'linear-gradient(135deg,#ffd700 0%,#ff6b35 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Arena.</span>
        </h1>

        <p style={{ fontSize: 'clamp(1rem,2vw,1.2rem)', color: '#8888aa', maxWidth: '42rem', marginBottom: '2.5rem', lineHeight: 1.7 }}>
          Real-time multiplayer typing battles, AI coaching, story adventures, and epic leaderboards — all in one beautifully crafted platform.
        </p>

        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center', marginBottom: '4rem' }}>
          <Link href="/register"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.9rem 2rem', background: 'linear-gradient(135deg,#00d4ff,#0077aa)', color: '#06061a', fontWeight: 700, fontSize: '1rem', borderRadius: '0.625rem', textDecoration: 'none', boxShadow: '0 0 30px rgba(0,212,255,0.3),0 4px 20px rgba(0,0,0,0.4)', transition: 'all 0.2s' }}
            onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.boxShadow = '0 0 50px rgba(0,212,255,0.5),0 6px 30px rgba(0,0,0,0.5)'; (e.currentTarget as HTMLAnchorElement).style.transform = 'translateY(-2px)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.boxShadow = '0 0 30px rgba(0,212,255,0.3),0 4px 20px rgba(0,0,0,0.4)'; (e.currentTarget as HTMLAnchorElement).style.transform = 'none'; }}>
            ⚔️ Start Your Quest
          </Link>
          <Link href="/login"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.9rem 2rem', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.12)', color: '#e0e0f0', fontWeight: 600, fontSize: '1rem', borderRadius: '0.625rem', textDecoration: 'none', backdropFilter: 'blur(8px)', transition: 'all 0.2s' }}
            onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(255,255,255,0.08)'; (e.currentTarget as HTMLAnchorElement).style.transform = 'translateY(-1px)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(255,255,255,0.04)'; (e.currentTarget as HTMLAnchorElement).style.transform = 'none'; }}>
            Sign In →
          </Link>
        </div>

        {/* LIVE TYPING DEMO */}
        <div style={{ width: '100%', maxWidth: '700px', marginBottom: '5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem', padding: '0 0.25rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#8888aa', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Try it live ↓</span>
            {demoActive && (
              <span style={{ fontSize: '0.75rem', color: '#00d4ff' }}>
                WPM: {Math.round((typed.split(' ').length / Math.max(1, typed.length / 5)) * 60)} · {typed.length}/{DEMO_WORDS.length} chars
              </span>
            )}
          </div>
          <div
            role="textbox"
            aria-label="Live typing demo"
            tabIndex={0}
            onClick={() => setDemoActive(true)}
            onFocus={() => setDemoActive(true)}
            onBlur={() => setDemoActive(false)}
            style={{ background: 'rgba(10,10,30,0.7)', border: `1px solid ${demoActive ? 'rgba(0,212,255,0.35)' : 'rgba(255,255,255,0.08)'}`, borderRadius: '0.875rem', padding: '1.75rem 2rem', backdropFilter: 'blur(16px)', cursor: 'text', boxShadow: demoActive ? '0 0 0 3px rgba(0,212,255,0.08),0 20px 60px rgba(0,0,0,0.5)' : '0 20px 60px rgba(0,0,0,0.4)', transition: 'all 0.3s', position: 'relative', outline: 'none' }}>
            <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: '1.1rem', lineHeight: 1.9, letterSpacing: '0.02em', display: 'inline', userSelect: 'none' }}>
              {DEMO_WORDS.split('').map((char, i) => {
                const typedChar = typed[i];
                let color = 'rgba(255,255,255,0.2)';
                if (typedChar === char) color = '#e8e8f0';
                if (typedChar && typedChar !== char) color = '#ff3366';
                const isCursor = i === typed.length;
                return (
                  <span key={i} style={{ color, position: 'relative' }}>
                    {isCursor && demoActive && <span style={{ position: 'absolute', left: 0, top: '2px', bottom: '2px', width: '2px', background: '#00d4ff', borderRadius: '1px', boxShadow: '0 0 8px #00d4ff', animation: 'blink 1s step-end infinite' }} />}
                    {char}
                  </span>
                );
              })}
            </div>
            {!demoActive && (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '0.875rem', background: 'rgba(6,6,26,0.5)', backdropFilter: 'blur(2px)' }}>
                <span style={{ color: '#00d4ff', fontSize: '0.9rem', fontWeight: 600 }}>Click here to try typing →</span>
              </div>
            )}
          </div>
        </div>

        {/* STATS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '1px', background: 'rgba(255,255,255,0.06)', borderRadius: '1rem', overflow: 'hidden', width: '100%', maxWidth: '600px', border: '1px solid rgba(255,255,255,0.06)', backdropFilter: 'blur(12px)', marginBottom: '6rem' }}>
          {STATS.map(({ value, label, color }) => (
            <div key={label} style={{ background: 'rgba(10,10,30,0.6)', padding: '1.5rem 1rem', textAlign: 'center' }}>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color, marginBottom: '0.25rem', fontVariantNumeric: 'tabular-nums' }}>{value}</div>
              <div style={{ fontSize: '0.75rem', color: '#6666aa', letterSpacing: '0.05em' }}>{label}</div>
            </div>
          ))}
        </div>

        {/* FEATURES */}
        <div style={{ width: '100%', maxWidth: '900px', marginBottom: '5rem' }}>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.5rem', color: '#fff' }}>Everything you need to become elite</h2>
          <p style={{ color: '#6666aa', marginBottom: '2.5rem', fontSize: '0.95rem' }}>Six powerful modes, one unified platform.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: '1rem' }}>
            {FEATURES.map(({ icon, label, desc, color }) => (
              <div key={label}
                style={{ background: 'rgba(10,10,30,0.6)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '0.875rem', padding: '1.5rem', backdropFilter: 'blur(12px)', transition: 'all 0.25s', cursor: 'default', textAlign: 'left' }}
                onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.border = `1px solid ${color}33`; (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-3px)'; (e.currentTarget as HTMLDivElement).style.boxShadow = `0 10px 40px rgba(0,0,0,0.3),0 0 0 1px ${color}22`; }}
                onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.border = '1px solid rgba(255,255,255,0.06)'; (e.currentTarget as HTMLDivElement).style.transform = 'none'; (e.currentTarget as HTMLDivElement).style.boxShadow = 'none'; }}>
                <div style={{ fontSize: '1.75rem', marginBottom: '0.75rem' }}>{icon}</div>
                <h3 style={{ fontWeight: 700, fontSize: '1rem', color, marginBottom: '0.35rem' }}>{label}</h3>
                <p style={{ fontSize: '0.85rem', color: '#6666aa', lineHeight: 1.6 }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* HOW IT WORKS */}
        <div style={{ width: '100%', maxWidth: '720px', marginBottom: '5rem' }}>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.5rem', color: '#fff' }}>Up and running in seconds</h2>
          <p style={{ color: '#6666aa', marginBottom: '2.5rem', fontSize: '0.95rem' }}>No downloads. No setup. Just type.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: '1.5rem' }}>
            {[
              { step: '01', title: 'Create Account', desc: 'Sign up free in 30 seconds', color: '#00d4ff' },
              { step: '02', title: 'Choose Mode', desc: 'Arena, story, practice, or AI coach', color: '#a855f7' },
              { step: '03', title: 'Start Typing', desc: 'Real-time battles start immediately', color: '#ffd700' },
              { step: '04', title: 'Rank Up', desc: 'Climb leaderboards and earn rewards', color: '#22ff66' },
            ].map(({ step, title, desc, color }) => (
              <div key={step} style={{ textAlign: 'left' }}>
                <div style={{ fontSize: '0.7rem', letterSpacing: '0.15em', color, fontWeight: 700, marginBottom: '0.5rem' }}>{step}</div>
                <div style={{ width: '100%', height: '1px', background: `linear-gradient(90deg,${color}66,transparent)`, marginBottom: '0.75rem' }} />
                <h3 style={{ fontWeight: 700, fontSize: '0.95rem', color: '#e0e0f0', marginBottom: '0.25rem' }}>{title}</h3>
                <p style={{ fontSize: '0.82rem', color: '#6666aa', lineHeight: 1.5 }}>{desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA BANNER */}
        <div style={{ width: '100%', maxWidth: '800px', background: 'linear-gradient(135deg,rgba(0,212,255,0.08) 0%,rgba(124,58,237,0.08) 100%)', border: '1px solid rgba(0,212,255,0.15)', borderRadius: '1.25rem', padding: '3rem 2rem', backdropFilter: 'blur(16px)', marginBottom: '4rem', position: 'relative', overflow: 'hidden' }}>
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 50% 50% at 50% 50%,rgba(0,212,255,0.04) 0%,transparent 70%)', pointerEvents: 'none' }} />
          <h2 style={{ fontSize: 'clamp(1.5rem,4vw,2.25rem)', fontWeight: 800, marginBottom: '0.75rem', background: 'linear-gradient(135deg,#fff,#a0c4ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Ready to become a Typing King?
          </h2>
          <p style={{ color: '#8888aa', marginBottom: '2rem', fontSize: '0.95rem' }}>Join 12,000+ players. Free forever. No credit card required.</p>
          <Link href="/register"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.9rem 2.5rem', background: 'linear-gradient(135deg,#00d4ff,#0077aa)', color: '#06061a', fontWeight: 700, fontSize: '1rem', borderRadius: '0.625rem', textDecoration: 'none', boxShadow: '0 0 40px rgba(0,212,255,0.35)', transition: 'all 0.2s' }}
            onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.transform = 'translateY(-2px)'; (e.currentTarget as HTMLAnchorElement).style.boxShadow = '0 0 60px rgba(0,212,255,0.5)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.transform = 'none'; (e.currentTarget as HTMLAnchorElement).style.boxShadow = '0 0 40px rgba(0,212,255,0.35)'; }}>
            🚀 Create Free Account
          </Link>
        </div>

      </section>

      {/* FOOTER */}
      <footer style={{ position: 'relative', zIndex: 5, borderTop: '1px solid rgba(255,255,255,0.05)', padding: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', background: 'rgba(6,6,26,0.6)', backdropFilter: 'blur(12px)' }}>
        <span style={{ fontWeight: 800, background: 'linear-gradient(90deg,#00d4ff,#a855f7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>TypingKing</span>
        <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.85rem', color: '#6666aa' }}>
          <Link href="/register" style={{ color: '#6666aa', textDecoration: 'none' }}>Register</Link>
          <Link href="/login" style={{ color: '#6666aa', textDecoration: 'none' }}>Login</Link>
          <Link href="/leaderboard" style={{ color: '#6666aa', textDecoration: 'none' }}>Leaderboard</Link>
        </div>
        <span style={{ fontSize: '0.8rem', color: '#4444aa' }}>© 2026 TypingKing · All rights reserved</span>
      </footer>

      {/* Blink cursor animation */}
      <style>{`@keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }`}</style>
    </main>
  );
}
