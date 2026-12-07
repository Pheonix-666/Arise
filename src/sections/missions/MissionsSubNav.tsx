'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Swords, Flame, Activity, Layers, BookOpen, Trophy, History } from 'lucide-react';

export default function MissionsSubNav() {
  const pathname = usePathname();

  // Hide subnav on full-screen active workout and optical camera
  if (pathname === '/missions/raid' || pathname.startsWith('/missions/camera')) {
    return null;
  }

  const subLinks = [
    { href: '/missions', label: 'Gates', icon: Swords, exact: true },
    { href: '/martial', label: 'Combat', icon: Flame, exact: true },
    { href: '/missions/insights', label: 'Insights', icon: Activity, exact: false },
    { href: '/missions/protocols', label: 'Protocols', icon: Layers, exact: false },
    { href: '/missions/codex', label: 'Codex', icon: BookOpen, exact: false },
    { href: '/missions/records', label: 'Records', icon: Trophy, exact: false },
    { href: '/missions/log', label: 'Log', icon: History, exact: false },
  ];

  return (
    <div className="subtab-bar" role="navigation" aria-label="Training Subnavigation">
      {subLinks.map((item) => {
        const isActive = item.exact
          ? pathname === item.href
          : pathname.startsWith(item.href);
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`subtab-btn ${isActive ? 'active' : ''}`}
            aria-current={isActive ? 'page' : undefined}
          >
            <Icon size={15} strokeWidth={1.6} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
