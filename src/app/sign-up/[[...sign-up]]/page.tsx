import { SignUp } from '@clerk/nextjs';

export default function SignUpPage() {
  return (
    <main className="min-h-[80vh] flex flex-col items-center justify-center px-4 py-12">
      <div className="mb-6 text-center">
        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-orange-600 dark:text-orange-400">
          Tech Sangi &bull; CineVault Studio
        </span>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
          Create your Tech Sangi Studio Account
        </h1>
      </div>
      <SignUp routing="path" path="/sign-up" forceRedirectUrl="/dashboard" />
    </main>
  );
}
