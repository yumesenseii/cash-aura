export const iconProps = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

export function ArchiveIcon() {
  return (
    <svg {...iconProps}>
      <path d="M4 5h16v4H4zM6 9v10h12V9M10 13h4" />
    </svg>
  );
}

export function RestoreIcon() {
  return (
    <svg {...iconProps}>
      <path d="M5 5v5h5M5.5 10a7.5 7.5 0 1 1-1 5" />
    </svg>
  );
}

export function TrashIcon() {
  return (
    <svg {...iconProps}>
      <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5" />
    </svg>
  );
}

export function SaveIcon() {
  return (
    <svg {...iconProps}>
      <path d="M4 8h16v11H4zM4 8l12-4v4M12 11v5M9.5 13.5h5" />
    </svg>
  );
}

export function PaidIcon() {
  return (
    <svg {...iconProps}>
      <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 12.5l2.7 2.7L16 9.5" />
    </svg>
  );
}
