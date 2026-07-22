export type AvatarOption = Readonly<{
  id: string;
  emoji: string;
  label: string;
  group: "girl" | "bible";
}>;

export const AVATAR_OPTIONS = Object.freeze([
  { id: "girl-ribbon", emoji: "👧🏻🎀", label: "蝴蝶结女孩", group: "girl" },
  { id: "girl-curly", emoji: "👧🏾", label: "卷发女孩", group: "girl" },
  { id: "girl-buns", emoji: "👧🏻", label: "丸子头女孩", group: "girl" },
  { id: "girl-glasses", emoji: "👧🏽👓", label: "眼镜女孩", group: "girl" },
  { id: "girl-flower", emoji: "👧🏼🌼", label: "小花女孩", group: "girl" },
  { id: "girl-braid", emoji: "👧🏿", label: "编发女孩", group: "girl" },
  { id: "girl-purple", emoji: "👧🏽💜", label: "紫衣女孩", group: "girl" },
  { id: "girl-star", emoji: "👧🏾⭐", label: "星星女孩", group: "girl" },
  { id: "bible-lamb", emoji: "🐑", label: "小羊伙伴", group: "bible" },
  { id: "bible-dove", emoji: "🕊️", label: "和平鸽伙伴", group: "bible" },
  { id: "bible-rainbow", emoji: "🌈", label: "彩虹伙伴", group: "bible" },
  { id: "bible-ark", emoji: "⛵", label: "方舟伙伴", group: "bible" },
] as const satisfies readonly AvatarOption[]);

export const DEFAULT_AVATAR_ID = AVATAR_OPTIONS[0].id;

export function avatarOptionFor(avatar: string): AvatarOption {
  return (
    AVATAR_OPTIONS.find((candidate) => candidate.id === avatar) ?? {
      id: avatar,
      emoji: avatar,
      label: "学习伙伴",
      group: "bible",
    }
  );
}
