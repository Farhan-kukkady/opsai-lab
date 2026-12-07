import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'OpsAI Lab | Enterprise AI, MIS Automation & Lead Engine',
  description:
    'Interactive Nova AI + Firebase engineering suite: RFQ Order Extraction, Natural-Language MIS Analytics, Grounded SOP Copilot, and Lead Capture.',
};

const THEME_INIT_SCRIPT = `
try {
  var saved = localStorage.getItem('opsai_theme');
  if (saved === 'light') {
    document.documentElement.classList.remove('dark');
  } else {
    document.documentElement.classList.add('dark');
  }
} catch (e) {
  document.documentElement.classList.add('dark');
}
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="font-sans">{children}</body>
    </html>
  );
}
