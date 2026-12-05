import type { Metadata } from 'next';
import './globals.css';
import { CrisisProvider } from '@/components/providers/crisis-provider';
import { AppShell } from '@/components/layout/app-shell';

export const metadata: Metadata = {
  title: 'CrisisSense — AI Emergency Triage Command Center',
  description:
    'Decision-support prototype converting multilingual citizen emergency messages into an explainable, human-verifiable triage queue.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <body className="antialiased">
        <CrisisProvider>
          <AppShell>{children}</AppShell>
        </CrisisProvider>
      </body>
    </html>
  );
}
