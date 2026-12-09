import { asset } from "@/lib/assets";
import { Lottie } from "@/components/motion/Lottie";
import { Reveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { PLAY_STORE_URL } from "@/lib/config";

/**
 * "Get the app" (brief v3 §13.1 item 9): white r-2xl card with the app's
 * welcome Lottie, loaded lazily when it nears the viewport. The page's one
 * in-view reveal.
 */
export function AppBlock() {
  return (
    <Reveal>
      {/* slop-ok[rounded]: brief v3 §6.1 r-2xl feature card */}
      <section aria-label="Get the app" className="relative grid items-center gap-4 overflow-hidden rounded-2xl bg-surface p-6 sm:grid-cols-[1fr_auto] sm:p-10">
        <div className="max-w-md">
          <h2 className="text-[28px] font-bold leading-[1.15] tracking-[-0.012em] text-ink sm:text-[40px]">Kitabwalah on your phone</h2>
          <p className="mt-3 text-[16px] leading-relaxed text-ink-2 sm:text-[17px]">Order books, print your documents and track every parcel from the Android app.</p>
          <ButtonLink href={PLAY_STORE_URL} target="_blank" rel="noopener" variant="dark" size="lg" className="mt-6">
            Get it on Google Play
          </ButtonLink>
        </div>
        <Lottie src={asset("/illustrations/lottie/welcome.json")} loop className="mx-auto aspect-[322/369] w-[180px] sm:w-[240px]" />
      </section>
    </Reveal>
  );
}
