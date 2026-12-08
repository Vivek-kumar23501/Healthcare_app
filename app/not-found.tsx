import Link from "next/link";
import { HeartPulse, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main
      id="main-content"
      className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-sky-50 to-white px-4 text-center"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-100 text-sky-600">
        <HeartPulse className="h-8 w-8" aria-hidden="true" />
      </div>
      <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-sky-600">
        Error 404
      </p>
      <h1 className="mt-2 font-heading text-4xl font-bold text-slate-900">
        Page Not Found
      </h1>
      <p className="mt-3 max-w-md text-slate-600">
        The Swasthya Kavach page you are looking for does not exist or has been moved.
      </p>
      <div className="mt-8 flex gap-3">
        <Button asChild>
          <Link href="/">
            <Home className="h-4 w-4" aria-hidden="true" />
            Return Home
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/doctors">Find Doctors</Link>
        </Button>
      </div>
    </main>
  );
}
