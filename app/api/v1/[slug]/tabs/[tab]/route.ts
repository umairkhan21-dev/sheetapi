import { publicCorsPreflightResponse } from "@/lib/public-api-cors";
import {
  handlePublicDelete,
  handlePublicGet,
  handlePublicPost,
  handlePublicUpdate,
} from "@/lib/public-api-handlers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// /api/v1/{slug}/tabs/{tab}: the same endpoint as /api/v1/{slug}, on the tab
// whose title is {tab} (URL-encoded, so "My Tab" is My%20Tab). A tab other
// than the API's own worksheet needs "Allow other tabs" on the API.
type Context = { params: Promise<{ slug: string; tab: string }> };

async function split(params: Context["params"]) {
  const { slug, tab } = await params;
  return { slugParams: Promise.resolve({ slug }), tab };
}

export async function OPTIONS() {
  return publicCorsPreflightResponse();
}

export async function GET(request: Request, { params }: Context) {
  const { slugParams, tab } = await split(params);
  return handlePublicGet(request, slugParams, tab);
}

export async function POST(request: Request, { params }: Context) {
  const { slugParams, tab } = await split(params);
  return handlePublicPost(request, slugParams, tab);
}

export async function PUT(request: Request, { params }: Context) {
  const { slugParams, tab } = await split(params);
  return handlePublicUpdate(request, slugParams, tab, "replace");
}

export async function PATCH(request: Request, { params }: Context) {
  const { slugParams, tab } = await split(params);
  return handlePublicUpdate(request, slugParams, tab, "patch");
}

export async function DELETE(request: Request, { params }: Context) {
  const { slugParams, tab } = await split(params);
  return handlePublicDelete(request, slugParams, tab);
}
