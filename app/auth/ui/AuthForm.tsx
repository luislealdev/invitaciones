"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
    ArrowRight,
    Eye,
    EyeOff,
    LayoutTemplate,
    Loader2,
    Lock,
    Mail,
    Phone,
    Link2,
    User,
} from "lucide-react";

import { login, registerUser } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface LoginFormValues {
    email: string;
    password: string;
}

interface RegisterFormValues {
    name: string;
    email: string;
    phone: string;
    password: string;
    confirmPassword: string;
}

export default function AuthForm() {
    const router = useRouter();
    const [activeTab, setActiveTab] = useState<"login" | "register">("login");
    const [showLoginPassword, setShowLoginPassword] = useState(false);
    const [showRegisterPassword, setShowRegisterPassword] = useState(false);
    const [isSubmittingLogin, setIsSubmittingLogin] = useState(false);
    const [isSubmittingRegister, setIsSubmittingRegister] = useState(false);

    const loginForm = useForm<LoginFormValues>({
        defaultValues: {
            email: "",
            password: "",
        },
    });

    const registerForm = useForm<RegisterFormValues>({
        defaultValues: {
            name: "",
            email: "",
            phone: "",
            password: "",
            confirmPassword: "",
        },
    });

    const handleLoginSubmit = async (values: LoginFormValues) => {
        if (isSubmittingLogin) return;
        setIsSubmittingLogin(true);
        try {
            const res = await login(values.email, values.password);
            if (!res.ok) {
                toast.error(res.message);
                return;
            }

            toast.success(res.message);
            router.push("/templates");
        } catch {
            toast.error("No se pudo iniciar sesión. Intenta nuevamente.");
        } finally {
            setIsSubmittingLogin(false);
        }
    };

    const handleRegisterSubmit = async (values: RegisterFormValues) => {
        if (isSubmittingRegister) return;
        setIsSubmittingRegister(true);
        try {
            const res = await registerUser({
                name: values.name,
                email: values.email,
                phone: values.phone,
                password: values.password,
                confirmPassword: values.confirmPassword,
            });

            if (!res.ok) {
                toast.error(res.message);
                return;
            }

            toast.success(res.message);
            if (res.requiresManualLogin) {
                loginForm.setValue("email", values.email);
                setActiveTab("login");
                return;
            }

            router.push("/templates");
        } catch {
            toast.error("No se pudo crear tu cuenta. Intenta nuevamente.");
        } finally {
            setIsSubmittingRegister(false);
        }
    };

    return (
        <div className="min-h-screen w-full bg-background text-foreground flex flex-col lg:flex-row">
            {/* Panel visual izquierdo (desktop) */}
            <aside className="relative hidden lg:flex lg:w-[46%] flex-col justify-between overflow-hidden bg-brand-5 border-r border-border p-10">
                <div className="pointer-events-none absolute -top-24 -left-24 size-72 rounded-full bg-brand-1/25 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-24 -right-24 size-80 rounded-full bg-brand-2/50 blur-3xl" />

                <div className="relative z-10 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                            <Link2 className="size-4 text-brand-1" />
                        </div>
                        <div>
                            <span className="text-xl font-bold tracking-tight">Invitta</span>
                            <span className="text-xl font-bold tracking-tight text-primary/70">.Link</span>
                        </div>
                    </div>
                </div>

                <div className="relative z-10 my-auto space-y-6 max-w-md">
                    <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-3 py-1 text-xs font-medium text-muted-foreground">
                        <LayoutTemplate className="size-3.5 text-primary" />
                        <span>Estudio visual de invitaciones</span>
                    </div>

                    <h1 className="text-4xl font-bold tracking-tight text-foreground leading-tight">
                        Diseña, personaliza y comparte tu evento en minutos.
                    </h1>

                    <p className="text-sm text-muted-foreground leading-relaxed">
                        Elige una plantilla probada, previsualízala en formato móvil o escritorio y personaliza cada bloque con tus colores, itinerario, ubicación y confirmación RSVP.
                    </p>

                    <div className="grid grid-cols-3 gap-3 pt-2">
                        <div className="rounded-2xl border border-border bg-card/90 p-3.5 shadow-xs">
                            <p className="text-xs font-semibold text-foreground">1. Elige</p>
                            <p className="mt-1 text-[11px] text-muted-foreground">
                                Explora plantillas por tipo de evento.
                            </p>
                        </div>
                        <div className="rounded-2xl border border-border bg-card/90 p-3.5 shadow-xs">
                            <p className="text-xs font-semibold text-foreground">2. Edita</p>
                            <p className="mt-1 text-[11px] text-muted-foreground">
                                Ajusta textos, fotos, música y bloques.
                            </p>
                        </div>
                        <div className="rounded-2xl border border-border bg-card/90 p-3.5 shadow-xs">
                            <p className="text-xs font-semibold text-foreground">3. Comparte</p>
                            <p className="mt-1 text-[11px] text-muted-foreground">
                                Recibe mensajes y confirma asistentes.
                            </p>
                        </div>
                    </div>
                </div>
            </aside>

            {/* Formulario principal */}
            <main className="relative flex flex-1 flex-col items-center justify-center p-4 sm:p-8">
                <div className="w-full max-w-md space-y-6">
                    {/* Header móvil */}
                    <div className="flex flex-col items-center text-center lg:hidden space-y-2">
                        <div className="flex items-center gap-2">
                            <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                                <Link2 className="size-4 text-brand-1" />
                            </div>
                            <span className="text-2xl font-bold tracking-tight">Invitta.Link</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Crea y personaliza invitaciones digitales inolvidables
                        </p>
                    </div>

                    <Card className="border border-border bg-card shadow-sm">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xl font-bold">
                                {activeTab === "login" ? "Bienvenido de nuevo" : "Crea tu cuenta"}
                            </CardTitle>
                            <CardDescription>
                                {activeTab === "login"
                                    ? "Inicia sesión para elegir plantillas y gestionar tus invitaciones."
                                    : "Regístrate gratis para empezar a diseñar tu invitación."}
                            </CardDescription>
                        </CardHeader>

                        <CardContent>
                            <Tabs
                                value={activeTab}
                                onValueChange={(value) => {
                                    if (value === "login" || value === "register") {
                                        setActiveTab(value);
                                    }
                                }}
                            >
                                <TabsList className="grid w-full grid-cols-2 mb-4 bg-brand-5 h-10">
                                    <TabsTrigger value="login">Iniciar sesión</TabsTrigger>
                                    <TabsTrigger value="register">Crear cuenta</TabsTrigger>
                                </TabsList>

                                <TabsContent value="login">
                                    <form
                                        onSubmit={loginForm.handleSubmit(handleLoginSubmit)}
                                        className="space-y-4"
                                        noValidate
                                    >
                                        <div className="space-y-1.5">
                                            <Label htmlFor="login-email">Correo electrónico</Label>
                                            <div className="relative">
                                                <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                                                <Input
                                                    id="login-email"
                                                    type="email"
                                                    autoComplete="email"
                                                    placeholder="tu@correo.com"
                                                    className="pl-9 h-10"
                                                    aria-invalid={Boolean(loginForm.formState.errors.email)}
                                                    {...loginForm.register("email", {
                                                        required: "El correo electrónico es obligatorio",
                                                        pattern: {
                                                            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                                                            message: "Ingresa un correo electrónico válido",
                                                        },
                                                    })}
                                                />
                                            </div>
                                            {loginForm.formState.errors.email && (
                                                <p className="text-xs text-destructive">
                                                    {loginForm.formState.errors.email.message}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-1.5">
                                            <div className="flex flex-wrap items-center justify-between gap-1">
                                                <Label htmlFor="login-password">Contraseña</Label>
                                                <span className="text-[11px] text-muted-foreground">
                                                    Mínimo 6 caracteres
                                                </span>
                                            </div>
                                            <div className="relative">
                                                <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                                                <Input
                                                    id="login-password"
                                                    type={showLoginPassword ? "text" : "password"}
                                                    autoComplete="current-password"
                                                    placeholder="••••••••"
                                                    className="pl-9 pr-9 h-10"
                                                    aria-invalid={Boolean(loginForm.formState.errors.password)}
                                                    {...loginForm.register("password", {
                                                        required: "La contraseña es obligatoria",
                                                        minLength: {
                                                            value: 6,
                                                            message: "Mínimo 6 caracteres",
                                                        },
                                                    })}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowLoginPassword((prev) => !prev)}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                                                    aria-label={showLoginPassword ? "Ocultar contraseña" : "Ver contraseña"}
                                                >
                                                    {showLoginPassword ? (
                                                        <EyeOff className="size-4" />
                                                    ) : (
                                                        <Eye className="size-4" />
                                                    )}
                                                </button>
                                            </div>
                                            {loginForm.formState.errors.password && (
                                                <p className="text-xs text-destructive">
                                                    {loginForm.formState.errors.password.message}
                                                </p>
                                            )}
                                        </div>

                                        <Button
                                            type="submit"
                                            disabled={isSubmittingLogin}
                                            className="w-full h-10 font-semibold cursor-pointer"
                                        >
                                            {isSubmittingLogin ? (
                                                <>
                                                    <Loader2 className="size-4 animate-spin" />
                                                    <span>Verificando...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <span>Entrar al estudio</span>
                                                    <ArrowRight className="size-4" />
                                                </>
                                            )}
                                        </Button>
                                    </form>
                                </TabsContent>

                                <TabsContent value="register">
                                    <form
                                        onSubmit={registerForm.handleSubmit(handleRegisterSubmit)}
                                        className="space-y-3.5"
                                        noValidate
                                    >
                                        <div className="space-y-1.5">
                                            <Label htmlFor="register-name">Nombre completo</Label>
                                            <div className="relative">
                                                <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                                                <Input
                                                    id="register-name"
                                                    type="text"
                                                    autoComplete="name"
                                                    placeholder="Tu nombre"
                                                    className="pl-9 h-10"
                                                    aria-invalid={Boolean(registerForm.formState.errors.name)}
                                                    {...registerForm.register("name", {
                                                        required: "El nombre es obligatorio",
                                                        minLength: {
                                                            value: 2,
                                                            message: "Ingresa al menos 2 caracteres",
                                                        },
                                                        maxLength: {
                                                            value: 100,
                                                            message: "Máximo 100 caracteres",
                                                        },
                                                    })}
                                                />
                                            </div>
                                            {registerForm.formState.errors.name && (
                                                <p className="text-xs text-destructive">
                                                    {registerForm.formState.errors.name.message}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label htmlFor="register-email">Correo electrónico</Label>
                                            <div className="relative">
                                                <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                                                <Input
                                                    id="register-email"
                                                    type="email"
                                                    autoComplete="email"
                                                    placeholder="tu@correo.com"
                                                    className="pl-9 h-10"
                                                    aria-invalid={Boolean(registerForm.formState.errors.email)}
                                                    {...registerForm.register("email", {
                                                        required: "El correo electrónico es obligatorio",
                                                        pattern: {
                                                            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                                                            message: "Ingresa un correo electrónico válido",
                                                        },
                                                    })}
                                                />
                                            </div>
                                            {registerForm.formState.errors.email && (
                                                <p className="text-xs text-destructive">
                                                    {registerForm.formState.errors.email.message}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label htmlFor="register-phone">Teléfono (opcional)</Label>
                                            <div className="relative">
                                                <Phone className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                                                <Input
                                                    id="register-phone"
                                                    type="tel"
                                                    autoComplete="tel"
                                                    placeholder="Ej. 461 123 4567"
                                                    className="pl-9 h-10"
                                                    {...registerForm.register("phone")}
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div className="space-y-1.5">
                                                <Label htmlFor="register-password">Contraseña</Label>
                                                <div className="relative">
                                                    <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                                                    <Input
                                                        id="register-password"
                                                        type={showRegisterPassword ? "text" : "password"}
                                                        autoComplete="new-password"
                                                        placeholder="••••••"
                                                        className="pl-9 pr-9 h-10"
                                                        aria-invalid={Boolean(registerForm.formState.errors.password)}
                                                        {...registerForm.register("password", {
                                                            required: "La contraseña es obligatoria",
                                                            minLength: {
                                                                value: 6,
                                                                message: "Mínimo 6 caracteres",
                                                            },
                                                        })}
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowRegisterPassword((prev) => !prev)}
                                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                                                        aria-label={showRegisterPassword ? "Ocultar contraseña" : "Ver contraseña"}
                                                    >
                                                        {showRegisterPassword ? (
                                                            <EyeOff className="size-4" />
                                                        ) : (
                                                            <Eye className="size-4" />
                                                        )}
                                                    </button>
                                                </div>
                                                {registerForm.formState.errors.password && (
                                                    <p className="text-xs text-destructive">
                                                        {registerForm.formState.errors.password.message}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="space-y-1.5">
                                                <Label htmlFor="register-confirm">Confirmar</Label>
                                                <Input
                                                    id="register-confirm"
                                                    type={showRegisterPassword ? "text" : "password"}
                                                    autoComplete="new-password"
                                                    placeholder="••••••"
                                                    className="h-10"
                                                    aria-invalid={Boolean(registerForm.formState.errors.confirmPassword)}
                                                    {...registerForm.register("confirmPassword", {
                                                        required: "Confirma tu contraseña",
                                                        validate: (val) =>
                                                            val === registerForm.getValues("password") ||
                                                            "Las contraseñas no coinciden",
                                                    })}
                                                />
                                                {registerForm.formState.errors.confirmPassword && (
                                                    <p className="text-xs text-destructive">
                                                        {registerForm.formState.errors.confirmPassword.message}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <Button
                                            type="submit"
                                            disabled={isSubmittingRegister}
                                            className="w-full h-10 font-semibold cursor-pointer mt-1"
                                        >
                                            {isSubmittingRegister ? (
                                                <>
                                                    <Loader2 className="size-4 animate-spin" />
                                                    <span>Creando cuenta...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <span>Crear cuenta y comenzar</span>
                                                    <Link2 className="size-4 text-brand-1" />
                                                </>
                                            )}
                                        </Button>
                                    </form>
                                </TabsContent>
                            </Tabs>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
