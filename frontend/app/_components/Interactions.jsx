'use client';

import { useEffect } from 'react';

export default function Interactions() {
  useEffect(() => {
    void import('../../helpers/interactions.mjs');
  }, []);
  return null;
}
