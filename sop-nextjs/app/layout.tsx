import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SOP Platform | Kaartech',
  description: 'SOP Maintenance & Methodology Management Platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans bg-brand-bg text-gray-900 antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}
