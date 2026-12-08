import { AlertTriangle } from "lucide-react";

export function FormError({ error }: { error?: string }) {
  if (!error) return null;
  return (
    <p className="message error" role="alert">
      <AlertTriangle size={15} />
      <span>{error}</span>
    </p>
  );
}
