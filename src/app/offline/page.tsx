export const metadata = { title: "You are offline", robots: { index: false } };
export default function Offline() {
  return <main className="center"><div className="box"><h1>You are offline</h1><p className="muted">Check your connection, then try again. Prices and stock are always loaded fresh.</p><a className="btn" href="/">Try again</a></div></main>;
}
