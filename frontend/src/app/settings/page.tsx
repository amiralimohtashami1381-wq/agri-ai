"use client";

import { useEffect } from "react";

export default function SettingsRedirectPage() {
  useEffect(() => {
    window.location.href = "/profile";
  }, []);
  return null;
}
