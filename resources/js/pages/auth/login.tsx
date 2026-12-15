import { Campo } from '@/components/agro/campo';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import AuthLayout from '@/layouts/auth-layout';
import { Head, useForm } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import { FormEventHandler } from 'react';

export default function Login({ status, canResetPassword }: { status?: string; canResetPassword: boolean }) {
    const { data, setData, post, processing, errors, reset } = useForm<{ email: string; password: string; remember: boolean }>({
        email: '',
        password: '',
        remember: false,
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('login'), { onFinish: () => reset('password') });
    };

    return (
        <AuthLayout title="Bem-vindo de volta!" description="Entre com seu e-mail e senha.">
            <Head title="Entrar" />
            {status && <div className="bg-capim text-mata mb-4 rounded-xl px-4 py-3 font-semibold">{status}</div>}
            <form className="space-y-5" onSubmit={submit}>
                <Campo rotulo="E-mail" id="email" erro={errors.email}>
                    <Input
                        id="email"
                        type="email"
                        required
                        autoFocus
                        autoComplete="email"
                        inputMode="email"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        placeholder="seu@email.com"
                    />
                </Campo>
                <Campo rotulo="Senha" id="password" erro={errors.password}>
                    <Input
                        id="password"
                        type="password"
                        required
                        autoComplete="current-password"
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                    />
                </Campo>
                <div className="flex items-center justify-between gap-3">
                    <label className="flex min-h-12 items-center gap-3 font-medium">
                        <Checkbox id="remember" checked={data.remember} onCheckedChange={(v) => setData('remember', v === true)} className="size-6" />
                        Manter conectado
                    </label>
                    {canResetPassword && (
                        <TextLink href={route('password.request')} className="font-semibold">
                            Esqueci a senha
                        </TextLink>
                    )}
                </div>
                <Button type="submit" size="lg" className="w-full" disabled={processing}>
                    {processing && <LoaderCircle className="animate-spin" />}
                    Entrar
                </Button>
                <p className="text-muted-foreground text-center">
                    Ainda não tem conta?{' '}
                    <TextLink href={route('register')} className="font-semibold">
                        Criar conta grátis
                    </TextLink>
                </p>
            </form>
        </AuthLayout>
    );
}
