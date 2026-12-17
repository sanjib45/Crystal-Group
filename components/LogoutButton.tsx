'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { ConfirmModal } from './ConfirmModal';

export function LogoutButton() {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      await fetch('/api/logout', { method: 'POST' });
      setConfirmOpen(false);
      router.push('/login');
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <motion.button
        type="button"
        onClick={() => setConfirmOpen(true)}
        disabled={loading}
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.97 }}
        className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60"
      >
        Sign out
      </motion.button>

      <ConfirmModal
        open={confirmOpen}
        title="Sign out of Crystal People?"
        description="You will need to sign in again to access your portal."
        confirmLabel="Sign out"
        tone="danger"
        loading={loading}
        onConfirm={handleLogout}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
