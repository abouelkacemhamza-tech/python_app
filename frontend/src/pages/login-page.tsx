import { LoginForm } from "@/components/login-form";
import background from "@/assets/background.jpg";
export default function LoginPage() {
  return (
    <div
      className="flex min-h-svh w-full items-center justify-center p-6 md:p-10  "
      // style={{ backgroundImage: `url(${background})` }}
    >
      <div className="w-full max-w-sm">
        <LoginForm />
      </div>
    </div>
  );
}
