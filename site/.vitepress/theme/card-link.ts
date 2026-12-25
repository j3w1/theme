import { useRouter } from "vitepress";

/**
 * A link that opens a hover card. VitePress follows every link of the site before the card sees the click, so a tap
 * would leave the page. It skips a link with a target: the card then takes the tap, and any other plain click comes here.
 */
export function useCardLink() {
  const router = useRouter();
  return {
    target: "_self",
    onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
      event.preventDefault();
      void router.go((event.currentTarget as HTMLAnchorElement).href);
    },
  };
}
