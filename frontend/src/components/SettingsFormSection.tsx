import type { PropsWithChildren } from 'react';

interface SettingsFormSectionProps extends PropsWithChildren {
  title: string;
  description: string;
}

export function SettingsFormSection({
  title,
  description,
  children,
}: SettingsFormSectionProps) {
  return (
    <section className="border border-stone-200 bg-white px-5 py-5">
      <div className="border-b border-stone-200 pb-4">
        <p className="text-base font-semibold text-stone-900">{title}</p>
        <p className="mt-1 text-sm text-stone-500">{description}</p>
      </div>
      <div className="pt-5">{children}</div>
    </section>
  );
}
