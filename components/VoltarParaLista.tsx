"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

const CLASSES =
  "mb-6 inline-block text-sm font-medium text-secondary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function hrefDaLista(ref: string | null): string {
  return ref ? `/?${ref}` : "/";
}

function LinkVoltar({ href }: { href: string }) {
  return (
    <Link href={href} className={CLASSES}>
      ← Voltar para a lista
    </Link>
  );
}

function LinkComFiltros() {
  const searchParams = useSearchParams();
  return <LinkVoltar href={hrefDaLista(searchParams.get("ref"))} />;
}

/**
 * US-O42 — o `?ref=` é lido no navegador. Ler `searchParams` no servidor tornava a ficha
 * dinâmica e rodava uma função a cada acesso.
 */
export function VoltarParaLista() {
  return (
    <Suspense fallback={<LinkVoltar href="/" />}>
      <LinkComFiltros />
    </Suspense>
  );
}
