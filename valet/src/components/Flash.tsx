export default function Flash({ error, ok }: { error?: string; ok?: string }) {
  if (error) return <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>;
  if (ok) return <p className="mb-4 rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-800">{ok}</p>;
  return null;
}
