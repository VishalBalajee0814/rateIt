import Link from 'next/link';

export default function BrandLogo({ centered = false }: { centered?: boolean }) {
  return (
    <Link
      href="/"
      className={`group inline-flex flex-col ${centered ? 'items-center' : 'items-start'} gap-1`}
      aria-label="RateIt home"
    >
      <span className="text-2xl font-bold tracking-normal">
        <span className="text-white">Rate</span>
        <span className="text-[#8B5CF6]">It</span>
      </span>
      <span className="flex items-center gap-1">
        <span className="h-1 w-9 rounded-full bg-[#8B5CF6] shadow-[0_0_18px_rgba(139,92,246,0.65)] transition-all duration-300 group-hover:w-12" />
        <span className="h-1 w-1 rounded-full bg-[#8B5CF6]" />
      </span>
    </Link>
  );
}
