"use client";

import { motion } from "motion/react";
import { Children, isValidElement } from "react";

/** Staggered entrance animation for server-rendered lists (respects reduced motion). */
export function FadeInList({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.ul
      className={className}
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.03 } } }}
    >
      {Children.toArray(children).map((child) => (
        <motion.li
          key={isValidElement(child) ? child.key : undefined}
          variants={{
            hidden: { opacity: 0, y: 10 },
            show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } },
          }}
        >
          {child}
        </motion.li>
      ))}
    </motion.ul>
  );
}
