import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "@/styles/globals.css";

const nunito = Nunito({
    subsets: ["latin"],
    variable: "--font-nunito",
});

export const metadata: Metadata = {
    title: "Bible Word Quest｜A2 Key 圣经单词闯关",
    description: "面向儿童的 A2 Key 单词学习网站，只练词义理解；用简化圣经情境、中文词义和家长可恢复的学习记录陪伴闯关。",
    metadataBase: new URL("https://bible-word-quest-ket.yeshubiao2017.chatgpt.site"),
    openGraph: {
        title: "Bible Word Quest｜A2 Key 圣经单词闯关",
        description: "儿童英语单词学习：圣经情境、分层闯关与家长学习记录。",
        images: [{ url: "/og.png", width: 1536, height: 1024, alt: "Bible Word Quest 儿童学习伙伴插画" }],
    },
    twitter: {
        card: "summary_large_image",
        images: ["/og.png"],
    },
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
