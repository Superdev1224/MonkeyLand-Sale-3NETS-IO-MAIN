import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "./assets";
import { ChevronDown } from "lucide-react";

const accordionItems = [
  {
    value: "item-1",
    icon: "💰",
    title: "Holder Buybacks",
    content:
      "A unique project where a portion of the company&apos;s profits from the app, toys, songs, and the entire MonkyLand ecosystem will be used for buybacks distributed to holders(similar to what companies like Apple, Coca-Cola and others do).",
  },
  {
    value: "item-2",
    icon: "🔥",
    title: "Burning of Unsold Tokens",
    content:
      "The same percentage is burned across all categories, reducing supply and increasing token value.",
  },
  {
    value: "item-3",
    icon: "👥",
    title: "Referral System",
    content:
      "Earn 10% in the same currency for each purchase made through your link, with instant withdrawals.",
  },
  {
    value: "item-4",
    icon: "🤖",
    title: "The First AI-Powered Educational Tutor",
    content:
      "Adapts to each child&apos;s age, teaching values, motivation, and confidence in a safe, ad-free environment, featuring an app, toys, YouTube, and an educational metaverse.",
  },
  {
    value: "item-5",
    icon: "🌍",
    title: "Real Impact",
    content:
      "MonkyLand will help millions of children access an innovative, high-quality education worldwide.",
  },
  {
    value: "item-6",
    icon: "🚀",
    title: "A Token with Real-World Utility & Sustainable Growth",
    content: "",
  },
];

export default function InfoBox() {
  return (
    <div className="info" style={{marginTop: '30px'}}>
      <h2 style={{margin: '0', color: 'var(--cyan)', fontSize: 'clamp(22px, 3vw, 28px)', textAlign: 'center'}}>
        Why Participate in MonkyLand?
      </h2>
      <Accordion
        type="single"
        collapsible
        className="w-full max-w-xl mx-auto space-y-2"
      >
        {accordionItems.map((item) => (
          <AccordionItem
            key={item.value}
            value={item.value}
            className="border-b border-b-neutral-800 group  !flex !flex-col"
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(15, 163, 255, 0.25)',
              borderRadius: '12px',
              padding: '16px',
              marginBottom: '10px'
            }}
          >
            <AccordionTrigger
              className="text-white text-lg md:text-xl hover:no-underline hover:opacity-70 transition-all duration-300 ease-out group-data-[state=open]:text-[var(--cyan)] w-full flex justify-between items-center"
              style={{color: 'var(--text)'}}
            >
              <div className="text-left flex items-start gap-3">
                <div style={{fontSize: '24px'}}>{item.icon}</div> <div>{item.title}</div>
              </div>
              <ChevronDown className="h-6 w-6 shrink-0 transition-transform duration-300 group-data-[state=open]:rotate-180 text-[var(--cyan)]" />
            </AccordionTrigger>
            {item.content && (
              <AccordionContent className="text-[var(--muted)] transition-all pl-7 duration-300 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95">
                {item.content.split('\n').map((line, index) => (
                  <div key={index}>{line}</div>
                ))}
              </AccordionContent>
            )}
          </AccordionItem>
        ))}
      </Accordion>
      <div className="flex justify-center my-4">
        <button className="btn" style={{width: 'auto', padding: '12px 24px'}}>
          <a href="https://monkyland.ai/token/" target="_blank" style={{color: '#fff', textDecoration: 'none'}}>
            LEARN MORE
          </a>
        </button>
      </div>
    </div>
  );
}
