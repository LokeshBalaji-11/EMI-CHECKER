import Link from 'next/link';
import { Shield, ArrowLeft, AlertTriangle } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md mx-auto space-y-6">
        <div className="inline-flex items-center justify-center p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-indigo-400">
          <AlertTriangle className="h-10 w-10" />
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight text-white">Page Not Found</h1>
        <p className="text-slate-400 text-sm leading-relaxed">
          The page or audit report you are looking for doesn't exist or has been securely discarded according to our zero-retention privacy policy.
        </p>
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-6 py-3 rounded-xl transition shadow-lg shadow-indigo-600/30 text-sm"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
