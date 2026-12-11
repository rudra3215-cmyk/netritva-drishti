"use client";

import { CountUp } from "./stat";

/**
 * A whole number in Indian grouping that counts to its new value over 600ms
 * when it changes. Server pages can use it, since it takes no function props.
 * Signs, units and "%" stay outside, as plain text next to it.
 */
export function Num({ value }: { value: number }) {
  return <CountUp value={value} />;
}
