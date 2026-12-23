import { InnerPage, type PageJson } from "./InnerPage";
import contentJson from "@/content/terms.json";
export default function TermsPage() { return <InnerPage content={contentJson as unknown as PageJson} />; }
