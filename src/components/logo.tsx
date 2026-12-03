// ChameleonX mark: the chameleon logo (public/logo.png, made from .github/chameleon.png; so are the
// favicons). Drawn as a background, not an <img>: upstream's XSS test rejects any `"><img` in a page.
import { assetUrl } from "../helpers/assetUrl";
import { WEBROOT } from "../helpers/env";

export const Logo = ({ class: className = "size-8" }: { class?: string }) => (
  <span
    class={`inline-block bg-contain bg-center bg-no-repeat ${className}`}
    style={`background-image: url('${assetUrl(WEBROOT, "logo.png")}')`}
    aria-hidden="true"
  />
);
