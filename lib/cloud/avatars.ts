export type AvatarGroup = "girl" | "boy" | "companion" | "legacy";

export type AvatarOption = Readonly<{
  id: string;
  emoji: string;
  imageSrc?: string;
  label: string;
  group: AvatarGroup;
}>;

export const AVATAR_OPTIONS = Object.freeze([
  {
    id: "girl-ribbon",
    emoji: "👧🏻🎀",
    imageSrc: "/avatars/v16/girl-ribbon.jpg",
    label: "珊瑚蝴蝶结女孩",
    group: "girl",
  },
  {
    id: "girl-curly",
    emoji: "👧🏾",
    imageSrc: "/avatars/v16/girl-curly.jpg",
    label: "阳光卷发女孩",
    group: "girl",
  },
  {
    id: "girl-glasses",
    emoji: "👧🏽👓",
    imageSrc: "/avatars/v16/girl-glasses.jpg",
    label: "紫色眼镜女孩",
    group: "girl",
  },
  {
    id: "girl-braid",
    emoji: "👧🏿",
    imageSrc: "/avatars/v16/girl-braid.jpg",
    label: "青珠编发女孩",
    group: "girl",
  },
  {
    id: "boy-cap",
    emoji: "🧒🏻🧢",
    imageSrc: "/avatars/v16/boy-cap.jpg",
    label: "蓝帽男孩",
    group: "boy",
  },
  {
    id: "boy-curls",
    emoji: "🧒🏿",
    imageSrc: "/avatars/v16/boy-curls.jpg",
    label: "卷发男孩",
    group: "boy",
  },
  {
    id: "boy-glasses",
    emoji: "🧒🏽👓",
    imageSrc: "/avatars/v16/boy-glasses.jpg",
    label: "蓝眼镜男孩",
    group: "boy",
  },
  {
    id: "boy-sun",
    emoji: "🧒🏼☀️",
    imageSrc: "/avatars/v16/boy-sun.jpg",
    label: "太阳衫男孩",
    group: "boy",
  },
  {
    id: "bible-lamb",
    emoji: "🐑",
    imageSrc: "/avatars/v16/bible-lamb.jpg",
    label: "读书小羊",
    group: "companion",
  },
  {
    id: "bible-dove",
    emoji: "🕊️",
    imageSrc: "/avatars/v16/bible-dove.jpg",
    label: "和平鸽伙伴",
    group: "companion",
  },
  {
    id: "bible-lion",
    emoji: "🦁",
    imageSrc: "/avatars/v16/bible-lion.jpg",
    label: "勇敢小狮子",
    group: "companion",
  },
  {
    id: "bible-donkey",
    emoji: "🫏",
    imageSrc: "/avatars/v16/bible-donkey.jpg",
    label: "背包小驴",
    group: "companion",
  },
] as const satisfies readonly AvatarOption[]);

const LEGACY_AVATAR_OPTIONS = Object.freeze([
  { id: "girl-buns", emoji: "👧🏻", label: "丸子头女孩", group: "legacy" },
  { id: "girl-flower", emoji: "👧🏼🌼", label: "小花女孩", group: "legacy" },
  { id: "girl-purple", emoji: "👧🏽💜", label: "紫衣女孩", group: "legacy" },
  { id: "girl-star", emoji: "👧🏾⭐", label: "星星女孩", group: "legacy" },
  { id: "bible-rainbow", emoji: "🌈", label: "彩虹伙伴", group: "legacy" },
  { id: "bible-ark", emoji: "⛵", label: "方舟伙伴", group: "legacy" },
] as const satisfies readonly AvatarOption[]);

const ALL_AVATAR_OPTIONS: readonly AvatarOption[] = [
  ...AVATAR_OPTIONS,
  ...LEGACY_AVATAR_OPTIONS,
];

export const DEFAULT_AVATAR_ID = AVATAR_OPTIONS[0].id;

export function avatarOptionFor(avatar: string): AvatarOption {
  return (
    ALL_AVATAR_OPTIONS.find((candidate) => candidate.id === avatar) ?? {
      id: avatar,
      emoji: avatar,
      label: "学习伙伴",
      group: "legacy",
    }
  );
}

export function leaderboardAvatarId(avatar: string): string {
  return ALL_AVATAR_OPTIONS.some((candidate) => candidate.id === avatar)
    ? avatar
    : DEFAULT_AVATAR_ID;
}
