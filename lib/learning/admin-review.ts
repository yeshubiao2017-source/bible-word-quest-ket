import type { ChildProfile } from "./progress";

/**
 * 仅用于当前浏览器会话的课程审阅入口。
 * 它不是可登录的线上账号，也不会写入儿童档案或本机学习存档。
 */
export const ADMIN_REVIEW_PROFILE: ChildProfile = Object.freeze({
  id: "admin-review",
  name: "管理员审阅",
  avatar: "🛠️",
  createdAt: "2026-07-20T00:00:00.000Z",
  diagnostics: Object.freeze({ meaning: null, phonics: null }),
  placement: null,
  priorPlacement: null,
  legacyPlacement: null,
  placementSession: null,
  unlockedThrough: 49,
  crowns: Object.freeze([]),
  progress: Object.freeze({}),
});
