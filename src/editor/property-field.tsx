import {Checkbox, Field, Input, Textarea, type InputProps, type TextareaProps} from '@chakra-ui/react';

export function PropertyInput({label, hint, error, ...props}: InputProps & {label: string; hint?: string; error?: string}) {
  return <Field.Root gap="1.5" required={props.required} disabled={props.disabled} invalid={Boolean(error)}>
    <Field.Label>{label}</Field.Label>
    <Input size="sm" {...props}/>
    {error ? <Field.ErrorText>{error}</Field.ErrorText> : hint && <Field.HelperText>{hint}</Field.HelperText>}
  </Field.Root>;
}

export function PropertyTextarea({label, ...props}: TextareaProps & {label: string}) {
  return <Field.Root gap="1.5">
    <Field.Label>{label}</Field.Label>
    <Textarea size="sm" {...props}/>
  </Field.Root>;
}

export function PropertyCheckbox({label, checked, onChange}: {
  label: string; checked: boolean; onChange: (value: boolean) => void;
}) {
  return <Checkbox.Root size="sm" checked={checked} onCheckedChange={({checked}) => onChange(checked === true)}>
    <Checkbox.HiddenInput/>
    <Checkbox.Control/>
    <Checkbox.Label>{label}</Checkbox.Label>
  </Checkbox.Root>;
}
