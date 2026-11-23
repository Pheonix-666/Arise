'use client';

import { useState, useCallback } from 'react';
import { ShowcaseEvent } from '../domain/types';

export function useShowcase() {
  const [activeEvent, setActiveEvent] = useState<ShowcaseEvent | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const openFor = useCallback((event: ShowcaseEvent) => {
    setActiveEvent(event);
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
    setActiveEvent(null);
  }, []);

  return {
    isOpen,
    activeEvent,
    openFor,
    close,
  };
}
