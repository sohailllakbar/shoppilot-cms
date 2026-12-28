import type { ReactNode } from "react";

const icons = {
  menu: <path d="M4 7.5h16M4 12h16M4 16.5h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.500 2.600 3.800 5.600 3.800 9s-1.300 6.400-3.800 9c-2.500-2.600-3.800-5.600-3.800-9S9.500 5.600 12 3Z" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  alert: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5v5.5M12 16v.2" /></>,
  down: <path d="m6 9.5 6 6 6-6" />,
  tag: <><path d="M12.6 3.5H20v7.4l-8.6 8.6a1.5 1.5 0 0 1-2.1 0l-5.3-5.3a1.5 1.5 0 0 1 0-2.1z" /><circle cx="16.3" cy="7.2" r="1.1" /></>,
  gift: <><path d="M4 11h16v9H4zM3 7.5h18V11H3zM12 7.5V20" /><path d="M12 7.5C10.5 4 6.5 3.6 6.5 5.8c0 1.5 2.5 1.7 5.5 1.7s5.5-.2 5.5-1.7c0-2.2-4-1.8-5.5 1.7z" /></>,
  truck: <><path d="M3 6.5h11v10H3zM14 10h3.8l3.2 3.2v3.3h-7" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17.5" cy="17.5" r="1.8" /></>,
  cash: <><rect x="3" y="6.5" width="18" height="11" rx="1.5" /><circle cx="12" cy="12" r="2.5" /></>,
  bank: <path d="m4 9.5 8-5 8 5M5 19.5h14M6.5 9.5v7M12 9.5v7M17.5 9.5v7" />,
  returns: <path d="M4.5 9.5h10a5 5 0 0 1 0 10H9M4.5 9.5l4-4M4.5 9.5l4 4" />,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.3-4.3" /></>,
  account: <><circle cx="12" cy="8" r="3.75" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></>,
  heart: <path d="M12 20.5 4.6 13a4.9 4.9 0 0 1 0-6.9 4.8 4.8 0 0 1 6.8 0l.6.6.6-.6a4.8 4.8 0 0 1 6.8 0 4.9 4.9 0 0 1 0 6.9Z" />,
  bag: <><path d="M5.5 8h13l.8 12.5H4.7Z" /><path d="M8.8 10.5V7a3.2 3.2 0 0 1 6.4 0v3.5" /></>,
  parcel: <><path d="m12 3.5 8 4.3v8.4l-8 4.3-8-4.3V7.8Z" /><path d="m4 7.8 8 4.3 8-4.3M12 12.1v8.4" /></>,
  mail: <><rect x="3.5" y="5.5" width="17" height="13" rx="1.5" /><path d="m4 7 8 6 8-6" /></>,
  phone: <path d="M5.5 4h3l1.5 4-2 1.6a11 11 0 0 0 6.4 6.4L16 14l4 1.5v3a1.5 1.5 0 0 1-1.5 1.5C11 20 4 13 4 5.5A1.5 1.5 0 0 1 5.5 4Z" />,
  pin: <><path d="M12 21s6.5-5.5 6.5-10.8a6.5 6.5 0 1 0-13 0C5.5 15.5 12 21 12 21Z" /><circle cx="12" cy="10" r="2.3" /></>,
  help: <><circle cx="12" cy="12" r="8.5" /><path d="M9.8 9.7a2.3 2.3 0 1 1 3.3 2.1c-.7.35-1.1.8-1.1 1.6v.3M12 16.3v.1" /></>,
  chat: <path d="M4 20.5 5.3 16A8.3 8.3 0 1 1 8.2 18.9Z" />,
  lock: <><rect x="5.5" y="10.5" width="13" height="9.5" rx="1.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></>
} satisfies Record<string, ReactNode>;

export type LineIconName = keyof typeof icons;

/** Thin line icons, all with the same line. */
export function LineIcon({ name, className = "h-[22px] w-[22px]" }: { name: LineIconName; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {icons[name]}
    </svg>
  );
}
