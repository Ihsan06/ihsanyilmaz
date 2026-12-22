"use client";
import AdminShell from "@/components/admin/AdminShell";
import Gestalter from "@/components/admin/website/Gestalter";
import "./website.css";

export default function WebsiteSeite() {
  return <AdminShell titel="Website"><Gestalter /></AdminShell>;
}
