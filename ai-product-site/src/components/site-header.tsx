"use client";

import Link from "next/link";
import { motion } from "framer-motion";

import { ThemeToggle } from "@/components/theme-toggle";

export function SiteHeader() {
  return (
    <motion.header
      initial={{ y: -12, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-50 w-full border-b border-border/50"
    >
      <div className="glass mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="text-foreground flex items-center gap-2 text-sm font-semibold tracking-tight"
        >
          <span className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-lg text-xs font-bold shadow-sm">
            拆
          </span>
          <span>内容拆解台</span>
        </Link>

        <div className="flex items-center gap-1">
          <ThemeToggle />
        </div>
      </div>
    </motion.header>
  );
}
