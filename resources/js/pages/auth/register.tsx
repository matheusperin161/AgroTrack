import { Campo } from '@/components/agro/campo';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AuthLayout from '@/layouts/auth-layout';
import { Head, useForm } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import { FormEventHandler } from 'react';

export default function Register() {
    const { data, setData, post, processing, errors, reset } = useForm({ name: '', email: '', password: '', password_confirmation: '' });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('register'), { onFinish: () => reset('password', 'password_confirmation') });
    };

    return (
        <AuthLayout title="Criar sua conta" description="Leva menos de um minuto.">
            <Head title="Criar conta" />
            <form className="space-y-5" onSubmit={submit}>
                <Campo rotulo="Seu nome" id="name" erro={errors.name}>
                    <Input
                        id="name"
                        required
                        autoFocus
                        autoComplete="name"
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        placeholder="Ex.: João da Silva"
                    />
                </Campo>
                <Campo rotulo="E-mail" id="email" erro={errors.email}>
                    <Input
                        id="email"
                        type="email"
                        required
                        autoComplete="email"
                        inputMode="email"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        placeholder="seu@email.com"
                    />
                </Campo>
                <Campo rotulo="Senha" id="password" erro={errors.password} dica="Mínimo de 8 caracteres.">
                    <Input
                        id="password"
                        type="password"
                        required
                        autoComplete="new-password"
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                    />
                </Campo>
                <Campo rotulo="Repita a senha" id="password_confirmation" erro={errors.password_confirmation}>
                    <Input
                        id="password_confirmation"
                        type="password"
                        required
                        autoComplete="new-password"
                        value={data.password_confirmation}
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                    />
                </Campo>
                <Button type="submit" size="lg" className="w-full" disabled={processing}>
                    {processing && <LoaderCircle className="animate-spin" />}
                    Criar conta
                </Button>
                <p className="text-muted-foreground text-center">
                    Já tem conta?{' '}
                    <TextLink href={route('login')} className="font-semibold">
                        Entrar
                    </TextLink>
                </p>
            </form>
        </AuthLayout>
    );
}
