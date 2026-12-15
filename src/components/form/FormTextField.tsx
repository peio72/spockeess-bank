import TextField, { type TextFieldProps } from "@mui/material/TextField";
import { type FieldPath, type FieldValues, type UseControllerProps, useController } from "react-hook-form";

type FormTextFieldProps<Values extends FieldValues, Name extends FieldPath<Values>> = Pick<
  UseControllerProps<Values, Name>,
  "name" | "control"
> &
  Omit<TextFieldProps, "name" | "value" | "onChange" | "onBlur" | "error"> & {
    /** Rewrites what is typed before it reaches the form, for instance to keep digits only. */
    transform?: (value: string) => string;
  };

/** A Material UI text field bound to a react-hook-form field: value, validation error and focus on error. */
export function FormTextField<Values extends FieldValues, Name extends FieldPath<Values>>({
  name,
  control,
  transform,
  helperText,
  ...props
}: FormTextFieldProps<Values, Name>) {
  const {
    field: { ref, value, onChange, onBlur },
    fieldState: { error },
  } = useController({ name, control });

  return (
    <TextField
      {...props}
      name={name}
      // An unset field is an empty input, never an uncontrolled one.
      value={value ?? ""}
      onChange={(event) => onChange(transform ? transform(event.target.value) : event.target.value)}
      onBlur={onBlur}
      inputRef={ref}
      error={!!error}
      // A line is always kept under the field: an error appears in it without pushing the form down.
      helperText={error?.message ?? helperText ?? " "}
    />
  );
}
