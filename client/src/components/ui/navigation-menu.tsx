// components/animated-nav-framer.tsx
"use client";

import * as React from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, useScroll, useMotionValueEvent, type Variants } from "framer-motion";
import { ShieldCheck, Menu } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { name: "Workbench", href: "/" },
  { name: "Synthetic Lab", href: "/synthetic-lab" },
  { name: "Audit History", href: "/audit-history" },
  { name: "Policy Presets", href: "/presets" },
  { name: "Auth", href: "/auth" },
];

const EXPAND_SCROLL_THRESHOLD = 80;

const containerVariants: Variants = {
  expanded: {
    y: 0,
    opacity: 1,
    width: "auto",
    transition: {
      y: { type: "spring", damping: 18, stiffness: 250 },
      opacity: { duration: 0.3 },
      type: "spring",
      damping: 20,
      stiffness: 300,
      staggerChildren: 0.07,
      delayChildren: 0.2,
    },
  },
  collapsed: {
    y: 0,
    opacity: 1,
    width: "3.2rem",
    transition: {
      type: "spring",
      damping: 20,
      stiffness: 300,
      when: "afterChildren",
      staggerChildren: 0.05,
      staggerDirection: -1,
    },
  },
};

const logoVariants: Variants = {
  expanded: { opacity: 1, x: 0, rotate: 0, transition: { type: "spring", damping: 15 } },
  collapsed: { opacity: 0, x: -25, rotate: -180, transition: { duration: 0.3 } },
};

const itemVariants: Variants = {
  expanded: { opacity: 1, x: 0, scale: 1, transition: { type: "spring", damping: 15 } },
  collapsed: { opacity: 0, x: -20, scale: 0.95, transition: { duration: 0.2 } },
};

const collapsedIconVariants: Variants = {
  expanded: { opacity: 0, scale: 0.8, transition: { duration: 0.2 } },
  collapsed: { 
    opacity: 1, 
    scale: 1,
    transition: {
      type: "spring",
      damping: 15,
      stiffness: 300,
      delay: 0.15,
    }
  },
};

export function AnimatedNavFramer() {
  const [isExpanded, setExpanded] = React.useState(true);
  const location = useLocation();
  
  const { scrollY } = useScroll();
  const lastScrollY = React.useRef(0);
  const scrollPositionOnCollapse = React.useRef(0);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const previous = lastScrollY.current;
    
    if (isExpanded && latest > previous && latest > 150) {
      setExpanded(false);
      scrollPositionOnCollapse.current = latest; 
    } 
    else if (!isExpanded && latest < previous && (scrollPositionOnCollapse.current - latest > EXPAND_SCROLL_THRESHOLD)) {
      setExpanded(true);
    }
    
    lastScrollY.current = latest;
  });

  const handleNavClick = (e: React.MouseEvent) => {
    if (!isExpanded) {
      e.preventDefault();
      setExpanded(true);
    }
  };

  return (
    <header className="fixed top-5 left-1/2 -translate-x-1/2 z-50 pointer-events-auto">
      <motion.nav
        aria-label="Floating Application Navigation"
        initial={{ y: -80, opacity: 0 }}
        animate={isExpanded ? "expanded" : "collapsed"}
        variants={containerVariants}
        whileHover={!isExpanded ? { scale: 1.08 } : {}}
        whileTap={!isExpanded ? { scale: 0.95 } : {}}
        onClick={handleNavClick}
        className={cn(
          "flex items-center overflow-hidden rounded-full border border-vault-700/80 bg-vault-950/90 shadow-[0_10px_35px_rgba(0,0,0,0.6)] backdrop-blur-md h-12 text-slate-100 ring-1 ring-white/10",
          !isExpanded && "cursor-pointer justify-center hover:border-cyan-500/60 hover:shadow-[0_0_20px_rgba(6,182,212,0.3)] transition-all"
        )}
      >
        {/* Brand Logo & Name */}
        <motion.div
          variants={logoVariants}
          className="flex-shrink-0 flex items-center space-x-2 pl-4 pr-3 text-cyan-400 font-bold"
        >
          <Link to="/" className="flex items-center space-x-1.5 focus:outline-none focus:ring-1 focus:ring-cyan-400 rounded-full p-0.5">
            <div className="w-7 h-7 rounded-full bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center">
              <ShieldCheck className="h-4 w-4 text-cyan-400" />
            </div>
            <span className="text-xs tracking-tight text-white font-extrabold hidden sm:inline">
              ZeroEgress
            </span>
          </Link>
        </motion.div>
        
        {/* Navigation Link Items */}
        <motion.div
          className={cn(
            "flex items-center gap-1 sm:gap-2 pr-4 pl-1",
            !isExpanded && "pointer-events-none"
          )}
        >
          {navItems.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <motion.div key={item.name} variants={itemVariants}>
                <Link
                  to={item.href}
                  onClick={(e) => e.stopPropagation()}
                  className={cn(
                    "text-xs font-semibold transition-all px-2.5 py-1.5 rounded-full block whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-cyan-400",
                    isActive
                      ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm"
                      : "text-slate-300 hover:text-white hover:bg-vault-800/80"
                  )}
                >
                  {item.name}
                </Link>
              </motion.div>
            );
          })}
        </motion.div>
        
        {/* Collapsed Pill Floating Icon */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <motion.div
            variants={collapsedIconVariants}
            animate={isExpanded ? "expanded" : "collapsed"}
            className="text-cyan-400"
          >
            <Menu className="h-5 w-5" />
          </motion.div>
        </div>
      </motion.nav>
    </header>
  );
}

export default AnimatedNavFramer;
