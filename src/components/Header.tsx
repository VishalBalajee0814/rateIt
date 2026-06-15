"use client";

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import supabase from '@/lib/supabase';
import BrandLogo from './BrandLogo';
import Avatar from './Avatar';

export default function Header() {
  const [session, setSession] = useState<Session | null>(null);
  const [profileHref, setProfileHref] = useState('/login');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'dark' | 'light' | null;
    const currentTheme = savedTheme || 'dark';
    setTheme(currentTheme);
    document.documentElement.className = currentTheme;
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('theme', nextTheme);
    document.documentElement.className = nextTheme;
  };

  useEffect(() => {
    const setProfileLink = async (s: Session | null) => {
      setSession(s);
      if (!s?.user) {
        setProfileHref('/login');
        setAvatarUrl(null);
        setUsername(null);
        return;
      }
      const { data } = await supabase.from('profiles').select('username, avatar_url').eq('id', s.user.id).maybeSingle();
      setProfileHref(`/profile/${data?.username || s.user.id}`);
      setAvatarUrl(data?.avatar_url || null);
      setUsername(data?.username || s.user.email || 'User');
    };

    const get = async () => {
      const { data } = await supabase.auth.getSession();
      await setProfileLink(data.session);
    };
    get();
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      void setProfileLink(s);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <header className="glass-nav sticky top-0 z-40 w-full px-4">
      <div className="mx-auto flex h-16 max-w-5xl items-center gap-4">
        <BrandLogo />

        <div className="ml-auto flex items-center gap-4">
          <button 
            type="button" 
            onClick={toggleTheme} 
            className="theme-toggle-btn" 
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? (
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="4"/>
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
              </svg>
            ) : (
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>
              </svg>
            )}
          </button>
          <Link href="/upload" className="purple-button px-4 py-2 text-sm">
            <span aria-hidden="true">+</span> Post
          </Link>
          {session ? (
            <Link href={profileHref} className="flex items-center gap-2 transition hover:opacity-90" aria-label="View profile">
              <Avatar username={username} url={avatarUrl} className="h-8 w-8 text-[10px]" />
              <span className="hidden text-sm font-medium text-[#888] transition-colors hover:text-white sm:inline">
                Profile
              </span>
            </Link>
          ) : (
            <Link href="/login" className="hidden text-sm font-medium text-[#888] transition-colors hover:text-white sm:inline">
              Log in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
