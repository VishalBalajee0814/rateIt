"use client";

import Link from 'next/link';
import React, { useState, useEffect } from 'react';
import Avatar from './Avatar';
import Stars from './Stars';
import supabase from '@/lib/supabase';

export type ProfileSummary = {
  id?: string;
  username?: string | null;
  avatar_url?: string | null;
  bio?: string | null;
};

export type RatePost = {
  id: string;
  user_id: string;
  created_at: string;
  niche: string;
  title: string;
  description?: string | null;
  media_url?: string | null;
  avg_rating?: number | null;
  rating_count?: number | null;
  like_count?: number | null;
  comment_count?: number | null;
  profiles?: ProfileSummary | null;
};

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} aria-hidden="true">
      <path d="M20.8 5.6a5.2 5.2 0 0 0-7.4 0L12 7l-1.4-1.4a5.2 5.2 0 1 0-7.4 7.4L12 21.6l8.8-8.6a5.2 5.2 0 0 0 0-7.4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function CommentIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.6-5A8.5 8.5 0 1 1 21 11.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m22 2-7 20-4-9-9-4 20-7Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function SparklesIcon() {
  return (
    <svg className="h-3.5 w-3.5 text-[#a78bfa]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2M10 11v6M14 11v6" />
    </svg>
  );
}


