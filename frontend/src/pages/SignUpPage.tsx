import background from "@/assets/background.jpg";
import { RegisterForm } from "@/components/register-form";
export default function SignUpPage() {
  return (
    <div
      className="flex min-h-svh w-full items-center justify-center p-6 md:p-10  "
      // style={{ backgroundImage: `url(${background})` }}
    >
      <div className="w-full max-w-lg">
        <RegisterForm />
      </div>
    </div>
  );
}
