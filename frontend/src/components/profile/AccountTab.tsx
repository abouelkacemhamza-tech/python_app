import { Trash2 } from "lucide-react";
import { useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/Authcontext";
import { deleteUser } from "@/api/auth";

export default function AccountTab() {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();

  const REQUIRED_TEXT = useMemo(() => {
    if (!user) return "";
    return `REMOVE ${user.last_name.toUpperCase()} ${user.first_name.toUpperCase()}`;
  }, [user]);

  const { clearAuthToken, setUser } = useAuth();

  const deleteSchema = useMemo(
    () =>
      z.object({
        confirm: z
          .string()
          .trim()
          .toUpperCase()
          .refine((v) => v === REQUIRED_TEXT, {
            message: `Type "${REQUIRED_TEXT}" to confirm`,
          }),
      }),
    [REQUIRED_TEXT]
  );

  type DeleteForm = z.infer<typeof deleteSchema>;

  const form = useForm<DeleteForm>({
    resolver: zodResolver(deleteSchema),
    mode: "onChange",
  });

  const onDelete = async () => {
    try {
      await deleteUser();
      clearAuthToken();
      setUser(null);
      setOpen(false);
    } catch {
      return;
    }
  };
  
  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex justify-between">
          <div>
            <Label>Account Status</Label>
            <p className="text-sm text-muted-foreground">Active</p>
          </div>
          <Badge className="bg-green-50 text-green-700">Active</Badge>
        </CardContent>
      </Card>

      <Card className="border-destructive/50">
        <CardHeader>
          <CardTitle className="text-destructive">Danger Zone</CardTitle>
        </CardHeader>
        <CardContent>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Account
              </Button>
            </DialogTrigger>

            <DialogContent>
              <DialogHeader>
                <DialogTitle className="text-destructive">
                  Confirm Account Deletion
                </DialogTitle>
              </DialogHeader>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onDelete();
                }}
                className="space-y-4"
              >
                <p className="text-sm text-muted-foreground">
                  Type <strong>{REQUIRED_TEXT}</strong> to permanently delete
                  your account.
                </p>

                <Input
                  placeholder={REQUIRED_TEXT}
                  {...form.register("confirm")}
                />

                {form.formState.errors.confirm && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.confirm.message}
                  </p>
                )}

                <Button variant="destructive" type="submit" className="w-full">
                  Confirm Delete
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    </div>
  );
}
