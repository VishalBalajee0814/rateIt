"use client";

import { useState } from 'react';
import supabase from '@/lib/supabase';
import Header from '@/components/Header';
import BottomNav from '@/components/BottomNav';

function UploadIcon() {
  return (
    <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 16V4M7 9l5-5 5 5M4 16.5V19a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function UploadPage() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [niche, setNiche] = useState('outfit');
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState('');

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data: session } = await supabase.auth.getSession();
    const user = session?.session?.user;
    if (!user) {
      window.location.href = '/login';
      return;
    }
    if (!file) {
      setMsg('Pick a file');
      return;
    }
    const path = `${user.id}/${Date.now()}_${file.name}`;
    const { error: uploadError } = await supabase.storage.from('post-media').upload(path, file);
    if (uploadError) {
      setMsg(String(uploadError.message));
      return;
    }
    const { data: urlData } = supabase.storage.from('post-media').getPublicUrl(path);
    const media_url = urlData.publicUrl;
    const { error } = await supabase.from('posts').insert({ user_id: user.id, title, description, niche, media_url });
    if (error) {
      setMsg(String(error.message));
      return;
    }
    setMsg('Uploaded');
    setTitle('');
    setDescription('');
    setFile(null);
  };

  return (
    <div className="premium-shell pb-24">
      <Header />
      <main className="mx-auto flex w-full max-w-feed items-center px-4 py-8">
        <div className="fade-up w-full rounded-3xl border border-[#222] bg-[rgba(255,255,255,0.03)] p-6 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-8">
          <h1 className="text-3xl font-bold text-white">Create post</h1>
          <p className="mt-2 text-sm leading-6 text-[#888]">Upload the thing. Let the crowd do the rating.</p>

          <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
            <label
              onDrop={(e) => {
                e.preventDefault();
                setFile(e.dataTransfer.files?.[0] ?? null);
              }}
              onDragOver={(e) => e.preventDefault()}
              className="group flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#333] bg-[#111] px-6 py-10 text-center transition-colors hover:border-[#8B5CF6]"
            >
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-[rgba(139,92,246,0.12)] text-[#8B5CF6] transition-transform group-hover:-translate-y-1">
                <UploadIcon />
              </span>
              <span className="mt-4 font-semibold text-white">{file ? file.name : 'Drop your image here'}</span>
              <span className="mt-1 text-sm text-[#666]">or tap to browse</span>
              <input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="hidden" />
            </label>

            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="premium-input" />
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" className="premium-input min-h-28 resize-none" />
            <select value={niche} onChange={(e) => setNiche(e.target.value)} className="premium-input capitalize">
              <option value="outfit">outfit</option>
              <option value="room">room</option>
              <option value="playlist">playlist</option>
              <option value="food">food</option>
              <option value="hustle">hustle</option>
            </select>
            <button className="purple-button w-full py-3">Upload</button>
          </form>

          {msg && <div className="mt-3 text-sm text-[#888888]">{msg}</div>}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
