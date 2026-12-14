import Image from "next/image";
import Link from "next/link";
import { partnerPath } from "@/lib/partner-shared";

export function Brand({ isSubdomain }: { isSubdomain: boolean }) {
  return (
    <Link
      href={partnerPath("/", isSubdomain)}
      className="hub-brand inline-flex items-center gap-2 whitespace-nowrap font-bold tracking-[-.045em] text-[17px] sm:text-xl"
    >
      <Image src="/brand/favicon.svg" alt="" width={40} height={40} className="size-9 sm:size-10" />
      SolutionTee
      <span className="ml-1 border-l border-current/20 pl-3 text-[.85em] tracking-tight text-[var(--hub-blue)]">
        Partner Hub
      </span>
    </Link>
  );
}
