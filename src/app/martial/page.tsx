'use client';

import React from 'react';
import MissionsSubNav from '@/sections/missions/MissionsSubNav';
import { MartialView } from '@/features/martial';

export default function MartialPage() {
  return (
    <div>
      <MissionsSubNav />
      <MartialView />
    </div>
  );
}
