import dynamic from "next/dynamic";

// The editor uses pdfjs-dist + DOM APIs and must run only on the client.
const Editor = dynamic(() => import("@/components/Editor"), { ssr: false });

export default function HomePage() {
  return <Editor />;
}
