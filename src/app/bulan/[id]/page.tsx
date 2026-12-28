import type { ReactNode } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MONTHS, getMonthById } from "@/data/months";
import MemoryWheel from "@/components/MemoryWheel";
import ParallaxPhotostrip from "@/components/templates/ParallaxPhotostrip";
import StackedCards from "@/components/templates/StackedCards";
import MemoryTable from "@/components/templates/MemoryTable";
import FilmRoll from "@/components/templates/FilmRoll";
import YearMosaic from "@/components/templates/YearMosaic";
import DecemberEnding from "@/components/templates/DecemberEnding";
import MonthPager from "@/components/MonthPager";

export function generateStaticParams() {
  return MONTHS.filter((m) => m.id >= 2).map((m) => ({
    id: String(m.id),
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const month = getMonthById(Number(id));
  if (!month) {
    return { title: "Bulan tidak ditemukan · 2026" };
  }
  return {
    title: `${month.name} · The Days We Keep · 2026`,
    description: month.subtitle,
  };
}

export default async function MonthPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const monthId = Number(id);
  const month = getMonthById(monthId);

  if (!month || monthId === 1) {
    notFound();
  }

  let content: ReactNode;

  switch (month.template) {
    case "wheel":
      content = (
        <MemoryWheel
          month={month}
          direction={month.direction === "ccw" ? "ccw" : "cw"}
          align={month.align ?? "left"}
        />
      );
      break;
    case "parallax":
      content = <ParallaxPhotostrip month={month} rows={month.rows ?? 3} />;
      break;
    case "stack":
      content = <StackedCards month={month} angled={month.angled ?? false} />;
      break;
    case "table":
      content = <MemoryTable month={month} textured={month.textured ?? false} />;
      break;
    case "film":
      content = (
        <FilmRoll
          month={month}
          direction={month.direction === "rtl" ? "rtl" : "ltr"}
        />
      );
      break;
    case "mosaic":
      content = <YearMosaic month={month} />;
      break;
    case "ending":
    default:
      content = <DecemberEnding month={month} />;
      break;
  }

  return (
    <div>
      {content}
      {month.template !== "ending" && <MonthPager currentMonthId={month.id} />}
    </div>
  );
}
