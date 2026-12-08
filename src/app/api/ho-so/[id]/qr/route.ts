import QRCode from "qrcode";
import { customerLoans, getCustomerLookup } from "@/lib/customer-lookup";
import { getStaff } from "@/lib/supabase/server";
import { isLoanId, paymentDue } from "@/lib/loans";
import { vietQrPayload } from "@/lib/vietqr";

const responseHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Resource-Policy": "same-origin",
};

const qrColumns = "status,pay_amount,bank_code,account_no,transfer_note,qr_mode,qr_image";

async function readQrLoan(id: string) {
  const lookup = await getCustomerLookup();
  if (lookup && (!lookup.loanId || lookup.loanId === id)) {
    const result = await customerLoans(lookup, id).select(qrColumns).maybeSingle();
    if (result.data || result.error) return result;
  }

  const staff = await getStaff();
  if (!staff || staff.needsMfa) return { data: null, error: null };
  return staff.supabase.from("loans").select(qrColumns).eq("id", id).maybeSingle();
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isLoanId(id)) return new Response(null, { status: 404, headers: responseHeaders });
  const { data, error } = await readQrLoan(id);
  if (error) return new Response(null, { status: 503, headers: responseHeaders });
  if (!data || !paymentDue(data)) return new Response(null, { status: 404, headers: responseHeaders });

  const payload = data.qr_mode === "auto" ? vietQrPayload(data) : null;
  const png = payload ? await QRCode.toBuffer(payload, { width: 512, margin: 4, errorCorrectionLevel: "M" })
    : data.qr_image && Buffer.from(data.qr_image, "base64");
  if (!png) return new Response(null, { status: 404, headers: responseHeaders });

  const download = new URL(request.url).searchParams.get("tai") === "1";
  return new Response(new Uint8Array(png), {
    headers: {
      ...responseHeaders,
      "Content-Type": "image/png",
      "Content-Disposition": download ? 'attachment; filename="VayNhanh24-QR.png"' : "inline",
    },
  });
}
