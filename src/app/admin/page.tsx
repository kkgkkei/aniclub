import { AdminConsole, AdminLogin } from "@/components/admin-console";
import { isAdmin } from "@/lib/auth";
import { databaseKind, getSettings, listAffiliateItems, listEvents } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const allowed = await isAdmin();
  if (!allowed) return <AdminLogin />;
  const [events, items, settings] = await Promise.all([
    listEvents(),
    listAffiliateItems(),
    getSettings(),
  ]);
  return <AdminConsole events={events} items={items} settings={settings} driver={databaseKind()} />;
}
