'use client';

import React from 'react';
import { SignedIn, SignedOut, RedirectToSignIn } from '@clerk/nextjs';

export default function PremierePanelPage() {
  return (
    <>
      <SignedIn>
        <div className="w-full h-[calc(100vh-57px)] bg-[#0b0c0e]">
          <iframe
            src="/premiere/index.html"
            title="CineVault Studio — Premiere Pro Panel"
            className="w-full h-full border-0"
          />
        </div>
      </SignedIn>
      <SignedOut>
        <RedirectToSignIn />
      </SignedOut>
    </>
  );
}
