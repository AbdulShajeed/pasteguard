import type { Metadata } from "next";
import { Checker } from "@/components/checker";
import { ScanHistory } from "@/components/scan-history";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Check text | PasteGuard",
  description: "Paste text to find hidden instructions in it. Nothing leaves your browser.",
};

export default function CheckPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-6 pb-20 outline-none">
        <h1 className="text-3xl font-semibold tracking-tight">Check text</h1>
        <p className="mt-2 max-w-2xl text-zinc-600 dark:text-zinc-400">
          Paste text you are about to give to an AI. PasteGuard lists anything hidden in it and where it is.
          It only reads and flags; it never follows anything it finds.
        </p>
        <Checker />
        <ScanHistory />
      </main>
    </>
  );
}
