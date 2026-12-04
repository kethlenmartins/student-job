import {
  createElement,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

export function Text({
  as = "p",
  className = "",
  ...props
}: HTMLAttributes<HTMLElement> & { as?: "h1" | "h2" | "h3" | "p" | "span" }) {
  return createElement(as, { ...props, className });
}

export function Control({
  className = "",
  active,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return createElement(
    "button",
    { type: "button", ...props, className: `control ${active ? "is-active" : ""} ${className}` },
    children,
  );
}

export function Field({
  label,
  description,
  error,
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  description?: string;
  error?: string;
}) {
  return (
    <label className={`ds-field ${className}`}>
      <span>{label}</span>
      {createElement("input", { ...props, "aria-invalid": Boolean(error) })}
      {error ? (
        <small className="ds-field-error">{error}</small>
      ) : description ? (
        <small>{description}</small>
      ) : null}
    </label>
  );
}

export function SelectField({
  label,
  options,
  className = "",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  options: string[];
}) {
  return (
    <label className={`ds-field ${className}`}>
      <span>{label}</span>
      {createElement(
        "select",
        props,
        options.map((option) => createElement("option", { key: option }, option)),
      )}
    </label>
  );
}

export function TextAreaField({
  label,
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  return (
    <label className={`ds-field ${className}`}>
      <span>{label}</span>
      {createElement("textarea", props)}
    </label>
  );
}

export function Section({
  id,
  number,
  title,
  description,
  action,
  children,
}: {
  id: string;
  number: string;
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className="foundation-section">
      <div className="section-heading">
        <div>
          <div className="section-title">
            <span className="section-number">{number}</span>
            <Text as="h2">{title}</Text>
          </div>
          <Text className="section-description">{description}</Text>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
