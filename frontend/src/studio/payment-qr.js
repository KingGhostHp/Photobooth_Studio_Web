export function hasPaymentRecipient(bank) {
  return Boolean(bank?.accountNumber && bank.accountHolder?.trim() && bank.bankBin);
}

export function paymentQrUrl(bank, amount, reference) {
  if (!hasPaymentRecipient(bank) || !(amount > 0) || !reference) return null;
  if (bank.qrType === "custom_image" && bank.customQrImage)
    return bank.customQrImage;

  const url = new URL("https://vietqr.app/img");
  url.search = new URLSearchParams({
    acc: bank.accountNumber,
    bank: bank.bankBin,
    amount: String(amount),
    des: reference,
    template: "compact",
  }).toString();
  return url.href;
}
