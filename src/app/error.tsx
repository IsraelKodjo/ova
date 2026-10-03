"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="welcome">
      <div className="eyebrow">CONNECTION INTERRUPTED</div>
      <h1>Let’s reconnect.</h1>
      <p>The workspace could not be loaded. Check the service configuration and try again.</p>
      <button onClick={reset} className="primary">
        Try again
      </button>{" "}
      <Link href="/">Back to studio</Link>
    </main>
  );
}
