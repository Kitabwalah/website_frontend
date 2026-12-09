import { FaqList } from "@/components/content/FaqList";
import { Reveal } from "../motion";

/** Print questions, from facts the store and the backend already state. */
export function PrintFaq({ startingRate }: { startingRate: string | null }) {
  const items = [
    { q: "What files can I upload?", a: "PDF and Word (DOCX) files, up to 50 MB each. You can add several files to one print order." },
    {
      q: "How much does printing cost?",
      a: `The price depends on colour, paper size, sides, binding, pages and copies.${startingRate ? ` Prints start at ₹${startingRate} per page.` : ""} You see the full price, with GST included, before you pay.`,
    },
    { q: "Is there a delivery charge?", a: "The delivery charge depends on your delivery address. It shows in the price summary once you choose an address, before you pay." },
    { q: "Are my documents safe?", a: "Your documents are used only for printing and are not shared with anyone outside the printing process." },
    { q: "How do I pay?", a: "Pay online with UPI, card or netbanking, or with your Kitabwalah Wallet. Cash on delivery is not available for printing." },
    { q: "Where can I see my print order?", a: "Every print order and its status is listed under My print orders, along with the files you sent." },
  ];
  return (
    <Reveal as="section" className="mx-auto mt-14 max-w-[880px] pb-4 md:mt-20">
      <h2 className="mb-4 text-[28px] font-bold leading-[34px] tracking-[-0.008em] text-ink md:text-[32px] md:leading-[38px]">Questions about printing</h2>
      <FaqList items={items} />
    </Reveal>
  );
}
