import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/Authcontext";
import { updateUser } from "@/api/auth";
import { useEffect } from "react";

/* Schema */
const personalSchema = z.object({
  first_name: z.string().min(2, "Too short"),
  last_name: z.string().min(2, "Too short"),
  email: z.string().email("Invalid email"),
});

type PersonalForm = z.infer<typeof personalSchema>;

export default function PersonalTab() {
    const {user,setUser} = useAuth();

  const form = useForm<PersonalForm>({
    resolver: zodResolver(personalSchema),
    defaultValues: {
      first_name: user?.first_name,
      last_name: user?.last_name,
      email: user?.email,
    },
  });

  const { register, handleSubmit, formState, reset } = form;

  const onSubmit = async (data: PersonalForm) => {
    if (!formState.isDirty) return;
    try {
      const response = await updateUser(data);
      setUser(response);
      reset(response);
    } catch (error) {
      console.error(error);
    }
    reset(data);
  };

   useEffect(() => {
    if (user) {
      reset({
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
      });
    }
  }, [user, reset]);
  
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-6 md:grid-cols-2">
          <div>
            <Label className="mb-4">First Name</Label>
            <Input {...register("first_name")} />
          </div>

          <div>
            <Label className="mb-4">Last Name</Label>
            <Input {...register("last_name")} />
          </div>  

          <div className="md:col-span-2">
            <Label className="mb-4">Email</Label>
            <Input type="email" {...register("email")} />
          </div>

          <Button disabled={!formState.isDirty} className="md:col-span-2">
            Save Changes
          </Button>
        </CardContent>
      </Card>
    </form>
  );
}
