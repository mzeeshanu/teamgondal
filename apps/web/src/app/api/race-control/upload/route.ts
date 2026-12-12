import { revalidatePath } from "next/cache";
import { bff } from "@/data/bff";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ ok: false, message: "Could not read the uploaded files." }, { status: 400 });
  }

  try {
    const res = await fetch(bff.url("/v1/race-control/upload"), {
      method: "POST",
      body: form,
      cache: "no-store",
      signal: AbortSignal.timeout(180_000),
    });
    const data = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
    if (data?.ok) {
      revalidatePath("/race-control");
      revalidatePath("/races");
      revalidatePath("/", "layout");
    }
    return Response.json(
      data && typeof data.message === "string" ? data : { ok: false, message: `The BFF answered ${res.status}.` },
      { status: res.ok ? 200 : res.status || 502 },
    );
  } catch {
    return Response.json({ ok: false, message: "Could not reach the BFF to upload content." }, { status: 502 });
  }
}
