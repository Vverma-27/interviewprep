"use client";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "next-themes";
import React from "react";

const ThemeToggle = ({ className }: { className?: string }) => {
  const { theme, setTheme } = useTheme();

  function toggleTheme() {
    setTheme(theme === "dark" ? "light" : "dark");
  }
  return (
    <button
      onClick={toggleTheme}
      className={`p-2 z-100 rounded-md border hover:bg-neutral-200 dark:hover:bg-neutral-700 transition ${className}`}
    >
      {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
};

export default ThemeToggle;
