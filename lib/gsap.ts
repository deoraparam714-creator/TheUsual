'use client';

import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Register once, on the client only.
if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger, useGSAP);

/** The house ease: fast out, long settle (same curve as --ease-out-expo). */
export const EASE_OUT = 'expo.out';

export { gsap, ScrollTrigger, useGSAP };
