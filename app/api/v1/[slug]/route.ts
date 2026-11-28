import { publicCorsPreflightResponse } from "@/lib/public-api-cors";
import {
  handlePublicDelete,
  handlePublicGet,
  handlePublicPost,
  handlePublicUpdate,
} from "@/lib/public-api-handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// /api/v1/{slug} always uses the worksheet chosen when the API was created.
// /api/v1/{slug}/tabs/{tab} (see tabs/[tab]/route.ts) runs the same handlers
// on another tab when the API allows it.
type Context = { params: Promise<{ slug: string }> };

export async function OPTIONS() {
  return publicCorsPreflightResponse();
}

export async function GET(request: Request, { params }: Context) {
  return handlePublicGet(request, params, null);
}

export async function POST(request: Request, { params }: Context) {
  return handlePublicPost(request, params, null);
}

export async function PUT(request: Request, { params }: Context) {
  return handlePublicUpdate(request, params, null, "replace");
}

export async function PATCH(request: Request, { params }: Context) {
  return handlePublicUpdate(request, params, null, "patch");
}

export async function DELETE(request: Request, { params }: Context) {
  return handlePublicDelete(request, params, null);
}
