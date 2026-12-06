import { currentCartCount } from "@/lib/cart/current";

/** Bag badge for the header. Request-time (cookie / session): render inside <Suspense>. */
export async function CartCount() {
  const count = await currentCartCount();
  if (!count) return null;
  return (
    <span className="absolute right-1 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-burgundy px-1 text-[0.6rem] font-medium leading-none text-ivory">
      {count > 99 ? "99+" : count}
      <span className="sr-only"> items in your bag</span>
    </span>
  );
}
