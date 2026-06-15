"use client";

import { useEffect, useState } from 'react';
import supabase from '@/lib/supabase';
import Header from '@/components/Header';
import PostCard, { type RatePost } from '@/components/PostCard';
import BottomNav from '@/components/BottomNav';

export default function Home() {
  const [niche, setNiche] = useState('all');
  const [posts, setPosts] = useState<RatePost[]>([]);

  const niches = ['all', 'outfit', 'room', 'playlist', 'food', 'hustle'];

  useEffect(() => {
    const load = async () => {
      let query = supabase.from('posts').select('*, profiles(username, avatar_url), ratings(score)').order('created_at', { ascending: false });
      if (niche !== 'all') query = query.eq('niche', niche);
      const { data } = await query;
      
      const formatted = (data || []).map((post: any) => {
        const rList = post.ratings || [];
        const count = rList.length;
        const avg = count ? rList.reduce((sum: number, r: any) => sum + (r.score || 0), 0) / count : 0;
        return {
          ...post,
          avg_rating: avg,
          rating_count: count
        };
      });
      setPosts(formatted);
    };
    load();
  }, [niche]);

  return (
    <div className="premium-shell pb-24">
      <Header />
      <main className="mx-auto w-full max-w-feed px-4 pt-8">
        <section className="fade-up mb-8 text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-400 mb-4">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-pulse" />
            RateIt Ecosystem
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400">
            Rate the world beautifully.
          </h1>
          <p className="mt-3 text-base text-[#888] max-w-xl leading-relaxed">
            Bring the taste, get the score. Discover and rate curated outfits, rooms, playlists, plates, and side projects in public.
          </p>
        </section>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-3 pt-1">
          {niches.map((item) => (
            <button key={item} onClick={() => setNiche(item)} className={`niche-tab ${niche === item ? 'niche-tab-active' : 'niche-tab-inactive'}`}>
              {item}
            </button>
          ))}
        </div>

        <div className="my-4 flex flex-col gap-5">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
          {posts.length === 0 && (
            <div className="fade-up rounded-[2rem] border border-[#222] bg-[#111] px-6 py-14 text-center">
              <div className="ghost-empty">
                <svg className="h-10 w-10" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M5 21V9a7 7 0 0 1 14 0v12l-3-2-2.5 2-2.5-2-3 2-3-2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                  <path d="M9 10h.01M15 10h.01M9.5 15c1.4 1 3.6 1 5 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </div>
              <h2 className="mt-6 text-xl font-bold text-white">Nothing here yet</h2>
              <p className="mt-2 text-sm text-[#666]">Be the first to post</p>
              <a href="/upload" className="purple-button mt-6 px-5 py-3">Create Post</a>
            </div>
          )}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
