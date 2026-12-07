import { Metadata } from 'next';
import ShadowArmy from '@/sections/premium/ShadowArmy';

export const metadata: Metadata = {
  title: 'THE SHADOW THRONE // ARISE',
  description: 'Command the Shadow Army. Extract fallen commanders, monitor combat power, and awaken monarch passives.',
};

export default function MonarchPage() {
  return <ShadowArmy />;
}
