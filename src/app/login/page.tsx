"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import supabase from '@/lib/supabase';
import BrandLogo from '@/components/BrandLogo';

type AuthMode = 'signin' | 'signup';

function cleanUsername(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const onAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg('');

    if (mode === 'signin') {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (error) {
        setMsg(error.message);
        return;
      }
      router.push(`/profile/${data.user.id}`);
      return;
    }

    const handle = cleanUsername(username);
    if (handle.length < 3) {
      setLoading(false);
      setMsg('Choose a username with at least 3 letters or numbers.');
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username: handle },
      },
    });

    if (error || !data.user) {
      setLoading(false);
      setMsg(error?.message || 'Could not create account.');
      return;
    }

    const { error: profileError } = await supabase.from('profiles').upsert({
      id: data.user.id,
      username: handle,
      bio,
    });

    setLoading(false);
    if (profileError) {
      setMsg(profileError.message);
      return;
    }

    if (data.session) {
      router.push(`/profile/${handle}`);
    } else {
      setMsg('Account created. Check your email to confirm it, then sign in.');
      setMode('signin');
    }
  };

  return (
    <div className="premium-shell flex min-h-screen items-center justify-center px-4 py-10">
      <div className="fade-up w-full max-w-md rounded-3xl border border-[#222] bg-[rgba(255,255,255,0.03)] p-8 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-12">
        <div className="mb-8 flex justify-center">
          <BrandLogo centered />
        </div>
        <h1 className="mb-2 text-center text-[32px] font-bold text-white">{mode === 'signin' ? 'Welcome back' : 'Create profile'}</h1>
        <p className="mb-7 text-center text-sm text-[#888]">
          {mode === 'signin' ? 'Sign in to rate what matters.' : 'Claim your handle and start getting feedback.'}
        </p>

        <div className="mb-4 grid grid-cols-2 rounded-full border border-[#222] bg-[#111] p-1">
          <button type="button" onClick={() => setMode('signin')} className={`rounded-full py-2 text-sm font-semibold transition ${mode === 'signin' ? 'bg-white text-black' : 'text-[#666] hover:text-white'}`}>
            Sign in
          </button>
          <button type="button" onClick={() => setMode('signup')} className={`rounded-full py-2 text-sm font-semibold transition ${mode === 'signup' ? 'bg-white text-black' : 'text-[#666] hover:text-white'}`}>
            Sign up
          </button>
        </div>

        <form onSubmit={onAuth} className="flex flex-col gap-3">
          {mode === 'signup' && (
            <>
              <input value={username} onChange={(e) => setUsername(cleanUsername(e.target.value))} placeholder="Username" className="premium-input" />
              <textarea value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Short bio" className="premium-input min-h-24 resize-none" />
            </>
          )}
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" type="email" className="premium-input" />
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder="Password" className="premium-input" />
          <button disabled={loading} className="purple-button w-full py-3 disabled:cursor-not-allowed disabled:opacity-60">
            {loading ? 'Working...' : mode === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        {msg && <div className="mt-3 text-sm text-[#888888]">{msg}</div>}
        <p className="mt-7 text-center text-sm text-[#666]">
          {mode === 'signin' ? "Don't have an account?" : 'Already have an account?'}{' '}
          <button type="button" onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')} className="font-semibold text-[#8B5CF6]">
            {mode === 'signin' ? 'Sign up' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  );
}
