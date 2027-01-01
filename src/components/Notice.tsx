export function Notice({ text }: { text?: string }) {
  return text ? <p className="box" role="status" style={{ padding: 16 }}>{text}</p> : null;
}
