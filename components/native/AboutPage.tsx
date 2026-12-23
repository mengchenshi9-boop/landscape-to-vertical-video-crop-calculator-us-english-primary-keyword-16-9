import { InnerPage, type PageJson } from "./InnerPage";
import contentJson from "@/content/about.json";
export default function AboutPage() { return <InnerPage content={contentJson as unknown as PageJson} />; }
