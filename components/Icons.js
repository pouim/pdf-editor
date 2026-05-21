// Minimal stroked icons (Lucide-style). 24x24 viewBox, currentColor.

const Svg = ({ children, ...props }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    {children}
  </svg>
);

export const SelectIcon = (p) => (
  <Svg {...p}>
    <path d="M5 3l14 7-6 2-2 6-6-15z" />
  </Svg>
);

export const TextIcon = (p) => (
  <Svg {...p}>
    <path d="M4 6h16M12 6v14M9 20h6" />
  </Svg>
);

export const ImageIcon = (p) => (
  <Svg {...p}>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <path d="M21 15l-5-5L5 21" />
  </Svg>
);

export const SignatureIcon = (p) => (
  <Svg {...p}>
    <path d="M3 17c3-1 5-7 8-7s3 6 6 5 4-3 4-3" />
    <path d="M3 21h18" />
  </Svg>
);

export const RectIcon = (p) => (
  <Svg {...p}>
    <rect x="4" y="6" width="16" height="12" rx="1" />
  </Svg>
);

export const EllipseIcon = (p) => (
  <Svg {...p}>
    <ellipse cx="12" cy="12" rx="8" ry="6" />
  </Svg>
);

export const DrawIcon = (p) => (
  <Svg {...p}>
    <path d="M12 19l7-7-3-3-7 7v3h3z" />
    <path d="M14 5l3 3" />
  </Svg>
);

export const DownloadIcon = (p) => (
  <Svg {...p}>
    <path d="M12 3v12" />
    <path d="M7 10l5 5 5-5" />
    <path d="M5 21h14" />
  </Svg>
);

export const UploadIcon = (p) => (
  <Svg {...p}>
    <path d="M12 21V9" />
    <path d="M7 14l5-5 5 5" />
    <path d="M5 3h14" />
  </Svg>
);

export const FileIcon = (p) => (
  <Svg {...p}>
    <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
    <path d="M14 3v6h6" />
  </Svg>
);

export const ZoomInIcon = (p) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-4.3-4.3M11 8v6M8 11h6" />
  </Svg>
);

export const ZoomOutIcon = (p) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-4.3-4.3M8 11h6" />
  </Svg>
);

export const TrashIcon = (p) => (
  <Svg {...p}>
    <path d="M3 6h18" />
    <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
  </Svg>
);

export const UndoIcon = (p) => (
  <Svg {...p}>
    <path d="M3 7v6h6" />
    <path d="M3 13c2-4 6-7 11-6 4 .7 7 4 7 8s-3 7-7 8" />
  </Svg>
);

export const RedoIcon = (p) => (
  <Svg {...p}>
    <path d="M21 7v6h-6" />
    <path d="M21 13c-2-4-6-7-11-6-4 .7-7 4-7 8s3 7 7 8" />
  </Svg>
);

export const PlusIcon = (p) => (
  <Svg {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);

export const CloseIcon = (p) => (
  <Svg {...p}>
    <path d="M6 6l12 12M6 18L18 6" />
  </Svg>
);
