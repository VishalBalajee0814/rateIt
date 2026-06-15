/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/app/**/*.{ts,tsx,js,jsx}", "./src/components/**/*.{ts,tsx,js,jsx}"],
  theme: {
    extend: {
      colors: {
        purpleaccent: '#8B5CF6',
        'page-bg': '#080808',
        'card-bg': '#111111',
        'card-border': '#222222',
        'text-primary': '#FFFFFF',
        'text-secondary': '#888888',
        'text-muted': '#444444',
        'purple-glow': 'rgba(139,92,246,0.15)',
        'niche-outfit-bg': '#2D1B3D',
        'niche-outfit-text': '#C084FC',
        'niche-room-bg': '#0D2818',
        'niche-room-text': '#4ADE80',
        'niche-playlist-bg': '#1E1B4B',
        'niche-playlist-text': '#818CF8',
        'niche-food-bg': '#2D1B00',
        'niche-food-text': '#FB923C',
        'niche-hustle-bg': '#1A0F00',
        'niche-hustle-text': '#FBBF24',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'ui-sans-serif', 'system-ui'],
      },
      maxWidth: {
        feed: '480px',
      },
    },
  },
  plugins: [],
};
