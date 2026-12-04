import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { sponsors } from "@/content/sponsors";
import { basePath } from "@/lib/liftmas";

export function SponsorGrid() {
  return (
    <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {sponsors.map(({ name, image, instagram, dark }) => {
        const tile = (
          <>
            <div className={`relative h-24 sm:h-28 ${dark ? "bg-black" : "bg-[#f2f0eb]"}`}>
              <Image src={basePath + "/sponsors/" + image} alt="" fill
                sizes="(min-width: 1024px) 210px, (min-width: 640px) 30vw, 45vw"
                className="object-contain p-4" />
            </div>
            <div className="flex min-h-12 items-center justify-between gap-2 px-3 py-2 text-sm font-bold">
              {name}
              {instagram && <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-cyan-300" />}
            </div>
          </>
        );
        return (
          <li key={name} className="border border-slate-700 bg-slate-950">
            {instagram ? (
              <a className="block hover:ring-1 hover:ring-cyan-300 focus-visible:outline-cyan-300"
                href={`https://www.instagram.com/${instagram}/`} target="_blank" rel="noopener noreferrer"
                aria-label={name + " (Instagram)"}>{tile}</a>
            ) : tile}
          </li>
        );
      })}
    </ul>
  );
}
