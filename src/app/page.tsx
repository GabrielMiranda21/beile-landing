import Image from "next/image";
import { BrandOpening } from "@/components/brand-opening";

export default function Home() {
  return (
    <BrandOpening>
      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 pt-24 text-center">
        <h1>
          <Image src="/beile-logo.svg" alt="Beile" width={134} height={66} className="h-auto w-40" unoptimized />
        </h1>
        <p className="text-xs tracking-[.08em] text-[#5a5d5e]">Seu próximo capítulo começa aqui.</p>
      </main>
    </BrandOpening>
  );
}
