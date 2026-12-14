import { revalidatePath } from "next/cache";

/** Drop the ISR cache of the list and one event page after an RSVP or admin change. */
export function revalidateEventPages(eventId?: string) {
  try {
    revalidatePath("/");
    if (eventId) revalidatePath("/events/" + eventId);
    else revalidatePath("/events/[id]", "page");
  } catch {
    // Outside a request (scripts) there is nothing to revalidate.
  }
}
