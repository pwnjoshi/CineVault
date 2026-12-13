import { SignIn } from '@clerk/nextjs';

export default function SignInPage() {
  return (
    <main className="min-h-[80vh] flex flex-col items-center justify-center px-4 py-12">
      <div className="mb-6 text-center">
        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-orange-600 dark:text-orange-400">
          Tech Sangi &bull; CineVault Studio
        </span>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
          Sign in to your Editorial Workspace
        </h1>
      </div>
      <SignIn routing="path" path="/sign-in" forceRedirectUrl="/dashboard" />
    </main>
  );
}
