import type { ReactNode } from 'react';

import 'lipikit/styles.css';

export const metadata = { title: 'Lipikit with Next.js', icons: { icon: 'data:,' } };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
