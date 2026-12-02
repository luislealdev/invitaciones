import { redirect } from "next/navigation";
import { auth } from "@/auth.config";

export default async function HomePage() {
    const session = await auth();

    if (session?.user) {
        redirect("/templates");
    }

    redirect("/auth");
}
