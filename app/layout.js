import "./globals.css";

export const metadata = {
  title: "PDF Editor — edit, sign, annotate",
  description:
    "A simple, beautiful PDF editor. Add text, images, signatures, shapes, and freehand drawings. Everything runs in your browser.",
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
