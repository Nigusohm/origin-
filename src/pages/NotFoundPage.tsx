import React from 'react';
import { ArrowLeft, Compass } from 'lucide-react';
import Link from '@/components/shared/Link';

export default function NotFoundPage() {
  return (
    <main
      data-division="corporate"
      className="min-h-[75vh] bg-[#080A0F] text-[#F4F1EC] flex items-center justify-center px-4 py-20 font-jakarta"
    >
      <div className="max-w-lg w-full bg-[#111318] border border-white/10 rounded-3xl p-10 text-center space-y-5 shadow-2xl">
        <div className="w-14 h-14 rounded-2xl bg-[#C8961E]/15 border border-[#C8961E]/30 text-[#C8961E] mx-auto flex items-center justify-center">
          <Compass className="w-7 h-7" />
        </div>
        <div className="text-xs font-bold uppercase tracking-[0.25em] text-[#C8961E]">
          Error 404
        </div>
        <h1 className="text-4xl font-cormorant font-bold">Page Not Found</h1>
        <p className="text-xs text-[#8A9AAF] leading-relaxed">
          The page you requested does not exist or may have been moved. Return to our corporate hub to explore our divisions.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#C8961E] text-[#080A0F] rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-[#C8961E]/90"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
          <Link
            href="/divisions"
            className="px-6 py-3 border border-white/20 rounded-xl text-xs font-bold uppercase tracking-wider hover:border-white/40"
          >
            Explore Divisions
          </Link>
        </div>
      </div>
    </main>
  );
}
