// file: src/app/base/notify-banner/type.ts
import { NotifyBannerTypeEnum } from "@base/notify-banner/enum";

export interface NotifyBannerAlertType {
  id: number;
  type: NotifyBannerTypeEnum;
  message: string;
  /** NEWCODE: true = survives the next route change (e.g. an error raised right before a redirect to signin) */
  persist?: boolean;
  /** NEWCODE: a banner with the same scope shows it; no scope = the default page banners */
  scope?: string;
}