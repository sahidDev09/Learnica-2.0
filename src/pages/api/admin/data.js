import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireAdmin } from "@/lib/adminAuth";

// Everything the /admin panel shows, behind the admin session cookie.
export default async function handler(req, res) {
  if (!requireAdmin(req, res)) return;

  try {
    const db = (await clientPromise).db("learnica");

    if (req.method === "GET") {
      const latest = { sort: { _id: -1 } };
      const [users, orders, courses, reviews, issues, concepts] = await Promise.all([
        db.collection("users").find({}, { projection: { userId: 1, email: 1, firstName: 1, lastName: 1, username: 1, photo: 1, role: 1, mainRole: 1, status: 1, createdAt: 1 }, ...latest }).toArray(),
        db.collection("orders").find({}, { projection: { lectures: 0 }, ...latest }).toArray(),
        db.collection("courses").find({}, { projection: { name: 1, title: 1, category: 1, pricing: 1, status: 1, approved: 1, author: 1, publish_date: 1 }, ...latest }).toArray(),
        db.collection("reviews").find({}, latest).toArray(),
        db.collection("issues").find({}, latest).toArray(),
        db.collection("concepts").find({}, latest).toArray(),
      ]);
      return res.json({ users, orders, courses, reviews, issues, concepts });
    }

    if (req.method === "PATCH") {
      const { type, id, value } = req.body || {};
      if (!ObjectId.isValid(id)) return res.status(400).json({ message: "Invalid id" });
      const _id = new ObjectId(id);

      if (type === "user-status" && ["active", "blocked"].includes(value)) {
        await db.collection("users").updateOne({ _id }, { $set: { status: value } });
      } else if (type === "course-status" && ["Pending", "Approved", "Rejected"].includes(value)) {
        await db.collection("courses").updateOne({ _id }, { $set: { status: value, approved: value === "Approved" } });
      } else if (type === "issue-resolve") {
        await db.collection("issues").updateOne({ _id }, { $set: { resolved: !!value } });
      } else if (type === "review-delete") {
        await db.collection("reviews").deleteOne({ _id });
      } else {
        return res.status(400).json({ message: "Unknown action" });
      }
      return res.json({ ok: true });
    }

    return res.status(405).json({ message: "Method Not Allowed" });
  } catch (error) {
    console.error("Admin data error:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
}
