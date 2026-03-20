export async function GET(
  _req: Request,
  { params }: { params: Promise<{ name: string }> }
) {
  const { name } = await params;
  return Response.json({
    message: `Hello, ${name}!`,
  });
}
