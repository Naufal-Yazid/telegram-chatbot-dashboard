import "./globals.css";

export const metadata = {
  title: "Telegram Chatbot Performance Dashboard",
  description: "Live Analytics for Telegram Expense Chatbot",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
