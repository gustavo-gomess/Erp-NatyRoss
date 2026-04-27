"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[40vh] text-center px-4">
      <p className="text-4xl mb-4">⚠️</p>
      <h2 className="text-lg font-bold text-gray-800 mb-2">Algo deu errado</h2>
      <p className="text-sm text-gray-500 mb-6 max-w-sm">
        {error.message || "Ocorreu um erro inesperado ao carregar esta página."}
      </p>
      <button
        onClick={reset}
        className="bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors"
      >
        Tentar novamente
      </button>
    </div>
  );
}
