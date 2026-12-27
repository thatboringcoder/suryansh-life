import paper from "../research/RideSure.md?raw";
export function GET() {
  return new Response(paper, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": 'attachment; filename="RideSure-research.md"',
    },
  });
}
