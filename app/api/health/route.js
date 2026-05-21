export const dynamic = "force-static";

export async function GET() {
  return Response.json({
    status: "ok",
    service: "pdf-editor",
    timestamp: Date.now(),
  });
}
