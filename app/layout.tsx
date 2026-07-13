import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "@/styles/globals.css";

const nunito = Nunito({
    subsets: ["latin"],
    variable: "--font-nunito",
});

export const metadata: Metadata = {
    title: "Bible Word Quest｜A2 Key 圣经单词闯关",
    description: "面向儿童的 A2 Key 单词学习网站；第一版只练词义理解，用简化圣经情境配合中文选项闯关。",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="zh-CN" className={`${nunito.variable} font-sans`}>
            <body>{children}</body>
        </html>
    );
}
