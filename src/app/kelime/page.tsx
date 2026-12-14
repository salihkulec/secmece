import { WordUp } from "@/components/WordUp";

export const metadata = { title: "Kelime" };

export default function WordPage() {
  return (
    <section className="wrap hl">
      <h1>Kelime</h1>
      <p className="muted" style={{ margin: 0 }}>
        5 harfli kelimeyi 6 denemede bul.
      </p>
      <WordUp />
    </section>
  );
}
