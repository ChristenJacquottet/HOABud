import Image from "next/image";
import Link from "next/link";

type LogoProps = {
  href?: string;
};

export function Logo({ href = "/" }: LogoProps) {
  return (
    <Link className="brand" href={href}>
      <Image
        className="brand-mark"
        src="/assets/hoa-bud-logo.png"
        alt="HOA Bud"
        width={92}
        height={92}
        priority
      />
      <span>HOA Bud</span>
    </Link>
  );
}
