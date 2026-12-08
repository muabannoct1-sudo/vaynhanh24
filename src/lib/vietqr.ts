import { getBankBin, maxQrAccount, maxQrNote } from "./loans";

function field(tag: string, value: string) {
  return tag + String(value.length).padStart(2, "0") + value;
}

function checksum(data: string) {
  let crc = 0xffff;
  for (const byte of Buffer.from(data, "ascii")) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function validQrNote(note: string) {
  return note.length <= maxQrNote && /^[\x20-\x7E]*$/.test(note);
}

export function vietQrPayload(loan: { bank_code: string; account_no: string; pay_amount: number; transfer_note: string }) {
  const bin = getBankBin(loan.bank_code);
  if (!bin || loan.account_no.length > maxQrAccount || !validQrNote(loan.transfer_note)) return null;

  // NAPAS QR IBFT to Account (QRIBFTTA), denominated in VND.
  const beneficiary = field("00", bin) + field("01", loan.account_no);
  const merchant = field("00", "A000000727") + field("01", beneficiary) + field("02", "QRIBFTTA");
  const additionalData = loan.transfer_note ? field("62", field("08", loan.transfer_note)) : "";
  const payload = field("00", "01") + field("01", "12") + field("38", merchant)
    + field("53", "704") + field("54", String(loan.pay_amount)) + field("58", "VN") + additionalData + "6304";
  return payload + checksum(payload);
}
