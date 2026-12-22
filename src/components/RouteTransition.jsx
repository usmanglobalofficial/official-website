import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';

const PRELOADER_MS = 1100;

export default function RouteTransition() {
  const location = useLocation();
  const [showPreloader, setShowPreloader] = useState(false);

  useEffect(() => {
    const isAdmin = location.pathname.startsWith('/admin');

    // Always start a new page from the top
    if (!location.hash) {
      window.scrollTo(0, 0);
    }

    if (isAdmin) {
      setShowPreloader(false);
      return undefined;
    }

    setShowPreloader(true);
    const timer = setTimeout(() => {
      setShowPreloader(false);
      if (location.hash) {
        const target = document.getElementById(location.hash.replace('#', ''));
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    }, PRELOADER_MS);

    return () => clearTimeout(timer);
  }, [location.pathname, location.hash]);

  return (
    <AnimatePresence>
      {showPreloader && (
        <motion.div
          key="page-preloader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-primary"
        >
          <div className="relative flex items-center justify-center">
            <motion.span
              className="absolute w-32 h-32 sm:w-36 sm:h-36 rounded-full border-2 border-primary/30 border-t-accent"
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
            />
            <motion.img
              src="/images/logo.png"
              alt="Usman Global"
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-contain bg-white/5 p-2 shadow-2xl"
              animate={{ scale: [0.92, 1.06, 0.92], opacity: [0.85, 1, 0.85] }}
              transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
            />
          </div>
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mt-6 text-center"
          >
            <div className="text-white font-bold font-playfair text-lg tracking-wide">Usman Global</div>
            <div className="text-white/50 text-[11px] uppercase tracking-[0.2em] mt-1">F.Z.C. — Sharjah, UAE</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
