// src/components/reusable/CrudModal.tsx
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import type { Path } from "react-hook-form";
import type { FieldValues, Resolver, DefaultValues } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";
import React from "react";

export interface SelectOption {
  value: number | string;
  label: string;
}

export interface FormFieldConfig {
  name: string;
  label: string;
  type: "text" | "number" | "password" | "multi-select" | "select";
  options?: SelectOption[]; // Only used for select and multi-select types
}

interface CrudModalProps<T extends z.ZodObject<z.ZodRawShape>> {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: z.infer<T>) => void;
  title: string;
  formFields: FormFieldConfig[];
  validationSchema: T;
  defaultValues?: Partial<z.infer<T>>;
}

export function CrudModal<T extends z.ZodObject<z.ZodRawShape>>({
  isOpen,
  onClose,
  onSave,
  title,
  formFields,
  validationSchema,
  defaultValues,
}: CrudModalProps<T>) {
  type FormValues = z.infer<T> & FieldValues;

  const form = useForm<FormValues>({
    resolver: zodResolver(validationSchema) as unknown as Resolver<FormValues>,
    defaultValues: (defaultValues || {}) as unknown as DefaultValues<FormValues>,
  });

  React.useEffect(() => {
    if (defaultValues) {
      form.reset(defaultValues as unknown as FormValues);
    }
  }, [defaultValues, form]);

  const onSubmit = (data: FormValues) => {
    onSave(data);
  };

  const renderField = (field: FormFieldConfig) => {
    // Multi-select field (for arrays of IDs)
    if (field.type === "multi-select" && field.options) {
      return (
        <FormField
          key={field.name}
          control={form.control}
          name={field.name as Path<FormValues>}
          render={({ field: formField }) => {
            const selectedValues = (formField.value as (number | string)[]) || [];
            const numeric = typeof field.options?.[0]?.value === "number";

            const handleSelect = (value: string) => {
              const parsed: number | string = numeric ? Number(value) : value;
              if (!selectedValues.includes(parsed)) {
                formField.onChange([...selectedValues, parsed]);
              }
            };

            const handleRemove = (valueToRemove: number | string) => {
              formField.onChange(
                selectedValues.filter((v) => v !== valueToRemove)
              );
            };

            return (
              <FormItem>
                <FormLabel>{field.label}</FormLabel>
                <FormControl>
                  <div className="space-y-2">
                    <Select onValueChange={handleSelect}>
                      <SelectTrigger>
                        <SelectValue
                          placeholder={
                            selectedValues.length === 0
                              ? `No ${field.label.toLowerCase()} selected`
                              : `${selectedValues.length} selected`
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {field.options
                          ?.filter((opt) => !selectedValues.includes(opt.value))
                          .map((option) => (
                            <SelectItem
                              key={option.value}
                              value={option.value.toString()}
                            >
                              {option.label}
                            </SelectItem>
                          ))}
                        {field.options?.filter(
                          (opt) => !selectedValues.includes(opt.value)
                        ).length === 0 && (
                            <div className="px-2 py-1.5 text-sm text-muted-foreground">
                              All items selected
                            </div>
                          )}
                      </SelectContent>
                    </Select>
                    {selectedValues.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {selectedValues.map((value) => {
                          const option = field.options?.find(
                            (opt) => opt.value === value
                          );
                          return (
                            <Badge
                              key={value}
                              variant="secondary"
                              className="gap-1"
                            >
                              {option?.label || value}
                              <button
                                type="button"
                                className="ml-1 rounded-full outline-none ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleRemove(value);
                                }}
                              >
                                <X className="h-3 w-3" />
                                <span className="sr-only">Remove</span>
                              </button>
                            </Badge>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            );
          }}
        />
      );
    }

    // Single select field (for single ID selection)
    if (field.type === "select" && field.options) {
      return (
        <FormField
          key={field.name}
          control={form.control}
          name={field.name as Path<FormValues>}
          render={({ field: formField }) => (
            <FormItem>
              <FormLabel>{field.label}</FormLabel>
              <Select
                onValueChange={(value) =>
                  formField.onChange(
                    typeof field.options?.[0]?.value === "number" ? Number(value) : value
                  )
                }
                value={formField.value?.toString()}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select an option" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {field.options?.map((option) => (
                    <SelectItem
                      key={option.value}
                      value={option.value.toString()}
                    >
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      );
    }

    // Standard input fields (text, number, password)
    return (
      <FormField
        key={field.name}
        control={form.control}
        name={field.name as Path<FormValues>}
        render={({ field: formField }) => (
          <FormItem>
            <FormLabel>{field.label}</FormLabel>
            <FormControl>
              <Input
                type={field.type}
                {...formField}
                value={formField.value ?? ""}
                onChange={(e) => {
                  const value =
                    field.type === "number"
                      ? Number(e.target.value)
                      : e.target.value;
                  formField.onChange(value);
                }}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {formFields.map((field) => renderField(field))}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}