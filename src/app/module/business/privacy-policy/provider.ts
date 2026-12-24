// file: src/app/module/business/privacy-policy/provider.ts
import { Provider } from '@angular/core';
import { BMPrivacyPolicyService } from './service';
import { BMPrivacyPolicyState } from './state';

export const BM_PRIVACY_POLICY_PROVIDER: Provider[] = [
    BMPrivacyPolicyState,
    BMPrivacyPolicyService,
];
