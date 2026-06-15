"use client";

import React from 'react';

export default function Avatar({ username, url, className }: { username?: string | null; url?: string | null; className?: string }) {
  const initials = username
    ? username
        .split(' ')
        .map((s) => s[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '?';

  const gradient = 'linear-gradient(135deg,#7c3aed,#06b6d4)';

  return (
    <div className={`flex shrink-0 items-center justify-center rounded-full p-[2px] font-semibold text-white shadow-[0_0_24px_rgba(139,92,246,0.18)] ${className || 'h-12 w-12 text-sm'}`} style={{ background: gradient }}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={username || 'User avatar'} className="h-full w-full rounded-full object-cover" />
      ) : (
        <span className="grid h-full w-full place-items-center rounded-full bg-[#151515]">{initials}</span>
      )}
    </div>
  );
}
