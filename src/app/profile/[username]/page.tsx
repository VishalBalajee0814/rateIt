"use client";

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import type { Session } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase';
import Header from '@/components/Header';
import BottomNav from '@/components/BottomNav';
import PostCard, { type ProfileSummary, type RatePost } from '@/components/PostCard';

function cleanUsername(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
}

function CameraIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M8.5 6 10 4h4l1.5 2H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function GridIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h6v6h-6v-6Z" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function TaggedIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M20 10v10H4V10M2 6h20v4H2V6Zm6 0a2 2 0 1 1 4 0H8Zm4 0a2 2 0 1 1 4 0h-4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function ProfileAvatar({ profile, size = 'large' }: { profile: ProfileSummary; size?: 'large' | 'small' }) {
  const dimension = size === 'large' ? 'h-32 w-32 text-4xl sm:h-40 sm:w-40' : 'h-12 w-12 text-sm';

  return (
    <div className={`flex ${dimension} shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#8B5CF6] via-[#C084FC] to-[#06b6d4] p-[3px] font-bold text-white shadow-[0_0_36px_rgba(139,92,246,0.22)]`}>
      {profile.avatar_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={profile.avatar_url} alt={profile.username || 'Profile'} className="h-full w-full rounded-full object-cover" />
      ) : (
        <span className="grid h-full w-full place-items-center rounded-full bg-[#111]">
          {profile.username?.[0]?.toUpperCase() || '?'}
        </span>
      )}
    </div>
  );
}

