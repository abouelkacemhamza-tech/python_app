import React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import logo from "@/assets/logo2.png";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { getUser, login, registerUser, type LoginData, type RegisterData } from "@/api/auth";
import { useAuth } from "@/context/Authcontext";
import { NavLink, useNavigate } from "react-router-dom";

const registerSchema = z
  .object({
    last_name: z.string().min(1, "Last name is required"),
    first_name: z.string().min(1, "First name is required"),
    email: z.string().email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    verify_password: z
      .string()
      .min(8, "Password must be at least 8 characters"),
  })
  .refine((data) => data.password === data.verify_password, {
    message: "Passwords do not match",
    path: ["verify_password"],
  });

type LoginFormData = z.infer<typeof registerSchema>;

export function RegisterForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(registerSchema),
    mode: "onChange",
  });

  const { setAuthToken } = useAuth();
  const navigate = useNavigate();

  const onSubmit = async (data: RegisterData) => {
    try {
      const payload: RegisterData = {
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email,
        password: data.password
      };
      const response = await registerUser(payload);
      navigate("/login");
      console.log("Register successful:", response);
    } catch (error) {
      console.error("Register failed:", error);
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <img className="w-40 mx-auto pb-2" src={logo} />
      <Card className="shadow-xl">
        <CardHeader>
          <CardTitle>Create account</CardTitle>
          <CardDescription>
            Enter your information below to create an account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="first_name">First Name</FieldLabel>
                <Input
                  id="first_name"
                  type="text"
                  placeholder="Anass"
                  {...register("first_name")}
                />
                {errors.first_name && (
                  <p className="text-red-500 text-sm">
                    {errors.first_name.message}
                  </p>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="last_name">Last Name</FieldLabel>
                <Input
                  id="last_name"
                  type="text"
                  placeholder="Kaoukabi"
                  {...register("last_name")}
                />
                {errors.last_name && (
                  <p className="text-red-500 text-sm">
                    {errors.last_name.message}
                  </p>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  placeholder="m@example.com"
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-red-500 text-sm">{errors.email.message}</p>
                )}
              </Field>

              <Field>
                  <FieldLabel htmlFor="password">Password</FieldLabel>
                <Input
                  id="password"
                  type="password"
                  {...register("password")}
                />
                {errors.password && (
                  <p className="text-red-500 text-sm">
                    {errors.password.message}
                  </p>
                )}
              </Field>

              <Field>
                <div className="flex items-center">
                  <FieldLabel htmlFor="verify_password">
                    Confirm password
                  </FieldLabel>
                </div>
                <Input
                  id="verify_password"
                  type="password"
                  {...register("verify_password")}
                />
                {errors.verify_password && (
                  <p className="text-red-500 text-sm">
                    {errors.verify_password.message}
                  </p>
                )}
              </Field>

              <Field>
                <Button type="submit">Sign Up</Button>
                <FieldDescription className="text-center">
                  Do you already have an account? <NavLink to="/login">Sign In</NavLink>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
