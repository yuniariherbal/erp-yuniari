"use client";

import { useState } from "react";
import { createAuthUser, resetUserPassword, deleteAuthUser } from "@/actions/data";
import type { UserAuth } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, KeyRound, ShieldAlert, Loader2 } from "lucide-react";
import { toast } from "sonner";

export function ManageAkunClient({
    usersList: initialUsers,
    currentUserId,
}: {
    usersList: UserAuth[];
    currentUserId: string;
}) {
    const [users, setUsers] = useState<UserAuth[]>(initialUsers);
    const [prevInitial, setPrevInitial] = useState(initialUsers);
    if (initialUsers !== prevInitial) {
        setPrevInitial(initialUsers);
        setUsers(initialUsers);
    }
    const [isTambahOpen, setIsTambahOpen] = useState(false);
    const [isResetOpen, setIsResetOpen] = useState(false);
    const [selectedUserId, setSelectedUserId] = useState<string>("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleTambah(formData: FormData) {
        if (isSubmitting) return;
        setIsSubmitting(true);
        const result = await createAuthUser(formData);
        setIsSubmitting(false);

        if (result.error) {
            toast.error(result.error);
        } else {
            if (result.data) {
                setUsers((prev) => [result.data as UserAuth, ...prev]);
            }
            toast.success("Akun baru berhasil dibuat");
            setIsTambahOpen(false);
        }
    }

    async function handleReset(formData: FormData) {
        if (isSubmitting) return;
        setIsSubmitting(true);
        const result = await resetUserPassword(selectedUserId, formData);
        setIsSubmitting(false);

        if (result.error) {
            toast.error(result.error);
        } else {
            toast.success("Password berhasil direset");
            setIsResetOpen(false);
        }
    }

    async function handleDelete(id: string) {
        if (id === currentUserId) {
            toast.error("Tidak bisa menghapus akun Anda sendiri!");
            return;
        }
        if (!confirm("Hapus akses akun ini secara permanen?")) return;

        const snapshot = users;
        setUsers((prev) => prev.filter((u) => u.id !== id));

        const result = await deleteAuthUser(id);
        if (result.error) {
            setUsers(snapshot);
            toast.error(result.error);
        } else {
            toast.success("Akun berhasil dihapus");
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                        <ShieldAlert className="h-6 w-6 text-primary" /> Manajemen Akses
                    </h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Kontrol akun login dan hak akses pengguna sistem ERP ({users.length} akun)
                    </p>
                </div>
                <Dialog open={isTambahOpen} onOpenChange={(v) => !isSubmitting && setIsTambahOpen(v)}>
                    <DialogTrigger asChild>
                        <Button size="sm" className="w-full sm:w-auto">
                            <Plus className="mr-2 h-4 w-4" /> Akun Baru
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Buat Kredensial Akses Baru</DialogTitle>
                        </DialogHeader>
                        <form action={handleTambah} className="space-y-4">
                            <div className="space-y-1.5">
                                <Label>Email</Label>
                                <Input name="email" type="email" placeholder="Contoh: kasir@erp.yuniari.com" required />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Password Sementara</Label>
                                <Input name="password" type="password" placeholder="Minimal 6 karakter" required minLength={6} />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Role Jabatan</Label>
                                <Select name="role" defaultValue="Karyawan">
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Karyawan">Karyawan (Akses Terbatas)</SelectItem>
                                        <SelectItem value="Chief">Chief (Manajer)</SelectItem>
                                        <SelectItem value="Master">Master (Akses Penuh)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <Button type="submit" className="w-full" disabled={isSubmitting}>
                                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Buat Akun
                            </Button>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            <Card className="border border-border shadow-none overflow-hidden">
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-muted/50 hover:bg-muted/50">
                                    <TableHead>Email Login</TableHead>
                                    <TableHead>Role</TableHead>
                                    <TableHead>Terakhir Aktif</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {users.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="text-center py-10 text-muted-foreground">
                                            Tidak ada data pengguna ditemukan.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    users.map((u) => (
                                        <TableRow key={u.id} className="hover:bg-muted/30">
                                            <TableCell className="font-medium text-sm">
                                                {u.email}
                                                {u.id === currentUserId && (
                                                    <Badge
                                                        variant="outline"
                                                        className="ml-2 text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400"
                                                    >
                                                        Anda
                                                    </Badge>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant="outline"
                                                    className={
                                                        u.role === "Master"
                                                            ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400"
                                                            : u.role === "Chief"
                                                            ? "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-400"
                                                            : "bg-muted text-foreground"
                                                    }
                                                >
                                                    {u.role}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                                                {u.last_sign_in_at
                                                    ? new Date(u.last_sign_in_at).toLocaleDateString("id-ID", {
                                                          month: "short",
                                                          day: "numeric",
                                                          hour: "2-digit",
                                                          minute: "2-digit",
                                                      })
                                                    : "Belum Pernah Login"}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex justify-end gap-1.5">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="h-8 gap-1.5"
                                                        onClick={() => {
                                                            setSelectedUserId(u.id);
                                                            setIsResetOpen(true);
                                                        }}
                                                    >
                                                        <KeyRound className="h-3.5 w-3.5" />
                                                        <span className="hidden sm:inline">Reset Pass</span>
                                                    </Button>

                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                                        disabled={u.id === currentUserId || isSubmitting}
                                                        onClick={() => handleDelete(u.id)}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            <Dialog open={isResetOpen} onOpenChange={(v) => !isSubmitting && setIsResetOpen(v)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Reset Kata Sandi</DialogTitle>
                    </DialogHeader>
                    <div className="bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 p-3 rounded-lg text-xs border border-amber-200 dark:border-amber-900">
                        Password pengguna akan langsung diganti tanpa verifikasi email lama. Pastikan pengguna mengetahui password barunya.
                    </div>
                    <form action={handleReset} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label>Password Baru</Label>
                            <Input name="password" type="text" placeholder="Minimal 6 karakter" required minLength={6} />
                        </div>
                        <Button type="submit" className="w-full" disabled={isSubmitting}>
                            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Ganti Kata Sandi
                        </Button>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
