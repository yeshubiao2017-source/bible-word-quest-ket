import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "@/styles/globals.css";

const nunito = Nunito({
    subsets: ["latin"],
    variable: "--font-nunito",
});

export const metadata: Metadata = {
    title: "Bible Word Quest｜KET/PET 圣经单词闯关",
    description: "面向儿童的 KET/PET 单词学习网站，用简化圣经情境练习词义、听力、拼读和完整拼词。",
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
