import { InnerPage, type PageJson } from "./InnerPage";
import contentJson from "@/content/privacy.json";
export default function PrivacyPage() { return <InnerPage content={contentJson as unknown as PageJson} />; }
