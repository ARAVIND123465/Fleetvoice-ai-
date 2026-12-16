import { FAQ_ITEMS } from '@/data/faq';
import { Reveal } from '@/components/common/Reveal';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

export function FAQ(): JSX.Element {
  return (
    <section id="faq" className="relative z-10 py-16 md:py-20">
      <div className="mx-auto max-w-[760px] px-5">
        <Reveal>
          <h2 className="heading-grad mb-6 font-display text-[clamp(30px,4.8vw,54px)] font-semibold leading-[1.06] tracking-[-0.03em]">
            Everything you need to <span className="gradient-text">know</span>
          </h2>
        </Reveal>

        <Accordion type="single" collapsible className="w-full">
          {FAQ_ITEMS.map((item) => (
            <AccordionItem key={item.id} value={item.id}>
              <AccordionTrigger>{item.question}</AccordionTrigger>
              <AccordionContent>{item.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
