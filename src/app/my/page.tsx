import type { Metadata } from "next";
import { MyList } from "@/components/my-list";
import { listEvents } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "MY LIST",
  robots: { index: false },
};

export default async function MyPage() {
  const events = await listEvents();
  return <MyList events={events} />;
}
