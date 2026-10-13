import { Key } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { changePassword } from "@/api/auth";

/* ================= SCHEMA ================= */
const passwordSchema = z
  .object({
    current_password: z
      .string()
      .min(8, "Your current password must be at least 8 characters long."),
    new_password: z
      .string()
      .min(8, "Your new password must be at least 8 characters long."),
    confirm_password: z
      .string()
      .min(8, "Please confirm your new password (at least 8 characters)."),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    path: ["confirm_password"],
    message: "The new password and confirmation do not match.",
  });

type PasswordForm = z.infer<typeof passwordSchema>;

export default function SecurityTab() {
  const form = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
    mode:"onChange"
  });

  const onSubmit = async (data: PasswordForm) => {
    console.log("CHANGE PASSWORD", {
      current: data.current_password,
      new: data.new_password,
    });
    try {
      const response = await changePassword({
        old_password: data.current_password,
        new_password: data.new_password,
      });
    } catch (error) {
      console.error("Error changing password:", error);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Security</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Current Password */}
          <div>
            <Input
              type="password"
              placeholder="Current password"
              {...form.register("current_password")}
            />
            {form.formState.errors.current_password && (
              <p className="text-sm text-destructive mt-1.5">
                {form.formState.errors.current_password.message}
              </p>
            )}
          </div>

          {/* New Password */}
          <div>
            <Input
              type="password"
              placeholder="New password"
              {...form.register("new_password")}
            />
            {form.formState.errors.new_password && (
              <p className="text-sm text-destructive mt-1.5">
                {form.formState.errors.new_password.message}
              </p>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <Input
              type="password"
              placeholder="Confirm password"
              {...form.register("confirm_password")}
            />
            {form.formState.errors.confirm_password && (
              <p className="text-sm text-destructive mt-1.5">
                {form.formState.errors.confirm_password.message}
              </p>
            )}
          </div>

          <Button variant="outline" type="submit">
            <Key className="mr-2 h-4 w-4" />
            Change Password
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}