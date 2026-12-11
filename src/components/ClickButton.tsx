import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { ThemeDef } from '../shared/game.ts';

interface ClickButtonProps {
  theme: ThemeDef;
  animationId: string;
  centuryPulseKey: number;
  externalPressKey: number;
  disabled?: boolean;
  onPress: () => void;
}

interface RippleInstance {
  id: number;
  variant: 'ripple' | 'halo' | 'century';
}

export function ClickButton({
  theme,
  animationId,
  centuryPulseKey,
  externalPressKey,
  disabled = false,
  onPress,
}: ClickButtonProps) {
  const [isPressed, setIsPressed] = useState(false);
  const [pressCount, setPressCount] = useState(0);
  const [ripples, setRipples] = useState<RippleInstance[]>([]);
  const nextRippleId = useRef(1);
  const releaseTimer = useRef<number | null>(null);

  const spawnRipple = useCallback((variant: RippleInstance['variant']) => {
    const id = nextRippleId.current++;
    setRipples((prev) => [...prev.slice(-4), { id, variant }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, variant === 'century' ? 620 : 380);
  }, []);

  const triggerVisualPress = useCallback(() => {
    setIsPressed(true);
    setPressCount((c) => c + 1);

    if (animationId === 'ripple') {
      spawnRipple('ripple');
    } else if (animationId === 'halo') {
      spawnRipple('halo');
    }

    if (releaseTimer.current) {
      window.clearTimeout(releaseTimer.current);
    }
    releaseTimer.current = window.setTimeout(() => {
      setIsPressed(false);
    }, 95);
  }, [animationId, spawnRipple]);

  useEffect(() => {
    if (externalPressKey > 0) {
      triggerVisualPress();
    }
  }, [externalPressKey, triggerVisualPress]);

  useEffect(() => {
    if (centuryPulseKey > 0) {
      spawnRipple('century');
    }
  }, [centuryPulseKey, spawnRipple]);

  useEffect(() => {
    return () => {
      if (releaseTimer.current) {
        window.clearTimeout(releaseTimer.current);
      }
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    triggerVisualPress();
    onPress();
  };

  const getPressTransform = () => {
    if (!isPressed) {
      return { scale: 1, rotate: 0 };
    }
    switch (animationId) {
      case 'recoil':
        return { scale: 0.92, rotate: 0 };
      case 'chronograph':
        return { scale: 0.96, rotate: pressCount % 2 === 0 ? 4 : -4 };
      case 'monolith':
        return { scale: 0.94, rotate: 0 };
      default:
        return { scale: 0.965, rotate: 0 };
    }
  };

  const getSpringTransition = () => {
    if (animationId === 'recoil') {
      return { type: 'spring' as const, stiffness: 580, damping: 18, mass: 0.65 };
    }
    if (animationId === 'monolith') {
      return { type: 'spring' as const, stiffness: 420, damping: 28, mass: 0.9 };
    }
    return { type: 'spring' as const, stiffness: 620, damping: 32, mass: 0.55 };
  };

  const animState = getPressTransform();

  return (
    <div className="relative flex items-center justify-center select-none">
      {/* Concentric feedback rings */}
      <AnimatePresence>
        {ripples.map((r) => (
          <motion.span
            key={r.id}
            aria-hidden="true"
            initial={{
              scale: 1,
              opacity: r.variant === 'century' ? 0.55 : 0.35,
            }}
            animate={{
              scale: r.variant === 'century' ? 1.52 : r.variant === 'halo' ? 1.24 : 1.36,
              opacity: 0,
            }}
            exit={{ opacity: 0 }}
            transition={{
              duration: r.variant === 'century' ? 0.58 : 0.34,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{
              border:
                r.variant === 'century'
                  ? `2px solid ${theme.accent}`
                  : r.variant === 'halo'
                    ? `3px solid ${theme.accent}`
                    : `1px solid ${theme.text}`,
            }}
          />
        ))}
      </AnimatePresence>

      {/* Main circular +1 button */}
      <motion.button
        type="button"
        disabled={disabled}
        aria-label="Add one click"
        onPointerDown={handlePointerDown}
        onKeyDown={(e) => {
          // Handled globally so Space/Enter never double-fires when focused
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
          }
        }}
        animate={animState}
        transition={getSpringTransition()}
        whileHover={disabled ? undefined : { scale: 1.015 }}
        className="relative flex h-52 w-52 cursor-pointer items-center justify-center rounded-full select-none outline-none focus-visible:ring-2 focus-visible:ring-offset-4 disabled:cursor-default disabled:opacity-50 sm:h-60 sm:w-60"
        style={{
          backgroundColor: theme.buttonBg,
          color: theme.buttonText,
          border: `1px solid ${theme.buttonBorder}`,
          boxShadow: theme.isDark
            ? '0 20px 50px -24px rgba(0, 0, 0, 0.75)'
            : '0 20px 45px -24px rgba(17, 17, 17, 0.28)',
          // @ts-expect-error CSS custom ring color via Tailwind outline
          '--tw-ring-color': theme.accent,
          '--tw-ring-offset-color': theme.bg,
        }}
      >
        <span className="font-counter text-4xl font-semibold tracking-tight sm:text-5xl">
          +1
        </span>
      </motion.button>
    </div>
  );
}
