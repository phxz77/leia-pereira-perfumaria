import { LinkButton } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="container-luxe flex flex-col items-center py-24 text-center">
      <p className="eyebrow mb-4">Página não encontrada</p>
      <h1 className="font-serif text-5xl text-bordo">Esta fragrância se dissipou</h1>
      <p className="mt-4 max-w-md text-sm text-grafite-soft">O endereço acessado não existe ou o produto não está mais disponível no catálogo.</p>
      <LinkButton href="/perfumes" variant="gold" className="mt-8">
        Explorar fragrâncias
      </LinkButton>
    </div>
  );
}
