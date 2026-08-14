import "./globals.css";

export const metadata = {
  title: "AI Engineering Chat",
  description: "A minimal academic chat interface powered by Groq.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
