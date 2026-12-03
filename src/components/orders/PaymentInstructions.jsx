const METHOD_COPY = {
  mtn_momo: (settings) =>
    settings.momo_number
      ? `Send the total to ${settings.momo_number}${settings.momo_name ? ` (${settings.momo_name})` : ''} and send us the transaction reference.`
      : 'We will share the MTN Mobile Money collection number with your order confirmation.',
  airtel_money: (settings) =>
    settings.airtel_number
      ? `Send the total to ${settings.airtel_number}${settings.airtel_name ? ` (${settings.airtel_name})` : ''} and send us the transaction reference.`
      : 'We will share the Airtel Money number with your order confirmation.',
  bank_transfer: (settings) =>
    settings.bank_details || 'Our bank details will be sent with your order confirmation.',
  cash_on_delivery: () => 'Pay the balance in cash when your furniture is delivered and checked in place.',
};

const LABELS = {
  mtn_momo: 'MTN Mobile Money',
  airtel_money: 'Airtel Money',
  bank_transfer: 'Bank transfer',
  cash_on_delivery: 'Cash on delivery',
};

export default function PaymentInstructions({ method, settings = {} }) {
  const build = METHOD_COPY[method];
  return (
    <div className="border border-wood/25 bg-white/60 p-5">
      <p className="label-caps text-wood">Payment · {LABELS[method] || 'To be confirmed'}</p>
      <p className="mt-3 text-[0.85rem] leading-relaxed text-forest/70">
        {build ? build(settings) : 'Our team will confirm payment details with you.'}
      </p>
      <p className="mt-3 text-[0.72rem] leading-relaxed text-forest/45">
        Your order is reserved once payment is confirmed by our team. {settings.payment_note || ''}
      </p>
    </div>
  );
}