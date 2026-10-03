import Link from "next/link";
export default function NotFound() {
  return (
    <main className="welcome">
      <h1>Production unavailable.</h1>
      <p>It may not exist or belong to this account.</p>
      <Link href="/" className="button primary">
        Back to studio
      </Link>
    </main>
  );
}
