import background from "@/assets/background.jpg";
import { ResetPasswordForm } from "@/components/reset-password-from";
export default function ResetPasswordPage() {
  return (
    <div
      className="flex min-h-svh w-full items-center justify-center p-6 md:p-10  "
      // style={{ backgroundImage: `url(${background})` }}
    >
      <div className="w-full max-w-lg">
        <ResetPasswordForm />
      </div>
    </div>
  );
}
