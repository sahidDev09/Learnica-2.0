// Shown only while the courses collection is empty, so new visitors never see a blank page.
// Display-only: no video URLs, the card renders them without a link to the player.
const lectures = (topic) => [
  { title: `Introduction to ${topic}` },
  { title: `${topic}: Part 1` },
  { title: `${topic}: Part 2` },
];

const author = { name: "Learnica Team", profile: "/assets/profile.png" };

export const demoCourses = [
  {
    _id: "demo-1",
    demo: true,
    name: "UI/UX Design Fundamentals",
    category: "Design",
    pricing: "0",
    author,
    additionalInfo: { image: "/assets/uxui.png" },
    lectures: lectures("UI/UX Design"),
  },
  {
    _id: "demo-2",
    demo: true,
    name: "Cyber Security Essentials",
    category: "Security",
    pricing: "0",
    author,
    additionalInfo: { image: "/assets/cybersecurity.jpg" },
    lectures: lectures("Cyber Security"),
  },
  {
    _id: "demo-3",
    demo: true,
    name: "Building Modern Course UIs",
    category: "Web Development",
    pricing: "0",
    author,
    additionalInfo: { image: "/assets/courseui.png" },
    lectures: lectures("Modern UIs"),
  },
];
