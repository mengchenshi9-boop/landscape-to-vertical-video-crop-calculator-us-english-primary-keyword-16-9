import { InnerPage, type PageJson } from "./InnerPage";
import contentJson from "@/content/cookies.json";
export default function CookiesPage() { return <InnerPage content={contentJson as unknown as PageJson} />; }