export default function ProfilePage() {
  const params = useParams();
  const router = useRouter();
  const handle = params.username as string;
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileSummary | null>(null);
  const [posts, setPosts] = useState<RatePost[]>([]);
  const [usernameDraft, setUsernameDraft] = useState('');
  const [bioDraft, setBioDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const supabase = useMemo(() => createClient(), []);

  // New states for interactive profile
  const [showEditForm, setShowEditForm] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [activeTab, setActiveTab] = useState<'posts' | 'rated'>('posts');
  const [ratedPosts, setRatedPosts] = useState<RatePost[]>([]);
  const [loadingRated, setLoadingRated] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data: authData } = await supabase.auth.getSession();
      setSession(authData.session);

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const isUuid = uuidRegex.test(handle);
      let query = supabase.from('profiles').select('*');
      if (isUuid) {
        query = query.or(`username.eq.${handle},id.eq.${handle}`);
      } else {
        query = query.eq('username', handle);
      }
      const { data: profileData } = await query.maybeSingle();

      setProfile(profileData);
      setUsernameDraft(profileData?.username || cleanUsername(handle));
      setBioDraft(profileData?.bio || '');

      if (profileData?.id) {
        const { data: postData } = await supabase
          .from('posts')
          .select('*, ratings(score)')
          .eq('user_id', profileData.id)
          .order('created_at', { ascending: false });
        
        const postsWithRatings = (postData || []).map((post: any) => {
          const rList = post.ratings || [];
          const count = rList.length;
          const avg = count ? rList.reduce((sum: number, r: any) => sum + (r.score || 0), 0) / count : 0;
          return {
            ...post,
            avg_rating: avg,
            rating_count: count
          };
        });
        setPosts(postsWithRatings);
      } else {
        setPosts([]);
      }
    };
    load();
  }, [handle, supabase]);

  // Load rated posts when the active tab switches to 'rated'
  useEffect(() => {
    if (activeTab === 'rated' && profile?.id) {
      const loadRated = async () => {
        setLoadingRated(true);
        const { data, error } = await supabase
          .from('ratings')
          .select('score, post:posts(*, profiles(username, avatar_url))')
          .eq('user_id', profile.id);

        if (!error && data) {
          const formatted: RatePost[] = data
            .map((r: any) => {
              if (!r.post) return null;
              return {
                ...r.post,
                avg_rating: r.post.avg_rating || 0,
                rating_count: r.post.rating_count || 0,
              };
            })
            .filter(Boolean) as RatePost[];
          setRatedPosts(formatted);
        }
        setLoadingRated(false);
      };
      loadRated();
    }
  }, [activeTab, profile?.id, supabase]);

  const displayProfile: ProfileSummary = profile || {
    id: handle,
    username: cleanUsername(handle) || handle,
    bio: session?.user.id === handle ? 'Set up your profile so people can rate your posts.' : 'This profile has not been claimed yet.',
    avatar_url: null,
  };
  
  const isOwnProfile = Boolean(session?.user.id && (profile?.id === session.user.id || (!profile && session.user.id === handle)));
  const totalRatings = posts.reduce((sum, post) => sum + (post.rating_count || 0), 0);
  const avgScore = posts.length ? posts.reduce((sum, post) => sum + (post.avg_rating || 0), 0) / posts.length : 0;

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !session?.user) return;

    setUploadingAvatar(true);
    setMsg('');

    try {
      const extension = file.name.split('.').pop() || 'jpg';
      const path = `${session.user.id}/avatar-${Date.now()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(path, file, { upsert: true });

      if (uploadError) {
        setMsg(uploadError.message);
        setUploadingAvatar(false);
        return;
      }

      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      const avatarUrl = data.publicUrl;

      const nextProfile: ProfileSummary = {
        id: session.user.id,
        username: profile?.username || cleanUsername(handle) || handle,
        bio: profile?.bio || '',
        avatar_url: avatarUrl,
      };

      const { error: upsertError } = await supabase.from('profiles').upsert(nextProfile);
      if (upsertError) {
        setMsg(upsertError.message);
        setUploadingAvatar(false);
        return;
      }

      setProfile(nextProfile);
      setMsg('Profile picture updated successfully!');
    } catch (err: any) {
      setMsg(err.message || 'Error uploading profile picture');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const onSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user) {
      router.push('/login');
      return;
    }

    const nextUsername = cleanUsername(usernameDraft);
    if (nextUsername.length < 3) {
      setMsg('Username needs at least 3 letters or numbers.');
      return;
    }

    setSaving(true);
    setMsg('');
    const avatarUrl = profile?.avatar_url || null;

    const nextProfile: ProfileSummary = {
      id: session.user.id,
      username: nextUsername,
      bio: bioDraft,
      avatar_url: avatarUrl,
    };

    const { error } = await supabase.from('profiles').upsert(nextProfile);
    setSaving(false);
    if (error) {
      setMsg(error.message);
      return;
    }

    setProfile(nextProfile);
    setMsg('Profile details saved.');
    setShowEditForm(false);
    if (handle !== nextUsername) router.replace(`/profile/${nextUsername}`);
  };

  const onLogout = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  const currentDisplayPosts = activeTab === 'posts' ? posts : ratedPosts;

  return (
    <div className="premium-shell pb-24">
      <Header />
      <main className="mx-auto w-full max-w-5xl px-4 py-10">
        <section className="fade-up">
          <div className="grid gap-8 sm:grid-cols-[180px_1fr] sm:items-start md:gap-16">
            <div className="flex justify-center sm:justify-start">
              <div 
                onClick={() => {
                  if (isOwnProfile && !uploadingAvatar) {
                    document.getElementById('avatar-input-field')?.click();
                  }
                }}
                className={`relative rounded-full overflow-hidden ${isOwnProfile ? 'cursor-pointer group' : ''}`}
              >
                <ProfileAvatar profile={displayProfile} />
                {isOwnProfile && (
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition duration-200 flex flex-col items-center justify-center rounded-full text-white text-xs font-semibold gap-1.5 p-3 text-center leading-tight">
                    <CameraIcon />
                    <span>Upload Image</span>
                  </div>
                )}
                {uploadingAvatar && (
                  <div className="absolute inset-0 bg-black/70 flex items-center justify-center rounded-full">
                    <span className="inline-block h-8 w-8 animate-spin rounded-full border-3 border-[#8B5CF6] border-t-transparent" />
                  </div>
                )}
              </div>
              <input 
                id="avatar-input-field" 
                type="file" 
                accept="image/*" 
                onChange={handleAvatarChange} 
                className="hidden" 
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                <h1 className="truncate text-2xl font-bold text-white sm:text-3xl">@{displayProfile.username}</h1>
                {isOwnProfile && (
                  <>
                    <button 
                      onClick={() => setShowEditForm(!showEditForm)} 
                      className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                        showEditForm ? 'bg-[#8B5CF6] text-white' : 'bg-[#1a1a1a] text-white hover:bg-[#242424]'
                      }`}
                    >
                      {showEditForm ? 'Cancel Edit' : 'Edit Profile'}
                    </button>
                    <button 
                      onClick={onLogout} 
                      className="rounded-xl bg-red-950/40 border border-red-900/40 text-red-400 hover:bg-red-900/50 px-4 py-2 text-sm font-semibold transition"
                    >
                      Log out
                    </button>
                  </>
                )}
              </div>

              <div className="mt-6 grid grid-cols-3 text-center sm:flex sm:gap-10 sm:text-left">
                <div>
                  <span className="text-xl font-bold text-white">{posts.length}</span>
                  <span className="ml-1 text-sm text-[#888]">posts</span>
                </div>
                <div>
                  <span className="text-xl font-bold text-white">{totalRatings}</span>
                  <span className="ml-1 text-sm text-[#888]">ratings</span>
                </div>
                <div>
                  <span className="text-xl font-bold text-white">{avgScore ? avgScore.toFixed(1) : '0.0'}</span>
                  <span className="ml-1 text-sm text-[#888]">avg</span>
                </div>
              </div>

              <div className="mt-6 text-center sm:text-left">
                <div className="font-bold text-white">{displayProfile.username}</div>
                <p className="mt-1 max-w-xl whitespace-pre-line text-sm leading-6 text-[#d4d4d4]">{displayProfile.bio || 'Curating taste in public.'}</p>
                {!profile && <p className="mt-2 text-sm text-[#8B5CF6]">Profile not claimed yet.</p>}
              </div>
            </div>
          </div>
        </section>

        {isOwnProfile && showEditForm && (
          <form onSubmit={onSaveProfile} className="fade-up mt-8 rounded-3xl border border-[#222] bg-[rgba(255,255,255,0.03)] p-6 backdrop-blur-xl">
            <div>
              <h2 className="font-bold text-white text-lg">Edit profile details</h2>
              <p className="text-sm text-[#666]">Update your handle name and biography details.</p>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_2fr_auto]">
              <input value={usernameDraft} onChange={(e) => setUsernameDraft(cleanUsername(e.target.value))} placeholder="Username" className="premium-input" />
              <textarea value={bioDraft} onChange={(e) => setBioDraft(e.target.value)} placeholder="Bio" className="premium-input min-h-12 resize-none" />
              <button disabled={saving} className="purple-button px-5 py-3 disabled:cursor-not-allowed disabled:opacity-60">
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
            {msg && <div className="mt-3 text-sm text-[#888]">{msg}</div>}
          </form>
        )}

        <div className="mt-10 border-t border-[#222]">
          <div className="mx-auto grid max-w-xl grid-cols-2 text-xs font-bold uppercase tracking-[0.16em] text-[#666]">
            <button 
              onClick={() => setActiveTab('posts')} 
              className={`flex items-center justify-center gap-2 py-4 border-t transition ${
                activeTab === 'posts' ? 'border-white text-white' : 'border-transparent text-[#666]'
              }`}
            >
              <GridIcon />
              Posts
            </button>
            <button 
              onClick={() => setActiveTab('rated')} 
              className={`flex items-center justify-center gap-2 py-4 border-t transition ${
                activeTab === 'rated' ? 'border-white text-white' : 'border-transparent text-[#666]'
              }`}
            >
              <StarIcon />
              Rated
            </button>
          </div>
        </div>

        {activeTab === 'rated' && loadingRated ? (
          <div className="flex flex-col items-center justify-center py-20">
            <span className="inline-block h-8 w-8 animate-spin rounded-full border-3 border-[#8B5CF6] border-t-transparent" />
            <span className="mt-3 text-sm text-[#666]">Loading rated posts...</span>
          </div>
        ) : currentDisplayPosts.length > 0 ? (
          <div>
            <div className="grid grid-cols-3 gap-1 sm:gap-2">
              {currentDisplayPosts.map((post) => (
                <article key={post.id} className="group relative aspect-square overflow-hidden bg-[#111]">
                  {post.media_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={post.media_url} alt={post.title} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                  ) : (
                    <div className="grid h-full w-full place-items-center bg-[#151515] p-4 text-center text-sm font-bold text-white">{post.title}</div>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center gap-4 bg-black/0 text-sm font-bold text-white opacity-0 transition group-hover:bg-black/45 group-hover:opacity-100">
                    <span>★ {(post.avg_rating || 0).toFixed(1)}</span>
                    <span>{post.rating_count || 0} rates</span>
                  </div>
                </article>
              ))}
            </div>

            <div className="mx-auto mt-10 flex max-w-feed flex-col gap-5">
              {currentDisplayPosts.map((post) => (
                <PostCard key={post.id} post={post.profiles ? post : { ...post, profiles: displayProfile }} />
              ))}
            </div>
          </div>
        ) : (
          <div className="fade-up py-16 text-center">
            <div className="ghost-empty">
              <GridIcon />
            </div>
            <h2 className="mt-6 text-xl font-bold text-white">
              {activeTab === 'posts' ? 'No posts yet' : 'No ratings yet'}
            </h2>
            <p className="mt-2 text-sm text-[#666]">
              {activeTab === 'posts' 
                ? (isOwnProfile ? 'Share your first post and start collecting ratings.' : 'This profile has not posted anything yet.')
                : (isOwnProfile ? 'Start exploring and rating posts in the feed.' : 'This profile has not rated anything yet.')}
            </p>
            {isOwnProfile && activeTab === 'posts' && (
              <a href="/upload" className="purple-button mt-6 px-5 py-3">Create Post</a>
            )}
          </div>
        )}
      </main>
      <BottomNav />
    </div>
  );
}
