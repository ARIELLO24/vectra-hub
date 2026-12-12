import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Painel", template: "%s | Painel Vectra Hub" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="container-page pt-12">
      <p className="eyebrow mb-8">Painel administrativo</p>
      {children}
    </div>
  );
}
