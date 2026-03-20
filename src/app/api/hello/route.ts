export async function GET() {
  return Response.json({
    message: "Hello, world!",
    method: "GET",
  });
}

export async function PUT() {
  return Response.json({
    message: "Hello, world!",
    method: "PUT",
  });
}
