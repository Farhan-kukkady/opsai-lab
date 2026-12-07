import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'OpsAI Lab | Enterprise AI, MIS Automation & Lead Engine',
  description:
    'Interactive Nova AI + Firebase engineering suite: RFQ Order Extraction, Natural-Language MIS Analytics, Grounded SOP Copilot, and Lead Capture.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans">{children}</body>
    </html>
  );
}
