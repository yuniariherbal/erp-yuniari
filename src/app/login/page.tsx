"use client";

import { useState } from "react";
import Image from "next/image";
import { login } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

export default function LoginPage() {
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [username, setUsername] = useState("");

    async function handleSubmit(formData: FormData) {
        const emailStr = formData.get("email") as string;
        if (emailStr) setUsername(emailStr.split("@")[0]);
        setLoading(true);
        setError("");
        const result = await login(formData);
        if (result?.error) {
            setError(result.error);
            setLoading(false);
        }
    }

    if (loading && !error) {
        return (
            <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background">
                <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
                <h2 className="text-2xl font-bold text-foreground">Selamat Datang, {username}!</h2>
                <p className="text-sm text-muted-foreground mt-1">Memuat sistem ERP...</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
            <div className="w-full max-w-sm space-y-6">
                <div className="flex flex-col items-center text-center gap-3">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-card border border-border shadow-xs overflow-hidden">
                        <Image
                            src="/favicon.png"
                            alt="Herbal Yuniari Logo"
                            width={80}
                            height={80}
                            className="h-full w-full object-cover"
                        />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground">ERP Yuniari</h1>
                        <p className="text-sm text-muted-foreground">Herbal Business Suite</p>
                    </div>
                </div>

                <Card className="border border-border shadow-xs">
                    <CardHeader className="text-center pb-4">
                        <CardTitle className="text-lg">Masuk ke Sistem</CardTitle>
                        <CardDescription className="text-xs">
                            Masukkan email atau username beserta kata sandi Anda
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form action={handleSubmit} className="space-y-4">
                            {error && (
                                <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive font-medium">
                                    {error}
                                </div>
                            )}
                            <div className="space-y-1.5">
                                <Label htmlFor="email">Email / Username</Label>
                                <Input
                                    id="email"
                                    name="email"
                                    type="text"
                                    placeholder="nama@email.com atau username"
                                    autoComplete="username"
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="password">Password</Label>
                                <Input
                                    id="password"
                                    name="password"
                                    type="password"
                                    placeholder="••••••••"
                                    autoComplete="current-password"
                                    required
                                />
                            </div>
                            <Button type="submit" className="w-full h-10 font-semibold" disabled={loading}>
                                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Masuk
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
