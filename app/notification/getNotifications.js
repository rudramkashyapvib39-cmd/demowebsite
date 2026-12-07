import { query } from "../../lib/db";

const sample = [
  { id: 1, title: "Registrations open", body: "Sample notification. Add rows to the notifications table to replace this.", created_at: new Date().toISOString() },
];

export async function getNotifications() {
  try {
    const { rows } = await query("SELECT id,title,body,created_at FROM notifications ORDER BY created_at DESC LIMIT 30");
    return rows.length ? rows : sample;
  } catch {
    return sample; // DB not connected yet
  }
}
