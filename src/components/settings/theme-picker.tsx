"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Segmented } from "@/components/segmented";

export function ThemePicker() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- theme is only known after mount
  useEffect(() => setMounted(true), []);
  return (
    <Segmented
      label="Appearance"
      value={(mounted ? theme : "system") as "system" | "light" | "dark"}
      options={[
        { value: "system", label: "Auto" },
        { value: "light", label: "Light" },
        { value: "dark", label: "Dark" },
      ]}
      onChange={setTheme}
    />
  );
}
