import Link from "next/link";
import Image from "next/image";
import {
  Send, 
  Twitter,
  MessageCircle,
  Instagram,
  Youtube,
  Facebook,
} from "lucide-react";

const SOCIAL_LINKS = [
  "https://t.me/Monkyland_ai",
  "https://www.instagram.com/monkyland_ai",
  "https://x.com/monkyland_ai",
  "https://www.youtube.com/@MonkyLand_AI",
  "https://www.facebook.com/people/MonkyLand-AI/61581406409043/"
]

export default function Footer() {
  return (
    <footer>
      <div className="footer-content">
        <div className="flex items-center gap-6">
          <Image
            alt="MonkyLand"
            src="/images/monkyland-logo-new.png"
            width={60}
            height={60}
            className="h-[60px] w-auto"
          />
          <div className="flex space-x-4">
            {[Send, Instagram, Twitter, Youtube, Facebook].map(
              (Icon, index) => (
                <Link
                  key={index}
                  href={SOCIAL_LINKS[index]}
                  target="_blank"
                  className="text-[var(--muted)] hover:text-[var(--cyan)] transition-all transform hover:scale-125 duration-300"
                >
                  <Icon size={24} />
                </Link>
              )
            )}
          </div>
        </div>
        <div className="footer-right">
          <div>
            <Link href="https://monkyland.ai/token/terms-and-conditions/" target="_blank">Terms</Link> |
            <Link href="https://monkyland.ai/token/privacy-policy/" target="_blank">Privacy</Link> |
            <Link href="https://monkyland.ai/token/cookie-policy/" target="_blank">Cookies</Link>
          </div>
          <p>© {new Date().getFullYear()} MonkyLand. All Rights Reserved.</p>
        </div>
      </div>
    </footer>
  );
}
