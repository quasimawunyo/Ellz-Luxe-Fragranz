"use client";

import { useEffect, useRef } from "react";

const trapStyle = {
  position: "absolute",
  left: "-9999px",
  width: "1px",
  height: "1px",
  overflow: "hidden",
} as const;

export function FormGuard() {
  const opened = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (opened.current) opened.current.value = String(Date.now());
  }, []);
  return (
    <>
      <input ref={opened} type="hidden" name="openedAt" defaultValue="" />
      <div aria-hidden="true" inert style={trapStyle}>
        <input
          type="text"
          name="company_website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          defaultValue=""
        />
      </div>
    </>
  );
}
