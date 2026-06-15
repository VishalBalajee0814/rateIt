"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import supabase from '@/lib/supabase';

function HomeIcon({ active }: { active: boolean }) {
  return (
    <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3 10.7 12 3l9 7.7V21h-6v-6H9v6H3V10.7Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" fill={active ? 'currentColor' : 'none'} />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function ProfileIcon({ active }: { active: boolean }) {
  return (
    <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 21a7.5 7.5 0 0 1 15 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill={active ? 'currentColor' : 'none'} />
    </svg>
  );
}

export default function BottomNav() {
  const pathname = usePathname();
  const profileActive = pathname.startsWith('/profile');
  const [profileHref, setProfileHref] = useState('/login');

  useEffect(() => {
    const load = async () => {
      const { data: authData } = await supabase.auth.getSession();
      const user = authData.session?.user;
      if (!user) {
        setProfileHref('/login');
        return;
      }
      const { data } = await supabase.from('profiles').select('username').eq('id', user.id).maybeSingle();
      setProfileHref(`/profile/${data?.username || user.id}`);
    };
    load();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      void load();
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <nav className="floating-dock" aria-label="Primary">
      <Link href="/" className={`transition-colors duration-200 ${pathname === '/' ? 'text-[#818cf8]' : 'text-gray-400 hover:text-[var(--text-primary)]'}`} aria-label="Home">
        <HomeIcon active={pathname === '/'} />
      </Link>
      <Link href="/upload" className="purple-button h-12 w-12 p-0 rounded-full flex items-center justify-center" aria-label="Create post">
        <PlusIcon />
      </Link>
      <Link href={profileHref} className={`transition-colors duration-200 ${profileActive ? 'text-[#818cf8]' : 'text-gray-400 hover:text-[var(--text-primary)]'}`} aria-label="Profile">
        <ProfileIcon active={profileActive} />
      </Link>
    </nav>
  );
}
