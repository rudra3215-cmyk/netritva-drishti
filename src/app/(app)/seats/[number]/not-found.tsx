import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto mt-16 max-w-md text-center">
      <h1 className="text-lg font-bold">No such seat in this campaign</h1>
      <p className="mt-1 text-sm text-muted">Check the number, or switch campaign in the top bar.</p>
      <Link href="/seats" className="mt-4 inline-block text-sm font-semibold text-accent hover:underline">
        See all seats
      </Link>
    </div>
  );
}