export default function PostCard({ post }: { post: RatePost }) {
  const [avg, setAvg] = useState(post.avg_rating || 0);
  const [count, setCount] = useState(post.rating_count || 0);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(post.like_count || 0);
  const [comment, setComment] = useState('');
  const [commentCount, setCommentCount] = useState(post.comment_count || 0);
  const [msg, setMsg] = useState('');

  // New interactive states
  const [userRating, setUserRating] = useState<number | null>(null);
  const [showComments, setShowComments] = useState(false);
  const [commentsList, setCommentsList] = useState<any[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);

  const [showAiAnalysis, setShowAiAnalysis] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<any | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const profileHref = `/profile/${post.profiles?.username || post.user_id}`;


  const fetchComments = async () => {
    setLoadingComments(true);
    const { data, error } = await supabase
      .from('comments')
      .select('*, profiles(username, avatar_url)')
      .eq('post_id', post.id)
      .order('created_at', { ascending: true });
    if (!error && data) {
      setCommentsList(data);
    }
    setLoadingComments(false);
  };

  const fetchAiAnalysis = async () => {
    setLoadingAi(true);
    setAiError(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      if (!token) {
        setAiError('User session not found.');
        setLoadingAi(false);
        return;
      }

      const res = await fetch('/api/analyze-post', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          postId: post.id,
          accessToken: token,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || 'Failed to analyze feedback.');
      } else {
        setAiAnalysis(data.analysis);
      }
    } catch (err: any) {
      setAiError(err.message || 'An error occurred during analysis.');
    } finally {
      setLoadingAi(false);
    }
  };

  const toggleAiAnalysis = () => {
    const nextShow = !showAiAnalysis;
    setShowAiAnalysis(nextShow);
    if (nextShow && !aiAnalysis) {
      fetchAiAnalysis();
    }
  };

  const onDeletePost = async () => {
    if (!window.confirm('Are you sure you want to delete this post? This action cannot be undone.')) {
      return;
    }

    setDeleting(true);
    setMsg('Deleting post...');

    try {
      // 1. Delete engagements to prevent foreign key constraints
      await Promise.all([
        supabase.from('likes').delete().eq('post_id', post.id),
        supabase.from('comments').delete().eq('post_id', post.id),
        supabase.from('ratings').delete().eq('post_id', post.id),
      ]);

      // 2. Clean up storage media if present
      if (post.media_url) {
        const parts = post.media_url.split('/public/post-media/');
        if (parts.length > 1) {
          const filePath = parts[1];
          await supabase.storage.from('post-media').remove([filePath]);
        }
      }

      // 3. Delete the post
      const { error } = await supabase.from('posts').delete().eq('id', post.id);

      if (error) {
        setMsg(`Failed to delete post: ${error.message}`);
        setDeleting(false);
      } else {
        setMsg('Post deleted successfully.');
        window.location.reload();
      }
    } catch (err: any) {
      setMsg(`An error occurred: ${err.message}`);
      setDeleting(false);
    }
  };


  // Check active user interactions and dynamic counts on mount
  useEffect(() => {
    let active = true;
    const loadEngagement = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData?.session?.user;

      // 1. Fetch correct count of likes and comments dynamically
      const [likesRes, commentsRes] = await Promise.all([
        supabase.from('likes').select('*', { count: 'exact', head: true }).eq('post_id', post.id),
        supabase.from('comments').select('*', { count: 'exact', head: true }).eq('post_id', post.id)
      ]);

      if (!active) return;
      if (likesRes.count !== null) setLikeCount(likesRes.count);
      if (commentsRes.count !== null) setCommentCount(commentsRes.count);

      // 2. Fetch active user rating and like status
      if (user) {
        setCurrentUser(user);
        const [ratingRes, likeRes] = await Promise.all([
          supabase.from('ratings').select('score').eq('post_id', post.id).eq('user_id', user.id).maybeSingle(),
          supabase.from('likes').select('*').eq('post_id', post.id).eq('user_id', user.id).maybeSingle()
        ]);
        if (!active) return;
        if (ratingRes.data) {
          setUserRating(ratingRes.data.score);
        }
        if (likeRes.data) {
          setLiked(true);
        }
      } else {
        setCurrentUser(null);
      }

    };

    loadEngagement();
    return () => {
      active = false;
    };
  }, [post.id]);

  // Load comments when the list is expanded
  useEffect(() => {
    if (showComments) {
      fetchComments();
    }
  }, [showComments]);

  const onRate = async (score: number) => {
    const { data: session } = await supabase.auth.getSession();
    if (!session?.session?.user) {
      window.location.href = '/login';
      return;
    }
    const user = session.session.user;
    await supabase.from('ratings').upsert({ post_id: post.id, user_id: user.id, score }, { onConflict: 'post_id,user_id' });
    const { data: rows } = await supabase.from('ratings').select('score').eq('post_id', post.id);
    if (rows) {
      const total = rows.reduce((sum: number, row: { score: number | null }) => sum + (row.score || 0), 0);
      const nextCount = rows.length;
      const nextAvg = nextCount ? total / nextCount : 0;
      setAvg(nextAvg);
      setCount(nextCount);
      setUserRating(score);
      await supabase.from('posts').update({ avg_rating: nextAvg, rating_count: nextCount }).eq('id', post.id);
    }
  };

  const onLike = async () => {
    const { data: session } = await supabase.auth.getSession();
    if (!session?.session?.user) {
      window.location.href = '/login';
      return;
    }
    const user = session.session.user;

    if (liked) {
      // Unlike functionality
      const { error } = await supabase.from('likes').delete().eq('post_id', post.id).eq('user_id', user.id);
      if (!error) {
        setLiked(false);
        setLikeCount((current) => Math.max(0, current - 1));
        await supabase.from('posts').update({ like_count: Math.max(0, likeCount - 1) }).eq('id', post.id);
      }
    } else {
      // Like functionality
      const { error } = await supabase.from('likes').upsert({ post_id: post.id, user_id: user.id }, { onConflict: 'post_id,user_id' });
      if (!error) {
        setLiked(true);
        setLikeCount((current) => current + 1);
        await supabase.from('posts').update({ like_count: likeCount + 1 }).eq('id', post.id);
      }
    }
  };

  const onComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = comment.trim();
    if (!body) return;
    const { data: session } = await supabase.auth.getSession();
    if (!session?.session?.user) {
      window.location.href = '/login';
      return;
    }
    const user = session.session.user;
    const { error } = await supabase.from('comments').insert({ post_id: post.id, user_id: user.id, body });
    if (error) {
      setMsg(error.message);
      return;
    }
    setComment('');
    setCommentCount((current) => current + 1);
    setMsg('Comment posted.');
    setShowComments(true);
    fetchComments();
  };

  const onShare = async () => {
    const url = `${window.location.origin}${profileHref}`;
    if (navigator.share) {
      await navigator.share({ title: post.title, text: post.description || 'Rate this post on RateIt', url });
      return;
    }
    await navigator.clipboard.writeText(url);
    setMsg('Profile link copied.');
  };

  const nicheBadge = (n: string) => {
    const map: Record<string, string> = {
      outfit: 'bg-[color:var(--niche-outfit-bg)] text-[color:var(--niche-outfit-text)]',
      room: 'bg-[color:var(--niche-room-bg)] text-[color:var(--niche-room-text)]',
      playlist: 'bg-[color:var(--niche-playlist-bg)] text-[color:var(--niche-playlist-text)]',
      food: 'bg-[color:var(--niche-food-bg)] text-[color:var(--niche-food-text)]',
      hustle: 'bg-[color:var(--niche-hustle-bg)] text-[color:var(--niche-hustle-text)]',
    };
    return map[n] || 'bg-[#1a1a1a] text-white';
  };

  if (deleting) {
    return (
      <article className="post-card p-8 text-center flex items-center justify-center gap-3">
        <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-red-500 border-t-transparent" />
        <span className="text-sm font-semibold text-[#888]">Deleting your post...</span>
      </article>
    );
  }

  return (
    <article className="post-card fade-up w-full">
      <div className="flex items-center gap-4 p-4">
        <Link href={profileHref} aria-label={`Open ${post.profiles?.username || 'user'} profile`}>
          <Avatar username={post.profiles?.username} url={post.profiles?.avatar_url} />
        </Link>
        <div className="min-w-0">
          <Link href={profileHref} className="block truncate font-bold text-white transition-colors hover:text-[#8B5CF6]">
            {post.profiles?.username || post.user_id}
          </Link>
          <div className="text-sm text-[#444444]">{new Date(post.created_at).toLocaleDateString()}</div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <div className={`badge ${nicheBadge(post.niche)} text-xs capitalize`}>{post.niche}</div>
          {currentUser && currentUser.id === post.user_id && (
            <button
              type="button"
              onClick={onDeletePost}
              className="text-red-500/80 hover:text-red-400 p-1.5 rounded-lg hover:bg-red-500/10 transition-colors cursor-pointer"
              title="Delete post"
              aria-label="Delete post"
            >
              <TrashIcon />
            </button>
          )}
        </div>
      </div>

      {post.media_url && (
        <div className="aspect-square w-full bg-[#151515]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={post.media_url} alt={post.title} className="h-full w-full object-cover" />
        </div>
      )}

      <div className="p-4">
        <h3 className="text-[16px] font-bold text-white">{post.title}</h3>
        {post.description && <p className="mt-2 text-[14px] leading-6 text-[#888888]">{post.description}</p>}

        <div className="mt-4 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Stars value={avg} count={count} onRate={onRate} />
            {userRating !== null && (
              <span className="text-xs font-semibold bg-[#2a1a4a] text-[#c084fc] border border-[#4c1d95] rounded-full px-2.5 py-1">
                Your rating: {userRating} ★
              </span>
            )}
          </div>
          <div className="flex items-center gap-5 border-t border-[#1f1f1f] pt-4">
            <button onClick={onLike} className={`icon-button ${liked ? 'like-pop text-red-500' : ''}`} aria-label="Like post">
              <HeartIcon filled={liked} />
              <span className="text-sm text-[#444444]">{likeCount}</span>
            </button>
            <button type="button" onClick={() => setShowComments(!showComments)} className={`icon-button ${showComments ? 'text-[#8B5CF6]' : ''}`} aria-label="Comment on post">
              <CommentIcon />
              <span className="text-sm text-[#444444]">{commentCount}</span>
            </button>
            <button onClick={onShare} className="icon-button ml-auto" aria-label="Share post">
              <ShareIcon />
            </button>
          </div>
        </div>

        {showComments && (
          <div className="mt-4 border-t border-[#1f1f1f] pt-4 fade-up">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#666]">Feedback</h4>
              {currentUser && currentUser.id === post.user_id && (
                <button
                  type="button"
                  onClick={toggleAiAnalysis}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#8B5CF6] hover:text-[#a78bfa] transition-colors cursor-pointer"
                >
                  <SparklesIcon />
                  {showAiAnalysis ? 'Hide AI Analysis' : 'AI Analysis'}
                </button>
              )}
            </div>

            {showAiAnalysis && currentUser && currentUser.id === post.user_id && (
              <div className="mt-3 mb-5 rounded-2xl border border-purple-500/10 bg-[#12101e]/60 p-4 backdrop-blur-md fade-up">
                <div className="flex items-center justify-between border-b border-[#2d224d] pb-2.5 mb-3">
                  <div className="flex items-center gap-2">
                    <SparklesIcon />
                    <span className="text-xs font-bold uppercase tracking-wider text-purple-300">AI Sentiment Analysis</span>
                  </div>
                  {!loadingAi && aiAnalysis && (
                    <button
                      type="button"
                      onClick={fetchAiAnalysis}
                      className="text-[10px] text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                      title="Recalculate analysis"
                    >
                      <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                      </svg>
                      Recalculate
                    </button>
                  )}
                </div>

                {loadingAi ? (
                  <div className="flex flex-col items-center justify-center py-6 gap-2">
                    <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-[#8B5CF6] border-t-transparent" />
                    <span className="text-xs text-[#a78bfa] animate-pulse">Gemini is analyzing user feedback...</span>
                  </div>
                ) : aiError ? (
                  <div className="text-xs text-red-400/90 border border-red-500/10 bg-red-950/20 rounded-xl p-3 leading-normal">
                    ⚠️ {aiError}
                  </div>
                ) : aiAnalysis ? (
                  <div className="space-y-4">
                    {/* Sentiment & Summary */}
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs text-[#888]">Overall Sentiment:</span>
                        {aiAnalysis.sentiment === 'positive' && (
                          <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-950/40 border border-emerald-800/40 text-emerald-400 rounded-full capitalize">
                            Positive 🟢
                          </span>
                        )}
                        {aiAnalysis.sentiment === 'mixed' && (
                          <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-950/40 border border-amber-800/40 text-amber-400 rounded-full capitalize">
                            Mixed 🟡
                          </span>
                        )}
                        {aiAnalysis.sentiment === 'critical' && (
                          <span className="text-[10px] font-bold px-2 py-0.5 bg-red-950/40 border border-red-800/40 text-red-400 rounded-full capitalize">
                            Critical 🔴
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#d8d8de] leading-relaxed bg-white/5 border border-white/5 rounded-xl p-3">
                        "{aiAnalysis.summary}"
                      </p>
                    </div>

                    {/* Grid for Positives & Negatives */}
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-emerald-500/5 bg-emerald-950/5 p-3">
                        <h5 className="text-[11px] font-bold text-emerald-400 mb-2 flex items-center gap-1.5">
                          <span className="text-emerald-500">✓</span> What People Liked
                        </h5>
                        <ul className="text-[11px] text-[#ccc] space-y-1.5 list-disc pl-4 leading-normal">
                          {aiAnalysis.positives?.map((item: string, idx: number) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-xl border border-red-500/5 bg-red-950/5 p-3">
                        <h5 className="text-[11px] font-bold text-red-400 mb-2 flex items-center gap-1.5">
                          <span className="text-red-500">⚠</span> Constructive Critiques
                        </h5>
                        <ul className="text-[11px] text-[#ccc] space-y-1.5 list-disc pl-4 leading-normal">
                          {aiAnalysis.negatives?.map((item: string, idx: number) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Recommendations */}
                    <div className="rounded-xl border border-indigo-500/10 bg-indigo-950/10 p-3">
                      <h5 className="text-[11px] font-bold text-indigo-300 mb-2 flex items-center gap-1.5">
                        💡 Recommendations for Improvement
                      </h5>
                      <ul className="text-[11px] text-[#ccc] space-y-1.5 list-decimal pl-4 leading-normal">
                        {aiAnalysis.recommendations?.map((item: string, idx: number) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {loadingComments && commentsList.length === 0 ? (

              <div className="flex items-center justify-center py-4">
                <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[#8B5CF6] border-t-transparent" />
                <span className="ml-2 text-xs text-[#666]">Loading...</span>
              </div>
            ) : (
              <div className="flex flex-col gap-3 max-h-60 overflow-y-auto pr-1 mb-2">
                {commentsList.map((c) => (
                  <div key={c.id} className="flex items-start gap-2.5 text-sm">
                    <Link href={`/profile/${c.profiles?.username || c.user_id}`}>
                      <Avatar username={c.profiles?.username} url={c.profiles?.avatar_url} className="h-6 w-6 text-[8px]" />
                    </Link>
                    <div className="min-w-0 flex-1 bg-[#161616] rounded-2xl px-3 py-2 border border-[#222]">
                      <div className="flex items-baseline justify-between gap-2">
                        <Link href={`/profile/${c.profiles?.username || c.user_id}`} className="font-bold text-white hover:text-[#8B5CF6] text-xs">
                          @{c.profiles?.username || 'user'}
                        </Link>
                        <span className="text-[10px] text-[#444]">{new Date(c.created_at).toLocaleDateString()}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#ccc] leading-normal">{c.body}</p>
                    </div>
                  </div>
                ))}
                {commentsList.length === 0 && (
                  <p className="text-xs text-[#555] py-2 italic">No feedback yet. Be the first to share your thoughts!</p>
                )}
              </div>
            )}
          </div>
        )}

        <form onSubmit={onComment} className="mt-4 flex items-center gap-2">
          <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Add feedback..." className="min-w-0 flex-1 rounded-full border border-[#2a2a2a] bg-[#1a1a1a] px-4 py-2.5 text-sm text-white outline-none transition-colors focus:border-[#8B5CF6]" />
          <button className="purple-button h-10 w-10 shrink-0 p-0" aria-label="Send comment">
            <SendIcon />
          </button>
        </form>
        {msg && <p className="mt-2 text-xs text-[#666]">{msg}</p>}
      </div>
    </article>
  );
}
