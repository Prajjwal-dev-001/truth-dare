'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { FloatingReaction } from '@/types/game';

interface FloatingReactionsProps {
  reactions: FloatingReaction[];
}

export function FloatingReactions({ reactions }: FloatingReactionsProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      <AnimatePresence>
        {reactions.map((r) => (
          <motion.div
            key={r.id}
            initial={{ opacity: 0, y: 40, scale: 0.6 }}
            animate={{
              opacity: [0, 1, 1, 0],
              y: -380,
              scale: [0.6, 1.35, 1.15, 0.9],
              x: [0, (Math.random() - 0.5) * 44, (Math.random() - 0.5) * 28],
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.3, ease: 'easeOut' }}
            style={{ left: `${r.xPercent}%`, bottom: '12%' }}
            className="absolute flex flex-col items-center gap-1 select-none"
          >
            <span className="text-4xl drop-shadow-[0_0_16px_rgba(255,46,126,0.6)] sm:text-5xl">
              {r.emoji}
            </span>
            <span className="rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white/90 backdrop-blur-md">
              {r.senderName}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
