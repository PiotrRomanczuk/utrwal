import { LoginForm } from "@/features/auth/login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-5 py-14">
      <div>
        <div className="font-display text-lg font-extrabold">Lesson Notes</div>
        <h1 className="mt-1 font-display text-h1 font-extrabold tracking-[-0.025em]">Panel nauczyciela</h1>
      </div>
      <LoginForm />
    </main>
  );
}
