import { redirect } from "next/navigation";
import { auth } from "@/auth.config";
import AuthForm from "./ui/AuthForm";

export default async function AuthPage() {
    const session = await auth();

    if (session?.user) {
        redirect("/templates");
    }

    return <AuthForm />;
}
