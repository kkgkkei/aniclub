import { SubmitForm } from "@/components/submit-form";

export const metadata = { title: "イベント追加依頼", robots: { index: false } };

export default function SubmitPage() {
  return (
    <main id="main" className="mx-auto max-w-2xl px-4 py-6">
      <p className="text-xs tracking-[0.28em] text-[#b8fff8]">REQUEST</p>
      <h1 className="font-display text-4xl">イベント追加依頼</h1>
      <p className="mt-2 text-sm text-[#d5d0e0]">告知ポストのURLを貼ると、内容を読み取って追加依頼として送ります。</p>
      <SubmitForm />
    </main>
  );
}
