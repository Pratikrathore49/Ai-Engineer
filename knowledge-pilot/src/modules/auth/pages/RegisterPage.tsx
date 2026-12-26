// src/modules/auth/pages/RegisterPage.tsx
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { registerSchema, type RegisterFields } from '@shared/lib/validation'
import { FormField } from '@shared/components/ui/FormField'
import { extractErrorDetail } from '@shared/utils/error'
import { PasswordField } from '@/shared/components/ui/PasswordField'

export function RegisterPage() {
    const { register: registerUser } = useAuth()
    const navigate = useNavigate()

    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<RegisterFields>({
        resolver: zodResolver(registerSchema),
    })

    const onSubmit = async (data: RegisterFields) => {
        try {
            await registerUser(data)
            navigate('/', { replace: true })
        } catch (err) {
            setError('email', {
                message: extractErrorDetail(err, 'Registration failed. Try a different email.'),
            })
        }
    }

    return (
        <div className="min-h-screen bg-app-bg text-text-primary flex items-center justify-center p-6">
            <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl">
                <h1 className="text-2xl font-semibold">Create account</h1>
                <p className="text-sm text-text-muted mt-1">Register to keep your documents private.</p>

                <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
                    <FormField
                        label="Full name"
                        autoComplete="name"
                        error={errors.full_name}
                        {...register('full_name')}
                    />
                    <FormField
                        label="Email"
                        type="email"
                        autoComplete="email"
                        error={errors.email}
                        {...register('email')}
                    />
                    <PasswordField
                        label="Password"
                        autoComplete="new-password"
                        error={errors.password}
                        {...register('password')}
                    />
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-2.5 rounded-lg bg-brand hover:bg-brand-hover text-brand-contrast font-medium disabled:opacity-60"
                    >
                        {isSubmitting ? 'Creating account...' : 'Create account'}
                    </button>
                </form>

                <p className="text-sm text-text-muted mt-4">
                    Already have an account?{' '}
                    <Link to="/login" className="text-brand hover:underline">
                        Sign in
                    </Link>
                </p>
            </div>
        </div>
    )
}
