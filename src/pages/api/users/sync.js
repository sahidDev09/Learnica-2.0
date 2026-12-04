import clientPromise from "@/lib/mongodb";
import { getAuth, clerkClient } from "@clerk/nextjs/server";

// Saves the signed-in Clerk user to MongoDB. Same fields as the Clerk webhook,
// but works without it (e.g. on localhost). Identity comes from the session, not the request body.
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  const { userId } = getAuth(req);
  if (!userId) {
    return res.status(401).json({ message: "Not signed in" });
  }

  try {
    const user = await clerkClient().users.getUser(userId);
    const email = user.emailAddresses?.[0]?.emailAddress;

    const users = (await clientPromise).db("learnica").collection("users");

    const existing = await users.findOne({ email });
    if (existing && existing.userId !== userId) {
      return res.status(409).json({ message: "A user with this email already exists." });
    }

    // $set only Clerk fields so mainRole / status set by admins are kept
    await users.updateOne(
      { userId },
      {
        $set: {
          userId,
          email,
          username: user.username,
          photo: user.imageUrl,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.unsafeMetadata?.role,
          updatedAt: new Date(),
        },
        $setOnInsert: { createdAt: user.createdAt },
      },
      { upsert: true }
    );

    return res.status(200).json({ message: "User synced" });
  } catch (error) {
    console.error("Failed to sync user:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
}
