import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';

export default function Logo({ light = false, to = '/' }) {
  return (
    <Link to={to} className="flex items-center gap-2.5">
      <span className={`rounded-lg p-1.5 ${light ? 'bg-gold-400 text-brand-900' : 'bg-brand-800 text-gold-400'}`}>
        <BookOpen className="size-5" aria-hidden />
      </span>
      <span className={`text-lg leading-tight font-semibold ${light ? 'text-white' : 'text-brand-900 dark:text-white'}`}>
        Online Quran Academy
      </span>
    </Link>
  );
}
