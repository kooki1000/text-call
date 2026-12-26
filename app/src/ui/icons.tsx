import type { SVGProps } from "react";

// Passed to Astryx's <Icon>, which sizes and colors them.
const stroke = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export function PhoneIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="0 0 24 24" fill="currentColor">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

export function ShareIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} {...stroke}>
      <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
      <path d="M16 7l-4-4-4 4" />
      <path d="M12 3v12" />
    </svg>
  );
}

export function ClearIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="0 0 20 20">
      <circle cx="10" cy="10" r="10" fill="currentColor" fillOpacity="0.24" />
      <path d="M6.8 6.8l6.4 6.4M13.2 6.8l-6.4 6.4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

export function PencilIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} {...stroke}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z" />
    </svg>
  );
}

export function HangUpIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 8.5c-4 0-7.6 1.3-10.2 3.4a1.5 1.5 0 0 0-.1 2.2l2 2c.5.5 1.3.6 1.9.2l2.300-1.500c.4-.3.7-.8.7-1.300v-1.700c1.100-.3 2.200-.4 3.400-.4s2.300.1 3.400.4v1.700c0 .5.3 1 .7 1.300l2.300 1.5c.6.4 1.4.3 1.9-.2l2-2a1.5 1.5 0 0 0-.1-2.2C19.6 9.800 16 8.500 12 8.500z" />
    </svg>
  );
}
