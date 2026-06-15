"use client";

import React from 'react';

export default function Stars({ value = 0, count = 0, onRate }: { value?: number; count?: number; onRate?: (n: number) => void }) {
  const stars = [1, 2, 3, 4, 5];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center -space-x-1">
        {stars.map((s) => (
          <button
            key={s}
            onClick={() => onRate?.(s)}
            className={`text-3xl leading-none transition-transform duration-200 hover:scale-125 ${s <= Math.round(value) ? 'text-amber-400' : 'text-[#343434]'}`}
            aria-label={`Rate ${s} stars`}
          >
            ★
          </button>
        ))}
      </div>
      <div className="ml-2 flex items-baseline gap-2">
        <span className="font-semibold text-purpleaccent">{value ? value.toFixed(1) : '0.0'}</span>
        <span className="text-sm text-[#444444]">{count} ratings</span>
      </div>
    </div>
  );
}
