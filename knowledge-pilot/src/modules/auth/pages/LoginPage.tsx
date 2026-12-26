// src/modules/auth/pages/LoginPage.tsx
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { loginSchema, type LoginFields } from '@shared/lib/validation'
import { FormField } from '@shared/components/ui/FormField'
import { extractErrorDetail } from '@shared/utils/error'
import { PasswordField } from '@/shared/components/ui/PasswordField'

export function LoginPage() {
    const { login } = useAuth()
    const navigate = useNavigate()
    const location = useLocation()
    const from = (location.state as { from?: string } | null)?.from || '/'

    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<LoginFields>({
        resolver: zodResolver(loginSchema),
    })

    const onSubmit = async (data: LoginFields) => {
        try {
            await login(data)
            navigate(from, { replace: true })
        } catch (err) {
            // Surface server error on the password field so the user sees it inline
            setError('password', {
                message: extractErrorDetail(err, 'Login failed. Check your credentials.'),
            })
        }
    }

    return (
        <div className="min-h-screen bg-app-bg text-text-primary flex items-center justify-center p-6">
            <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl">
                <h1 className="text-2xl font-semibold">Sign in</h1>
                <p className="text-sm text-text-muted mt-1">Access your documents securely.</p>

                <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
                    <FormField
                        label="Email"
                        type="email"
                        autoComplete="email"
                        error={errors.email}
                        {...register('email')}
                    />
                    <PasswordField
                        label="Password"
                        autoComplete="current-password"
                        error={errors.password}
                        {...register('password')}
                    />
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-2.5 rounded-lg bg-brand hover:bg-brand-hover text-brand-contrast font-medium disabled:opacity-60"
                    >
                        {isSubmitting ? 'Signing in...' : 'Sign in'}
                    </button>
                </form>

                <p className="text-sm text-text-muted mt-4">
                    No account?{' '}
                    <Link to="/register" className="text-brand hover:underline">
                        Create one
                    </Link>
                </p>
            </div>
        </div>
    )
}
