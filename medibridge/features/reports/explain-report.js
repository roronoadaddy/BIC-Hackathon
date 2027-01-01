"use client";

import { usePortal } from "../../components/providers/portal-store";
import DocumentWorkspace from "./document-workspace";

export default function ExplainReport({ kind = "report" }) {
  const { requireOnline } = usePortal();
  return <DocumentWorkspace initialKind={kind} beforeUpload={requireOnline} />;
}
