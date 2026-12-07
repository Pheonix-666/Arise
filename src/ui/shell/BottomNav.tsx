'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Activity, ListTodo, Dumbbell, Trophy } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/', label: 'Home', icon: Home, match: (p: string) => p === '/' },
  {
    href: '/missions',
    label: 'Gates',
    icon: Dumbbell,
    match: (p: string) => p.startsWith('/missions') || p.startsWith('/martial'),
  },
  { href: '/daily', label: 'Quests', icon: ListTodo, match: (p: string) => p.startsWith('/daily') },
  { href: '/arena', label: 'Arena', icon: Trophy, match: (p: string) => p.startsWith('/arena') },
  { href: '/profile', label: 'Status', icon: Activity, match: (p: string) => p.startsWith('/profile') },
];

export default function BottomNav() {
  const pathname = usePathname();

  // Hide bottom nav on full-screen active workout and optical camera
  if (pathname === '/missions/raid' || pathname.startsWith('/missions/camera')) {
    return null;
  }

  return (
    <nav className="mobile-bottom-nav" aria-label="Main Navigation">
      {NAV_ITEMS.map((item) => {
        const isActive = item.match(pathname);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`mobile-nav-item ${isActive ? 'active-nav' : ''}`}
            aria-current={isActive ? 'page' : undefined}
          >
            {isActive && <span className="mobile-nav-indicator" aria-hidden="true" />}
            <Icon size={20} strokeWidth={isActive ? 2 : 1.6} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
