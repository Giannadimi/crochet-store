"use client";

import Link from "next/link";
import { useI18n } from "@/components/I18nProvider";

export default function NotFound() {
  const { m, href } = useI18n();
  return (
    <div className="mx-auto max-w-md px-5 py-16 text-center md:py-20">
      <h1 className="title">{m.notFound.title}</h1>
      <p className="mt-4 text-ink-soft">{m.notFound.text}</p>
      <Link href={href("/")} className="btn-primary mt-8">{m.notFound.back}</Link>
    </div>
  );
}
