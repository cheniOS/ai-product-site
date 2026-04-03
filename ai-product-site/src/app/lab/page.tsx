import { redirect } from "next/navigation";

/** 兼容旧链接 /lab，统一到首页 */
export default function LabRedirectPage() {
  redirect("/");
}
