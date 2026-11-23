'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Activity, ListTodo, Dumbbell, Flame, Trophy } from 'lucide-react';

export default function BottomNav() {
  const pathname = usePathname();

  // Hide bottom nav on full-screen active workout and optical camera
  if (pathname === '/missions/raid' || pathname.startsWith('/missions/camera')) {
    return null;
  }

  const isHomeActive = pathname === '/';
  const isMissionsActive = pathname.startsWith('/missions');
  const isMartialActive = pathname.startsWith('/martial');
  const isArenaActive = pathname.startsWith('/arena');
  const isDailyActive = pathname.startsWith('/daily');
  const isProfileActive = pathname.startsWith('/profile');

  return (
    <nav className="mobile-bottom-nav" aria-label="Main Navigation">
      {/* 1. HOME */}
      <Link
        href="/"
        className={`mobile-nav-item ${isHomeActive ? 'active-nav' : ''}`}
        aria-current={isHomeActive ? 'page' : undefined}
      >
        <Home size={17} />
        <span>HOME</span>
      </Link>

      {/* 2. GATES */}
      <Link
        href="/missions"
        className={`mobile-nav-item ${isMissionsActive ? 'active-nav' : ''}`}
        aria-current={isMissionsActive ? 'page' : undefined}
      >
        <Dumbbell size={17} />
        <span>GATES</span>
      </Link>

      {/* 3. MARTIAL */}
      <Link
        href="/martial"
        className={`mobile-nav-item ${isMartialActive ? 'active-nav' : ''}`}
        aria-current={isMartialActive ? 'page' : undefined}
      >
        <Flame size={17} />
        <span>MARTIAL</span>
      </Link>

      {/* 4. ARENA */}
      <Link
        href="/arena"
        className={`mobile-nav-item ${isArenaActive ? 'active-nav' : ''}`}
        aria-current={isArenaActive ? 'page' : undefined}
      >
        <Trophy size={17} />
        <span>ARENA</span>
      </Link>

      {/* 5. QUESTS */}
      <Link
        href="/daily"
        className={`mobile-nav-item ${isDailyActive ? 'active-nav' : ''}`}
        aria-current={isDailyActive ? 'page' : undefined}
      >
        <ListTodo size={17} />
        <span>QUESTS</span>
      </Link>

      {/* 6. STATUS */}
      <Link
        href="/profile"
        className={`mobile-nav-item ${isProfileActive ? 'active-nav' : ''}`}
        aria-current={isProfileActive ? 'page' : undefined}
      >
        <Activity size={17} />
        <span>STATUS</span>
      </Link>
    </nav>
  );
}
