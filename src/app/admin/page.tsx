import { AdminConsole, AdminLogin } from "@/components/admin-console";
import { isAdmin } from "@/lib/auth";
import { databaseKind, getSettings, listAffiliateItems, listEvents } from "@/lib/db";
import { listSubmissions } from "@/lib/submissions";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const allowed = await isAdmin();
  if (!allowed) return <AdminLogin />;
  const [events, items, settings] = await Promise.all([
    listEvents(),
    listAffiliateItems(),
    getSettings(),
  ]);
  const submissions = await listSubmissions();
  return <AdminConsole events={events} items={items} settings={settings} submissions={submissions} driver={databaseKind()} />;
}
