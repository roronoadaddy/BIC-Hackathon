"use client";

import Image from "next/image";
import Link from "next/link";
import Icon, { BrandMark } from "./icon";

export const card = "rounded-xl border border-line bg-white";
export const field =
  "min-h-12 w-full rounded-xl border border-line bg-white px-3 py-2 text-ink";
export const link =
  "inline-flex min-h-11 items-center gap-2 rounded-lg px-1 font-bold text-ink hover:underline";

export function Button({
  children,
  onClick,
  href,
  kind = "primary",
  type = "button",
  disabled = false,
  className = "",
  ...rest
}) {
  const tone =
    kind === "outline"
      ? "border border-line bg-white text-ink hover:bg-paper"
      : kind === "danger"
        ? "border border-rose bg-rose hover:bg-[#ff91b3]"
        : "border border-sky bg-sky hover:bg-[#8bdefc]";
  const base = `inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-extrabold disabled:cursor-not-allowed disabled:border-line disabled:bg-paper disabled:text-muted ${tone} ${className}`;

  if (href) {
    return (
      <Link className={base} href={href} onClick={onClick} {...rest}>
        {children}
      </Link>
    );
  }

  return (
    <button
      className={base}
      disabled={disabled}
      onClick={onClick}
      type={type}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Badge({ children, tone = "mint" }) {
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold text-ink ${
        tone === "mint"
          ? "bg-[#d6faf2]"
          : tone === "blue"
            ? "bg-mist"
            : tone === "rose"
              ? "bg-[#ffe2ec]"
              : "bg-[#f1edf2]"
      }`}
    >
      {children}
    </span>
  );
}

export function Tile({ icon, tone = "bg-mist", size = 20 }) {
  return (
    <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tone}`}>
      <Icon name={icon} size={size} />
    </span>
  );
}

function avatarLoader({ src }) {
  return src;
}

export function Avatar({ initials, tone = "bg-mist", src, size = 44 }) {
  return (
    <span
      aria-hidden="true"
      className={`grid ${size >= 56 ? "size-14" : "size-11"} shrink-0 place-items-center overflow-hidden rounded-full font-extrabold ${tone}`}
    >
      {src ? (
        <Image
          alt=""
          className="size-full object-cover"
          height={size}
          loader={avatarLoader}
          src={src}
          unoptimized
          width={size}
        />
      ) : initials}
    </span>
  );
}

export function Brand({ className = "", href = "/" }) {
  return (
    <Link
      aria-label="MediBridge home"
      className={`flex items-center gap-2.5 ${className}`}
      href={href}
    >
      <BrandMark />
      <span className="text-[21px] font-extrabold tracking-[-.06em]">
        MediBridge<span className="text-deep">.</span>
      </span>
    </Link>
  );
}

export function Heading({ title, children }) {
  return (
    <div className="mb-6">
      <h1 className="text-[30px] font-extrabold tracking-[-.045em] sm:text-[36px]">
        {title}
      </h1>
      {children && <p className="mt-1 text-muted">{children}</p>}
    </div>
  );
}

export function Empty({ children }) {
  return (
    <div
      className={`${card} flex min-h-32 items-center gap-3 border-dashed p-5 text-muted`}
    >
      <Tile icon="file" />
      <p>{children}</p>
    </div>
  );
}

export function Input({
  label,
  name,
  type = "text",
  placeholder,
  value,
  required = true,
  minLength,
  min,
  step,
}) {
  return (
    <label className="grid gap-2 font-bold">
      {label}
      <input
        className={field}
        defaultValue={value}
        minLength={minLength}
        min={min}
        name={name}
        placeholder={placeholder}
        required={required}
        step={step}
        type={type}
      />
    </label>
  );
}
