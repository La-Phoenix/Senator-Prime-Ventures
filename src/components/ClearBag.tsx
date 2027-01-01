"use client";
import { useEffect } from "react";
import { setBag } from "@/lib/bag";
export function ClearBag() { useEffect(() => setBag([]), []); return null; }
