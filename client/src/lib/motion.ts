export const EMIL_EASE = [0.32, 0.72, 0, 1] as const;

export const EMIL_SPRING = {
  type: "spring" as const,
  stiffness: 460,
  damping: 34,
  mass: 0.8,
};

export const ICON_MORPH = {
  initial: { scale: 0.55, opacity: 0, filter: "blur(3px)" },
  animate: { scale: 1, opacity: 1, filter: "blur(0px)" },
  exit: { scale: 0.55, opacity: 0, filter: "blur(3px)" },
  transition: { duration: 0.16, ease: EMIL_EASE },
};
