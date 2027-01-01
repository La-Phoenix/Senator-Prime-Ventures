import Link from "next/link";
export default function NotFound() {
  return <main className="center"><div className="box"><h1>Page not found</h1><p className="muted">That page does not exist or has moved.</p><Link className="btn" href="/">Go to the home page</Link></div></main>;
}
