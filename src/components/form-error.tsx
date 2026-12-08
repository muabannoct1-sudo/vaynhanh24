export function FormError({ error }: { error?: string }) {
  return error && <p className="message error" role="alert">{error}</p>;
}
